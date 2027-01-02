#!/usr/bin/env python3
"""작품마다 어느 언어가 실제로 되는지 자료 파일을 보고 판정한다.

  python3 scripts/build_lang.py            assets/lang/availability.json 을 다시 만든다
  python3 scripts/build_lang.py --check    저장된 것과 자료가 어긋나면 종료 코드 1 (쓰지 않는다)
  python3 scripts/build_lang.py --list     표로 본다
  python3 scripts/build_lang.py --root 폴더 다른 폴더를 사이트로 보고 판정한다(시험용)

읽는 것  assets/lang/languages.json  언어 목록
         assets/lang/sources.json    본문·자막·음성을 찾는 자리
만드는 것 assets/lang/availability.json  화면 모듈(assets/lang/usn-lang-gate.js)이 읽는 단 하나의 파일
새 작품과 새 언어는 이 파일을 고치지 않고 위의 두 자료만 고친다. 쓰는 법은 docs/LANG_AVAILABILITY.md
"""
import argparse, fnmatch, glob, json, os, re, sys

HANGUL = re.compile(r'[\uac00-\ud7a3]')
NOT_TEXT = re.compile(r'^(https?:|[\w./-]+\.(mp3|json|webp|png|jpe?g|svg|html)$|#[0-9a-fA-F]{3,8}$)')
LOADS = re.compile(r'(usn-shell|usannote-lang|usn-lang-gate)\.js')
OUT = 'assets/lang/availability.json'


class Site:
    def __init__(self, root):
        self.root = os.path.abspath(root)
        self.langs = self.json('assets/lang/languages.json')['languages']
        self.src = self.json('assets/lang/sources.json')
        self.cov = self.src.get('coverage', .9)
        self.min = self.src.get('minBytes', 1000)
        self.source = next(l for l in self.langs if l['index'] == 0)   # 원문(한국어)
        seen = set()
        for l in self.langs:
            for k in ('code', 'dir', 'name', 'index', 'soon'):
                if k not in l:
                    sys.exit('languages.json: %s 에 %s 칸이 없다' % (l.get('code', '?'), k))
            if l['code'].lower() in seen:
                sys.exit('languages.json: %s 가 두 번 있다' % l['code'])
            seen.add(l['code'].lower())

    def abs(self, p):
        return os.path.join(self.root, p)

    def has(self, p):
        return bool(p) and os.path.isfile(self.abs(p))

    def json(self, p):
        cache = self.__dict__.setdefault('_j', {})
        if p not in cache:
            with open(self.abs(p), encoding='utf-8') as f:
                cache[p] = json.load(f)
        return cache[p]

    # ── 쪽 ──
    def pages(self):
        out = []
        for base, dirs, files in os.walk(self.root):
            rel = os.path.relpath(base, self.root).replace(os.sep, '/')
            rel = '' if rel == '.' else rel + '/'
            dirs[:] = sorted(d for d in dirs if not d.startswith('.') and d != 'node_modules'
                             and not any(fnmatch.fnmatch(rel + d + '/x', s) for s in self.src.get('skip', [])))
            for f in sorted(files):
                if f.endswith('.html') and not any(fnmatch.fnmatch(rel + f, s) for s in self.src.get('skip', [])):
                    out.append(rel + f)
        return out

    @staticmethod
    def key(page):
        k = page[:-5]
        return k[:-6] if k.endswith('/index') else k

    def rule(self, key, film):
        for r in self.src['rules']:
            m = r['match']
            if m != '*' and '/' not in m and '/' in key:
                continue
            if not fnmatch.fnmatch(key, m) or (r.get('film') and not film):
                continue
            return r

    # ── 글 ──
    def leaves(self, v, lang):
        """(쓸 수 있는 글, 적힌 글). 빈칸은 세지 않는다. 한국어가 아닌데 한글이 남은 글은 번역하지 않은 것으로 센다"""
        good = total = 0
        stack = [v]
        while stack:
            x = stack.pop()
            if isinstance(x, dict):
                stack.extend(v for k, v in x.items() if not str(k).startswith('_') and k != 'meta')
            elif isinstance(x, list):
                stack.extend(x)
            elif isinstance(x, str):
                if not x.strip() or NOT_TEXT.match(x.strip()):
                    continue
                total += 1
                if (lang.get('han') or not HANGUL.search(x)):
                    good += 1
        return good, total

    def enough(self, v, lang, want=None):
        good, total = self.leaves(v, lang)
        want = max(want or 0, total)
        return want > 0 and good >= want * self.cov

    @staticmethod
    def walk(j, path):
        """'items.*.l' 처럼 점으로 이은 자리의 값들"""
        vals = [j]
        for p in [x for x in path.split('.') if x]:
            nxt = []
            for v in vals:
                if p == '*':
                    nxt += list(v.values()) if isinstance(v, dict) else v if isinstance(v, list) else []
                elif isinstance(v, dict) and p in v:
                    nxt.append(v[p])
            vals = nxt
        return vals

    def text(self, s, L, v):
        """되면 True, 안 되면 False, 이 작품에는 없는 자리이면 None"""
        if s.get('for', L['code']) != L['code'] or s.get('except') == L['code']:
            return None
        if 'file' in s:
            base = s.get('like') and s['like'].format(**v)
            if base and not self.has(base):
                return None
            p = s['file'].format(**v)
            if not self.has(p):
                return False if base or 'for' in s else None
            want = self.leaves(self.json(base), self.source)[1] * self.cov if base else 0
            return self.enough(self.json(p), L, want) if base else True
        if 'keys' in s:
            p = s['keys'].format(**v)
            if not self.has(p):
                return None
            box = (self.walk(self.json(p), s.get('at', '')) or [{}])[0]
            if s.get('source') == L['code']:
                return True
            if L['index'] == 0:
                return None
            want = max([self.leaves(box[l['code']], l)[1] for l in self.langs if l['code'] in box] or [0])
            return L['code'] in box and self.enough(box[L['code']], L, want * self.cov)
        if 'index' in s:
            p = s['index'].format(**v)
            if not self.has(p):
                return None
            rows = [r for r in self.walk(self.json(p), s.get('at', '')) if isinstance(r, list)]
            ok = sum(1 for r in rows if len(r) > L['index'] and self.enough(r[L['index']], L, self.leaves(r[0], self.source)[1] * self.cov))
            return bool(rows) and ok >= len(rows) * self.cov
        if 'inline' in s:
            p = s['inline'].format(**v)
            return self.inline(p, L) if self.has(p) else None
        if 'cues' in s:
            p = s['cues'].format(**v)
            box = self.has(p) and (self.walk(self.json(p), s['at']) or [None])[0]
            if not box:
                return None
            rows = [c for k, scenes in box.items() if k != 'md5' for sc in scenes for c in sc if isinstance(c, list)]
            good = [c for c in rows if len(c) > 2 + L['index'] and isinstance(c[2 + L['index']], str) and c[2 + L['index']].strip()]
            return bool(rows) and len(good) >= len(rows) * self.cov
        if 'files' in s:
            base = s['files'].format(**dict(v, lang='*', dir='*'))
            found = [f for f in glob.glob(self.abs(base)) if os.path.getsize(f) >= s.get('min', self.min)]
            if not found:
                return None
            p = s['files'].format(**v)
            return self.has(p) and os.path.getsize(self.abs(p)) >= s.get('min', self.min)
        sys.exit('sources.json: 모르는 본문 규칙 %s' % json.dumps(s, ensure_ascii=False))

    def inline(self, page, L):
        """글을 쪽 안의 배열(['한국어', 'English', …])로 적은 작품"""
        k = ('inline', page)
        if k not in self._j:
            with open(self.abs(page), encoding='utf-8', errors='ignore') as f:
                t = f.read()
            one = r'''(?:'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")'''
            rows = [[x[1:-1] for x in re.findall(one, m)] for m in re.findall(r'\[\s*' + one + r'(?:\s*,\s*' + one + r')+\s*\]', t)]
            self._j[k] = [r for r in rows if HANGUL.search(r[0]) and len(r) <= len(self.langs) and not any(HANGUL.search(x) for x in r[1:])]
        rows = self._j[k]
        ok = sum(1 for r in rows if len(r) > L['index'] and r[L['index']].strip())
        return ok >= len(rows) * self.cov if rows else None

    # ── 음성 ──
    def real(self, p):
        """0바이트 자리표시, 너무 작은 파일, MP3 가 아닌 파일은 없는 것이다"""
        if not self.has(p) or os.path.getsize(self.abs(p)) < self.min:
            return False
        with open(self.abs(p), 'rb') as f:
            h = f.read(3)
        return h == b'ID3' or (len(h) > 1 and h[0] == 0xFF and h[1] & 0xE0 == 0xE0)

    def count(self, s, v):
        if 'count' in s:
            p = s['count'][0].format(**v)
            box = self.walk(self.json(p), s['count'][1]) if self.has(p) else []
            return len(box[0]) if box else 0
        if 'like' in s:
            return len([f for f in glob.glob(self.abs(s['like'].format(**v))) if os.path.getsize(f) >= self.min])
        return 1

    def audio(self, s, L, v):
        if 'for' in s and s['for'] != L['code']:
            return False
        if 'path' in s:
            p = s['path'].format(**v)
            box = self.has(p) and (self.walk(self.json(p), s['at']) or [None])[0]
            if not isinstance(box, dict):
                return False
            tpl = box.get(L['code']) or (box.get('*') if s.get('source') == L['code'] else None)
            if not isinstance(tpl, str) or not tpl:
                return False
            tpl = os.path.normpath(os.path.join(os.path.dirname(p), tpl)).replace(os.sep, '/')
        else:
            tpl = s['files'].format(**dict(v, nn='{nn}'))
        n = self.count(s, v)
        return n > 0 and all(self.real(tpl.replace('{nn}', '%02d' % i)) for i in range(1, n + 1))

    # ── 작품 하나 ──
    def work(self, page):
        with open(self.abs(page), encoding='utf-8', errors='ignore') as f:
            html = f.read()
        if not LOADS.search(html):
            return None
        key = self.key(page)
        m = re.search(r'data-film="([\w-]+)"', html)
        r = self.rule(key, m and m.group(1))
        if not r:
            return None
        slug = key.split('/')[-1]
        base = slug[:-len(r['strip'])] if r.get('strip') else re.sub(r'-3d$', '', slug)
        v = {'key': key, 'slug': slug, 'base': base, 'audio': base, 'slot': base, 'film': m.group(1) if m else base,
             'dirname': os.path.dirname(page) or '.', 'page': page}
        v.update(self.src.get('vars', {}).get(key, {}))
        out = {}
        for kind in ('text', 'subs', 'audio'):
            rules = r.get(kind, [])
            known, ok = kind == 'audio' and bool(rules), []
            for L in self.langs:
                vl = dict(v, lang=L['code'], dir=L['dir'])
                if kind == 'audio':
                    good = any(self.audio(s, L, vl) for s in rules)
                else:
                    got = [x for x in (self.text(s, L, vl) for s in rules) if x is not None]
                    known = known or bool(got)
                    good = bool(got) and all(got)
                if good:
                    ok.append(L['code'])
            if known:
                out[kind] = ok
        return (key, r['name'], out) if 'text' in out or out.get('audio') else None

    def build(self):
        works = [w for w in map(self.work, self.pages()) if w]
        return {
            '_': 'scripts/build_lang.py 가 자료 파일을 보고 만든다. 손으로 고치지 않는다',
            'v': 1,
            'langs': [{k: l[k] for k in ('code', 'name', 'short', 'soon') if k in l} for l in self.langs],
            'works': {k: o for k, _, o in sorted(works)},
        }, sorted(works)


def dump(j):
    rows = ',\n'.join('  %s: %s' % (json.dumps(k), json.dumps(v, ensure_ascii=False)) for k, v in j['works'].items())
    langs = ',\n'.join('  ' + json.dumps(l, ensure_ascii=False) for l in j['langs'])
    return '{\n "_": %s,\n "v": %d,\n "langs": [\n%s\n ],\n "works": {\n%s\n }\n}\n' % (json.dumps(j['_'], ensure_ascii=False), j['v'], langs, rows)


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('--check', action='store_true')
    a.add_argument('--list', action='store_true')
    a.add_argument('--root', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    o = a.parse_args()
    site = Site(o.root)
    j, works = site.build()
    new, path = dump(j), site.abs(OUT)
    if o.list:
        codes = [l['code'] for l in site.langs]
        for k, name, w in works:
            print('%-34s %-12s %s' % (k, name, '  '.join('%s %s' % (t, ''.join('O' if c in w[t] else '·' for c in codes) if t in w else '=본문') for t in ('text', 'subs', 'audio'))))
        print('차례: ' + ' '.join(codes))
    old = open(path, encoding='utf-8').read() if os.path.isfile(path) else ''
    if o.check:
        if old == new:
            print('언어 지원표 = 자료 (작품 %d편)' % len(works))
            return 0
        was = json.loads(old)['works'] if old else {}
        for k in sorted(set(was) | set(j['works'])):
            if was.get(k) != j['works'].get(k):
                print('어긋남 %s: 저장 %s / 자료 %s' % (k, json.dumps(was.get(k)), json.dumps(j['works'].get(k))))
        print('🔴 python3 scripts/build_lang.py 를 돌리고 %s 를 함께 커밋한다' % OUT)
        return 1
    if not o.list:
        if old != new:
            with open(path, 'w', encoding='utf-8') as f:
                f.write(new)
        print('%s: 작품 %d편 · 언어 %d개%s' % (OUT, len(works), len(site.langs), '' if old != new else ' (바뀐 것 없음)'))
    return 0


if __name__ == '__main__':
    sys.exit(main())
