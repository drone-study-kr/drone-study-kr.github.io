#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""5개국어(ko·en·ja·zh-TW·zh-CN) 글 감사

  python3 scripts/check_i18n.py                    전체를 훑어 화면에 요약, i18n_report.md 에 전부 기록(저장소에는 올리지 않는다)
  python3 scripts/check_i18n.py --only 404         이름에 404 가 들어간 파일만
  python3 scripts/check_i18n.py --out 경로         리포트를 쓸 곳
  python3 scripts/check_i18n.py --strict           '확실' 이 1건이라도 있으면 종료 코드 1
  python3 scripts/check_i18n.py --selftest         일부러 넣은 오류를 모두 잡는지 확인

보는 곳: HTML·JS 안의 {ko:…, en:…} 꼴 묶음(중첩 포함), data-l 요소, 단어장·3D 자막·SRT JSON, 블로그 5개 언어판의 구조
확실   : 빈 값, 빠진 키, 한글·가나 섞임, 번체 자리의 간체·간체 자리의 번체, 지역에 맞지 않는 낱말
의심   : 영어 그대로 남은 글, 언어끼리 다른 숫자, 지나치게 길거나 짧은 번역. 사람이 보고 정한다(인명·인용은 고치지 않는다)
글자 판정 규칙과 승인된 예외(E01)는 usan_qa.py 의 것을 그대로 쓴다. 두 곳에 따로 적지 않는다.
"""
import argparse, glob, json, os, re, subprocess, sys
from collections import Counter, defaultdict
from html.parser import HTMLParser

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import usan_qa as Q

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
LANGS = Q.LANGS
ALIAS = {'zh-tw': 'zh-TW', 'zhtw': 'zh-TW', 'zh_tw': 'zh-TW', 'zh-hant': 'zh-TW', 'tw': 'zh-TW', 'zh-cn': 'zh-CN', 'zhcn': 'zh-CN', 'zh_cn': 'zh-CN', 'zh-hans': 'zh-CN', 'cn': 'zh-CN', 'ko': 'ko', 'en': 'en', 'ja': 'ja'}
SKIP = ('_backup/', 'assets/vendor/', 'assets/cine/tools/')
SURE, MAYBE = '확실', '의심'
# 그 지역에서 쓰지 않는 낱말 → 바꿀 낱말. 뜻이 하나뿐인 화면 용어만 둔다
WORDS = {'zh-CN': {'主画面': '主屏幕', '萤幕': '屏幕', '网路': '网络', '资讯': '信息', '软体': '软件', '预设': '默认', '影片': '视频', '滑鼠': '鼠标', '连结': '连接', '程式': '程序', '字幕档': '字幕文件', '解析度': '分辨率', '行动装置': '移动设备', '此装置': '此设备', '全萤幕': '全屏'},
         'zh-TW': {'視頻': '影片', '屏幕': '螢幕', '網絡': '網路', '信息': '資訊', '軟件': '軟體', '默認': '預設', '鼠標': '滑鼠', '鏈接': '連結', '加載': '載入', '分辨率': '解析度', '全屏': '全螢幕', '音頻': '音訊'}}
SURE_WORDS = {'主画面', '萤幕', '网路', '软体', '滑鼠', '程式', '解析度', '行动装置', '全萤幕', '視頻', '屏幕', '軟件', '默認', '鼠標', '鏈接', '加載', '分辨率', '全屏', '音頻'}


# ───────────── JS 안의 객체 읽기: 글자·배열·객체만 읽고 식은 건너뛴다 ─────────────
class Skip(Exception):
    pass


OPAQUE = object()


class Lit:
    def __init__(self, s, i):
        self.s, self.i, self.n = s, i, len(s)

    def ws(self):
        while self.i < self.n:
            if self.s[self.i].isspace():
                self.i += 1
            elif self.s.startswith('//', self.i):
                self.i = (self.s.find('\n', self.i) + 1) or self.n
            elif self.s.startswith('/*', self.i):
                self.i = (self.s.find('*/', self.i) + 2) if self.s.find('*/', self.i) >= 0 else self.n
            else:
                return

    def string(self):
        q, j, out = self.s[self.i], self.i + 1, []
        while j < self.n:
            c = self.s[j]
            if c == '\\':
                e = self.s[j + 1:j + 2]
                if e == 'u' and re.match(r'[0-9a-fA-F]{4}', self.s[j + 2:j + 6]):
                    out.append(chr(int(self.s[j + 2:j + 6], 16))); j += 6; continue
                m = re.match(r'\{([0-9a-fA-F]+)\}', self.s[j + 2:j + 12]) if e == 'u' else None
                if m:
                    out.append(chr(int(m.group(1), 16))); j += 2 + m.end(); continue
                out.append({'n': '\n', 't': '\t'}.get(e, e)); j += 2; continue
            if c == q:
                self.i = j + 1
                t = ''.join(out)
                return t.encode('utf-16', 'surrogatepass').decode('utf-16', 'replace') if any('\ud800' <= x <= '\udfff' for x in t) else t
            if c == '\n' and q != '`':
                raise Skip
            out.append(c); j += 1
        raise Skip

    def expr(self):
        """쉼표나 닫는 괄호까지 건너뛴다"""
        d = 0
        while self.i < self.n:
            c = self.s[self.i]
            if c in '"\'`':
                self.string(); continue
            if c in '([{':
                d += 1
            elif c in ')]}':
                if not d:
                    return OPAQUE
                d -= 1
            elif c == ',' and not d:
                return OPAQUE
            self.i += 1
        raise Skip

    def value(self, depth=0):
        self.ws()
        if self.i >= self.n or depth > 12:
            raise Skip
        c, at = self.s[self.i], self.i
        v = OPAQUE
        if c in '"\'`':
            v = self.string()
        elif c == '{':
            v = self.obj(depth)
        elif c == '[':
            v = []; self.i += 1
            while True:
                self.ws()
                if self.s[self.i:self.i + 1] == ']':
                    self.i += 1; break
                v.append(self.value(depth + 1)); self.ws()
                if self.s[self.i:self.i + 1] == ',':
                    self.i += 1
        else:
            return self.expr()
        self.ws()
        if self.s[self.i:self.i + 1] not in (',', '}', ']', '', ';', ')') and depth:   # 'a'+b 처럼 이어지는 식
            self.i = at
            return self.expr()
        return v

    def obj(self, depth=0):
        o = {}; self.i += 1
        while True:
            self.ws()
            c = self.s[self.i:self.i + 1]
            if c == '}':
                self.i += 1; return o
            if c == ',':
                self.i += 1; continue
            if c and c in '"\'':
                k = self.string()
            else:
                m = re.compile(r'[\w$]+').match(self.s, self.i)
                if not m:
                    raise Skip
                k = m.group(0); self.i = m.end()
            self.ws()
            if self.s[self.i:self.i + 1] != ':':
                if self.s[self.i:self.i + 1] in (',', '}'):
                    o[k] = OPAQUE; continue
                raise Skip
            self.i += 1
            o[k] = self.value(depth + 1)


def lang_keys(o):
    """{원래 키: 표준 언어} 언어가 셋 이상이고 언어가 아닌 키가 섞이지 않은 묶음만"""
    m = {k: ALIAS[k.lower()] for k in o if k.lower() in ALIAS}
    return m if len(set(m.values())) >= 3 and 'en' in m.values() and len(o) - len(m) <= 1 else None


def objects(code):
    """코드에서 언어 묶음 객체를 모두 찾는다"""
    done, seen = -1, set()
    for m in re.finditer(r'''(?<![\w$.-])["']?(?:ko|en)["']?\s*:\s*(?=["'`\[{])''', code):
        if m.start() < done:
            continue
        j = m.start() - 1
        while j >= 0 and code[j].isspace():
            j -= 1
        if j < 0 or code[j] != '{' or j in seen:
            continue
        seen.add(j)
        p = Lit(code, j)
        try:
            o = p.obj()
        except (Skip, IndexError):
            continue
        if lang_keys(o):
            done = p.i
            yield code.count('\n', 0, j) + 1, o


def pairs(o, where, out, miss):
    """언어 묶음을 같은 자리끼리 나란히 놓는다. 한쪽에만 있는 키는 miss 로"""
    lk = lang_keys(o)
    V = {l: o[k] for k, l in lk.items()}
    if all(isinstance(v, str) and re.search(r'\.\w{2,4}(?:\?|$)', v) for v in V.values()):     # 파일 주소 표
        return
    lack = [l for l in LANGS if l not in V]
    if lack and not (lack == ['ko']):                                            # 한국어 원문이 본문에 있고 나머지 넷만 적은 표는 정상
        miss.append((SURE, '%s: %s 가 통째로 없음' % (where, ', '.join(Q.LANG_KO[l] for l in lack))))

    def walk(ns, path):
        vals = {l: v for l, v in ns.items() if v is not OPAQUE}
        if len(vals) < 2:
            return
        kinds = {type(v) for v in vals.values()}
        if kinds == {str}:
            if any(re.search(r'Noto S|PingFang|Hiragino|sans-serif', v) for v in vals.values()):      # 글꼴 이름 목록
                return
            out.append((where + (' ' + '.'.join(path) if path else ''), {l: Q.strip_tags(v) for l, v in vals.items()}))
        elif kinds == {dict}:
            ks = []
            for v in vals.values():
                ks += [k for k in v if k not in ks]
            for k in ks:
                no = [l for l in vals if k not in vals[l]]
                if no and len(no) < len(vals):
                    has = next(v[k] for v in vals.values() if k in v)
                    miss.append((SURE if isinstance(has, str) and re.search(r'\w{2}', has) else MAYBE, '%s %s: %s 에 없음 (있는 쪽: %s)' % (where, '.'.join(path + [k])[:70], ', '.join(Q.LANG_KO[l] for l in no), str(has)[:40] if isinstance(has, str) else '…')))
                walk({l: v[k] for l, v in vals.items() if k in v}, path + [k])
        elif kinds == {list}:
            n = {l: len(v) for l, v in vals.items()}
            if len(set(n.values())) > 1:
                miss.append((MAYBE, '%s %s: 목록 길이가 다름 %s' % (where, '.'.join(path), ', '.join('%s %d' % (Q.LANG_KO[l], x) for l, x in n.items()))))
                return                                                           # 자리가 어긋나 짝지을 수 없다
            for i in range(min(n.values())):
                walk({l: v[i] for l, v in vals.items()}, path + [str(i)])
    walk(V, [])


class DataL(HTMLParser):
    """data-l="ko" … 형제 요소를 부모마다 묶는다"""
    VOID = {'br', 'img', 'input', 'meta', 'link', 'hr', 'source', 'wbr', 'path', 'circle', 'rect', 'use', 'stop'}

    def __init__(self):
        super().__init__()
        self.st, self.groups = [dict(tag='', kids={}, l=None)], []

    def handle_starttag(self, tag, attrs):
        if tag in self.VOID:
            return
        a = dict(attrs)
        self.st.append(dict(tag=tag, kids={}, l=ALIAS.get((a.get('data-l') or '').lower()), t=[], at=self.getpos()[0]))

    def handle_endtag(self, tag):
        if tag in self.VOID or not any(x['tag'] == tag for x in self.st[1:]):
            return
        while len(self.st) > 1:
            x = self.st.pop()
            if x['l']:
                self.st[-1]['kids'].setdefault(x['l'], []).append(''.join(x['t']).strip())
            else:
                self.st[-1].setdefault('t', []).extend(x['t'])
            if x['kids']:
                self.groups.append((x['at'], x['kids']))
            if x['tag'] == tag:
                break

    def handle_data(self, d):
        if self.st[-1]['tag'] not in ('script', 'style'):
            self.st[-1].setdefault('t', []).append(d)


def extra_rules(recs):
    out = []
    for key, t in recs:
        for l, W in WORDS.items():
            s = t.get(l) or ''
            for a, b in W.items():
                if a in s and a in SURE_WORDS:
                    out.append((SURE, '%s · %s에서 쓰지 않는 낱말 %s → %s: %s' % (key, Q.LANG_KO[l], a, b, s.replace('\n', ' ')[:46])))
                    break
                if a in s:
                    out.append((MAYBE, '%s · %s 낱말 확인 %s → %s?: %s' % (key, Q.LANG_KO[l], a, b, s.replace('\n', ' ')[:46])))
                    break
        en = (t.get('en') or '').strip()
        if len(re.findall(r'[A-Za-z]{3,}', en)) >= 3:
            same = [l for l in ('ja', 'zh-TW', 'zh-CN') if (t.get(l) or '').strip() == en]
            if same:
                out.append((MAYBE, '%s · %s 가 영어 그대로: %s' % (key, ', '.join(Q.LANG_KO[l] for l in same), en[:46])))
        if re.search(r'\b(?:U\.S|U\.K|St|Mt|Dr|Mr|Mrs|vs)\.$', en):                       # 줄임말의 점을 문장 끝으로 잘못 보고 자른 글
            out.append((SURE, '%s · 영어 문장이 줄임말에서 잘림: %s' % (key, en[-60:])))
        ko = t.get('ko') or ''
        if len(ko) >= 24:
            for l in LANGS[1:]:
                r = len(t.get(l) or '') / len(ko)
                if t.get(l) and not (.75 if l == 'en' else .3) <= r <= (5 if l == 'en' else 2.4):
                    out.append((MAYBE, '%s · %s 길이가 한국어의 %.1f배: %s' % (key, Q.LANG_KO[l], r, t[l].replace('\n', ' ')[:40])))
    return out


def judge(recs, slug, zh):
    res = []
    skip = [e[2] for e in Q.EXEMPT if e[0] != 'E02' and e[1] in (slug, slug.replace('-map', ''))] + [e[2] for e in Q.EXEMPT if e[0] == 'E01' and 'history' in slug]
    for rule, v in Q.text_rules(recs, zh, slug in Q.COSMIC, skip).items():
        for sev, m in v:
            res.append((SURE if rule in ('빈칸', '언어 섞임') and '영어에 한자' not in m else MAYBE, '[%s] %s' % (rule, m)))
    return res + extra_rules(recs)


def scan_file(f, zh):
    s = open(os.path.join(ROOT, f), encoding='utf-8', errors='replace').read()
    recs, miss = [], []
    if f.endswith('.json'):
        def walk(o, path):
            if isinstance(o, dict):
                if lang_keys(o):
                    pairs(o, '.'.join(path) or '(맨 위)', recs, miss); return
                for k, v in o.items():
                    walk(v, path + [k])
            elif isinstance(o, list):
                for i, v in enumerate(o):
                    walk(v, path + [str(i)])
        try:
            walk(json.loads(s), [])
        except ValueError as e:
            miss.append((SURE, 'JSON 문법 오류 %s' % e))
    else:
        code = [(0, s)]
        if f.endswith('.html'):
            code = [(s.count('\n', 0, m.start(1)), m.group(1)) for m in re.finditer(r'<script\b(?![^>]*\bsrc=)[^>]*>(.*?)</script>', s, re.S | re.I)]
            p = DataL(); p.feed(s)
            for at, kids in p.groups:
                n = max(len(v) for v in kids.values())
                lack = [l for l in LANGS if l not in kids]
                if len(kids) >= 2 and lack:
                    miss.append((SURE, '%d째 줄 data-l 묶음에 %s 없음' % (at, ', '.join(Q.LANG_KO[l] for l in lack))))
                for i in range(n):
                    recs.append(('%d째 줄 data-l' % at, {l: v[i] if i < len(v) else '' for l, v in kids.items()}))
        for off, c in code:
            for ln, o in objects(c):
                pairs(o, '%d째 줄' % (off + ln), recs, miss)
    return recs, miss


def blog(zh):
    """같은 글의 다섯 언어판: 파일이 모두 있고 물음·표 칸·그림의 개수가 같은지, 글자가 섞이지 않았는지"""
    out, n = defaultdict(list), 0
    D = {'ko': 'ko', 'en': 'en', 'ja': 'ja', 'zh-TW': 'zh-tw', 'zh-CN': 'zh-cn'}
    names = sorted({os.path.basename(f) for f in glob.glob(os.path.join(ROOT, 'blog', '*', '*.html'))})
    for name in names:
        shape, recs, body = {}, [], {}
        for l, d in D.items():
            p = os.path.join(ROOT, 'blog', d, name)
            if not os.path.exists(p):
                out['blog/*/' + name].append((SURE, '%s 판이 없음' % Q.LANG_KO[l])); continue
            m = re.search(r'<main.*?</main>', open(p, encoding='utf-8').read(), re.S).group(0)
            shape[l] = tuple(len(re.findall('<%s[ >]' % t, m)) for t in ('h3', 'td', 'img'))
            body[l] = [Q.strip_tags(x) for x in re.findall(r'<(?:h1|h2|h3|p|li|td|th|summary|strong)\b[^>]*>(.*?)</(?:h1|h2|h3|p|li|td|th|summary|strong)>', m, re.S)]
        if len(set(shape.values())) > 1:
            out['blog/*/' + name].append((MAYBE, '언어마다 물음·표 칸·그림 수가 다름(h3, td, img): ' + ' · '.join('%s %s' % (Q.LANG_KO[l], v) for l, v in shape.items())))
        same = len({len(v) for v in body.values()}) == 1 and len(body) == 5
        for i in range(max(len(v) for v in body.values())):
            recs.append(('%d번째 글' % (i + 1), {l: v[i] for l, v in body.items() if i < len(v)}) if same else ('%d번째 글' % (i + 1), {**{l: v[i] for l, v in body.items() if i < len(v)}}))
        n += len(recs)
        res = judge(recs, name, zh)
        if not same:
            res = [x for x in res if '섞임' in x[1] or '낱말' in x[1]]
        out['blog/*/' + name] += res
    return out, n


def scan(only=''):
    zh = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'usan_qa_zh.json'), encoding='utf-8'))
    files = [f for f in subprocess.run(['git', '-c', 'core.quotepath=false', 'ls-files', '-co', '--exclude-standard', '*.html', '*.js', '*.json'], cwd=ROOT, capture_output=True, text=True).stdout.split('\n')
             if f and not f.startswith(SKIP) and not f.startswith(('blog/', 'scripts/')) and only in f and os.path.exists(os.path.join(ROOT, f))]
    out, total = {}, 0
    for f in files:
        recs, miss = scan_file(f, zh)
        slug = os.path.basename(f).rsplit('.', 1)[0]
        if f.startswith('episodes/'):
            slug = f.split('/')[1]
        total += len(recs)
        r = miss + judge(recs, slug, zh)
        if r:
            out[f] = r
    extra = []
    for slug, name in (('roman', '로마'), ('bible', '성경'), ('crusades', '십자군'), ('korea', '한국사'), ('moneypower', '돈의 권력'), ('worldciv', '4대 문명'), ('ww1', '1차 대전'), ('ww2', '2차 대전')):
        extra.append(('%s 3D 자막(assets/i18n/3d/%s.json)' % (name, slug), Q.film_records(ROOT, slug), slug))
    extra.append(('대항해시대 3D 자막(discovery-timeline-v2*.json)', Q.parallel_records(ROOT, ['discovery-timeline-v2%s.json' % x for x in ('', '.en', '.ja', '.zh-tw', '.zh-cn')], ('hook', 'scenes', 'end'), ''), 'discovery'))
    for pg in Q.discover(ROOT, 'all', ''):
        if pg['kind'] != 'main':
            slug = os.path.basename(pg['path'])[:-5]
            extra.append(('%s 본문 묶음·단어장(%s)' % (pg['name'], pg['path']), Q.records_static(ROOT, pg), slug))
    for name, recs, slug in extra:
        if only in name and recs:
            total += len(recs)
            r = judge(recs, slug, zh)
            if r:
                out[name] = r
    if not only or 'blog' in only:
        b, n = blog(zh)
        total += n
        out.update({k: v for k, v in b.items() if v})
    return out, total


def report(out, total, path):
    uniq = {f: list(dict.fromkeys(v)) for f, v in out.items()}
    C = Counter(s for v in uniq.values() for s, _ in v)
    L = ['# 5개국어 글 감사', '', '묶음 %d개 · 확실 %d건 · 의심 %d건' % (total, C[SURE], C[MAYBE]), '']
    for want in (SURE, MAYBE):
        L += ['## ' + want, '']
        for f, v in sorted(uniq.items(), key=lambda x: -sum(1 for s, _ in x[1] if s == want)):
            m = [t for s, t in v if s == want]
            if m:
                L += ['### %s (%d)' % (f, len(m)), ''] + ['- ' + t.replace('\n', ' ') for t in m] + ['']
    open(path, 'w', encoding='utf-8').write('\n'.join(L))
    return uniq, C


def selftest():
    zh = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'usan_qa_zh.json'), encoding='utf-8'))
    code = '''var T={ko:{a:'지도 열기',b:"지도 닫기 단추",n:{c:'설정'}},en:{a:'Open the map',b:'',n:{c:'Settings'}},ja:{a:'地図を開く',b:'閉じる',n:{}},'zh-TW':{a:'打开地圖',b:'關閉',n:{c:'設定'}},'zh-CN':{a:'添加到主画面',b:'關閉',n:{c:'设置'}}};
    var ok={ko:'예',en:'Yes',ja:'はい','zh-TW':'是','zh-CN':'是'}, half={ko:'하나 둘',en:'Sixteen U.S.',ja:'一つ二つ'}, x={ko:f('가'),en:g(1,{a:2}),ja:'い'+b,'zh-TW':'一','zh-CN':'一'};'''
    recs, miss = [], []
    for ln, o in objects(code):
        pairs(o, 'T', recs, miss)
    txt = '\n'.join('%s|%s' % x for x in miss + judge(recs, 't', zh))
    want = {'빈 값': r'확실\|\[빈칸\].*영어 없음', '키 누락': r'확실\|T n\.c: 일본어 에 없음', '번체에 간체': r'번체에 간체 글자 .*打开地圖', '간체에 번체': r'간체에 번체 글자', '지역 낱말': r'주画面|主画面 → 主屏幕', '언어 누락': r'번체, 간체 가 통째로 없음', '잘린 문장': r'줄임말에서 잘림'}
    bad = [k for k, rx in want.items() if not re.search(rx, txt)] + (['정상 묶음 오탐'] if "'예'" in txt or '예)' in txt else [])
    p = DataL(); p.feed('<h3><span data-l="ko">가</span><span data-l="en">A</span></h3>')
    if [sorted(k) for _, k in p.groups] != [['en', 'ko']]:
        bad.append('data-l 묶음')
    print('자가 점검 ' + ('실패: ' + ', '.join(bad) + '\n' + txt if bad else '통과: 심어 둔 오류 %d종 모두 검출' % len(want)))
    sys.exit(1 if bad else 0)


def main():
    a = argparse.ArgumentParser(description='5개국어 글 감사')
    a.add_argument('--only', default='')
    a.add_argument('--out', default='i18n_report.md')
    a.add_argument('--strict', action='store_true')
    a.add_argument('--selftest', action='store_true')
    g = a.parse_args()
    if g.selftest:
        selftest()
    out, total = scan(g.only)
    uniq, C = report(out, total, g.out)
    print('묶음 %d개 · 확실 %d건 · 의심 %d건 → %s' % (total, C[SURE], C[MAYBE], g.out))
    for f, v in sorted(uniq.items(), key=lambda x: -sum(1 for s, _ in x[1] if s == SURE)):
        for s, t in v:
            if s == SURE:
                print('  %s | %s' % (f, t.replace('\n', ' ')[:170]))
    sys.exit(1 if g.strict and C[SURE] else 0)


if __name__ == '__main__':
    main()
