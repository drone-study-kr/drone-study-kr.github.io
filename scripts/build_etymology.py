#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""어원·상식 팝업 자료(assets/data/etymology-100.json)를 마스터팩에서 만든다

  python3 scripts/build_etymology.py            scripts/etymology/etymology_*.md 를 모두 읽어 검사하고 JSON 을 쓴다
  python3 scripts/build_etymology.py --check    원본과 JSON 이 같은지만 본다
  python3 scripts/build_etymology.py --strict   1~100번이 모두 있어야 통과(공개 전에 쓴다)
  python3 scripts/build_etymology.py --selftest 일부러 넣은 오류를 모두 잡는지 확인

글은 마스터팩에서만 온다. 태그·시대·표기 고침은 scripts/etymology/curation.json 에만 적는다.
빠진 번호를 지어내지 않는다. 없는 번호는 JSON 의 missing 에 그대로 남긴다.
"""
import argparse, glob, json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SRC = os.path.join(ROOT, 'scripts', 'etymology')
OUT = os.path.join(ROOT, 'assets', 'data', 'etymology-100.json')
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
TOTAL = 100
MARK = '[추정/전승]'
HOOK = {'ko': '훅:', 'en': 'Hook:', 'ja': 'フック：', 'zh-TW': '鉤子：', 'zh-CN': '钩子：'}
SURE = {'ko': '확실', 'en': 'Certain', 'ja': '確実', 'zh-TW': '確定', 'zh-CN': '确定'}
FIELD = {'전쟁사': 'war', '문명/인물': 'civilization', '경제/사회': 'economy', '과학/우주': 'science', '세계 명작/지리': 'classics'}
DEFTAG = {'war': ['war'], 'civilization': ['culture'], 'economy': ['economy'], 'science': ['science'], 'classics': ['literature']}
# 추정/전승 항목의 글에는 이런 말이 하나는 있어야 한다(단정 금지)
HEDGE = {'ko': r'이야기가 있|다는 이야기|다고 합니다|전해|추정|설이 있|알려져|봅니다|본다|단정하기|확정되지|분명하지|논쟁|증거는 없',
         'en': r'\b(?:may|might|said to|reportedly|possibly|perhaps|believed|thought to|linked to|not settled|not clear|uncertain|debated|no proof|lacking)\b',
         'ja': r'話があり|という話|伝わ|伝え|という説|とされ|かもしれ|といわれ|みられ|断定|確定して|不明|議論|証拠は|推定',
         'zh-TW': r'可能|相傳|據說|傳說|一說|據信|未定|不清楚|難定|爭論|沒有證據|沒有明確|估計', 'zh-CN': r'可能|相传|据说|传说|一说|据信|未定|不清楚|难定|争论|没有证据|没有明确|估计'}
ASK = re.compile(r'[?？]$|か。$')   # 묻는 말은 단정이 아니다
SHORT = re.compile(r'(?<![\w.,])\d[\d,.]*\s?(?:[KkMB]|bn|mn|Gyr|Myr)\b')
CLICHE = re.compile('전환점|역사를 바꾼|새로운 시대를 열|turning point|changed history|new era|転換点|歴史を変え|轉捩點|转折点|改變歷史|改变历史')


def parse(text, name='?'):
    """마스터팩 → {번호: {field, keyword, 언어별 [한 줄, 대본, 확실/추정, 출처]}}, 오류 목록"""
    items, err, cur = {}, [], None
    for ln, s in enumerate(text.split('\n'), 1):
        m = re.match(r'### (\d+) \| ([^|]+?) \| (.+?)\s*$', s)
        if m:
            n = int(m[1])
            if n in items:
                err.append('%s:%d %d번이 두 번 나온다' % (name, ln, n))
            if m[2] not in FIELD:
                err.append('%s:%d 모르는 분야 %s' % (name, ln, m[2]))
            cur = items[n] = {'field': FIELD.get(m[2], 'culture'), 'keyword': m[3], 't': {}}
            continue
        if s.startswith('###'):
            err.append('%s:%d 제목 줄 형식이 다르다: %s' % (name, ln, s[:40]))
            cur = None
        m = re.match(r'- ([A-Za-z-]+): (.+?)\s*$', s)
        if m and cur is not None:
            p = [x.strip() for x in m[2].split(' | ')]
            if m[1] not in LANGS or len(p) != 4 or not all(p) or not p[1].startswith(HOOK[m[1]]):
                err.append('%s:%d %s 줄이 "한 줄 | 훅 대본 | 확실/추정 | 출처" 꼴이 아니다' % (name, ln, m[1]))
                continue
            if m[1] in cur['t']:
                err.append('%s:%d %s 가 두 번 나온다' % (name, ln, m[1]))
            cur['t'][m[1]] = p
    return items, err


def years(ko):
    """한국어 글에 나온 해. 기원전은 음수"""
    return [-int(a) if bc else int(a) for bc, a in re.findall(r'(기원전 )?(?<!\d)(\d{3,4})년', ko)]


def convert(items, cur):
    err, warn, rows, used = [], [], [], set()
    for n in sorted(items):
        it, c = items[n], cur['items'].get(str(n))
        lack = [l for l in LANGS if l not in it['t']]
        if lack:
            err.append('%d번 %s 없음' % (n, ', '.join(lack)))
            continue
        if not c:
            warn.append('%d번(%s) 태그가 curation.json 에 없어 분야 태그만 붙였다' % (n, it['keyword']))
            c = {'tag': DEFTAG.get(it['field'], ['culture']), 'since': max(years(it['t']['ko'][1]) or [None], key=lambda x: x if x is not None else -10**9)}
        bad = [t for t in c['tag'] if t not in cur['vocab']]
        if bad:
            err.append('%d번 모르는 태그 %s' % (n, bad))
        est = [l for l in LANGS if it['t'][l][2].startswith(MARK)]   # '[추정/전승] uncertain' 처럼 뒤에 말이 붙기도 한다
        if est and len(est) < 5:
            err.append('%d번 추정/전승 표시가 언어마다 다르다: %s 만 있음' % (n, ', '.join(est)))
        row = {'id': 'etym-%03d' % n, 'no': n, 'field': it['field'], 'keyword': it['keyword'], 'certainty': 'tradition' if est else 'certain', 'tags': c['tag'], 'since': c['since'], 'lead': {}, 'hook': {}, 'body': {}, 'source': {}}
        for l in LANGS:
            lead, script, sure, src = it['t'][l]
            for i, f in enumerate(cur['fix']):
                if f['no'] == n and f['lang'] == l:
                    if f['from'] not in lead + script:
                        err.append('%d번 %s 고칠 말이 원문에 없다: %s' % (n, l, f['from']))
                    lead, script = lead.replace(f['from'], f['to']), script.replace(f['from'], f['to'])
                    used.add(i)
            if not est and (sure != SURE[l] or MARK in lead + script):
                err.append('%d번 %s 확실/추정 표시가 어긋난다: %s' % (n, l, sure))
            script = re.sub(r'\s*' + re.escape(MARK) + r'\s*', ' ', script[len(HOOK[l]):]).strip()
            lead = lead.replace(MARK, '').strip()
            if l in ('ja', 'zh-TW', 'zh-CN'):
                script = re.sub(r'(?<=[。？！]) ', '', script)
            m = re.match(r'.+?(?:[。？！]|[.?!](?=\s|$))', script)   # 3.8 의 점에서는 끊지 않는다
            hook = m[0] if m else script
            body = script[len(hook):].strip()
            if not body:
                err.append('%d번 %s 훅 뒤에 본문이 없다' % (n, l))
            if est and not ((ASK.search(hook) or c.get('plainHook') or re.search(HEDGE[l], hook)) and re.search(HEDGE[l], body)):
                err.append('%d번 %s 추정/전승인데 단정 표현이다: %s' % (n, l, hook))
            for s in (lead, script):
                if SHORT.search(s):
                    err.append('%d번 %s 숫자 축약: %s' % (n, l, SHORT.search(s)[0]))
                if CLICHE.search(s):
                    err.append('%d번 %s 상투어: %s' % (n, l, CLICHE.search(s)[0]))
                if l != 'ko' and re.search('[가-힣]', s):
                    err.append('%d번 %s 에 한글이 섞였다: %s' % (n, l, s))
            row['lead'][l], row['hook'][l], row['body'][l], row['source'][l] = lead, hook, body, src
        if len(set(row['source'].values())) == 1:                  # 다섯 언어가 같은 검색어면 번역문이 아니므로 한 번만 적는다
            row['source'] = row['source']['ko']
        y = years(row['lead']['ko'] + row['hook']['ko'] + row['body']['ko'])
        if y and c['since'] is not None and max(y) > c['since']:
            err.append('%d번 글의 해 %d 이 since %d 보다 늦다' % (n, max(y), c['since']))
        for k in ('for', 'not'):
            if c.get(k):
                row[k] = c[k]
                err += ['%d번 %s 에 모르는 작품 %s' % (n, k, w) for w in c[k] if w not in cur.get('works', {})]
        if c.get('nameNote'):
            row['nameNote'] = c['nameNote']
        if str(n) in cur.get('review', {}):
            row['review'] = cur['review'][str(n)]
        rows.append(row)
    err += ['고침 %d번 %s 를 쓸 항목이 없다' % (f['no'], f['lang']) for i, f in enumerate(cur['fix']) if i not in used and f['no'] in items]
    return rows, err, warn


def build():
    files = sorted(glob.glob(os.path.join(SRC, 'etymology_*.md')))
    cur = json.load(open(os.path.join(SRC, 'curation.json'), encoding='utf-8'))
    items, err = {}, []
    for f in files:
        got, e = parse(open(f, encoding='utf-8').read(), os.path.basename(f))
        err += e + ['%d번이 두 파일에 있다' % n for n in got if n in items]
        items.update(got)
    rows, e, warn = convert(items, cur)
    have = {r['no'] for r in rows}
    data = {'_': 'scripts/build_etymology.py 가 만든다. 손으로 고치지 않는다. certainty 가 tradition 이면 화면에 badge 를 반드시 함께 띄운다. since = 이 해보다 앞선 장면에는 꺼내지 않는다(음수는 기원전, null 은 상관없음). source 가 글자 하나면 다섯 언어가 함께 쓰는 검색어다. 꺼내 쓰기는 assets/etymology/usn-etymology.js 의 getEtymologyHints(작품, 언어)',
            'version': 1, 'total': TOTAL, 'count': len(rows), 'missing': [n for n in range(1, TOTAL + 1) if n not in have], 'langs': LANGS,
            'badge': {'mark': MARK, 'label': {'ko': '추정/전승', 'en': 'Unconfirmed / Tradition', 'ja': '推定・伝承', 'zh-TW': '推測/相傳', 'zh-CN': '推测/相传'}},
            'region': cur['region'], 'alias': cur['alias'], 'works': cur['works'], 'items': rows}
    return data, err + e, warn


def dump(d):
    head = {k: v for k, v in d.items() if k not in ('items', 'works')}
    line = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    return line(head)[:-1] + ',\n"works":{\n' + ',\n'.join('%s:%s' % (line(k), line(v)) for k, v in d['works'].items()) + '\n},\n"items":[\n' + ',\n'.join(line(r) for r in d['items']) + '\n]}\n'


def selftest():
    cur = {'vocab': ['war'], 'items': {'1': {'tag': ['war'], 'since': 1900}}, 'fix': []}
    P = {'ko': '한 줄 | 훅: 왜일까요? 그렇게 됐습니다. | 확실 | 출처', 'en': 'One | Hook: Why? It did. | Certain | src', 'ja': '一行 | フック：なぜか。そうなりました。 | 確実 | src', 'zh-TW': '一行 | 鉤子：為何？如此。 | 確定 | src', 'zh-CN': '一行 | 钩子：为何？如此。 | 确定 | src'}
    def run(**ch):
        q = dict(P, **{k.replace('_', '-'): v for k, v in ch.items()})
        it, e = parse('### 1 | 전쟁사 | 낱말\n' + '\n'.join('- %s: %s' % (l, v) for l, v in q.items() if v))
        return e + convert(it, cur)[1]
    T = [('정상', run(), False), ('언어 빠짐', run(ja=None), True), ('숫자 축약', run(en='One | Hook: Why? 5M people. | Certain | src'), True), ('한글 섞임', run(en='One | Hook: Why? It 물건. | Certain | src'), True),
         ('한 언어만 추정', run(ko='한 줄 | 훅: 왜라는 이야기가 있습니다. [추정/전승] 전해집니다. | [추정/전승] | 출처'), True),
         ('추정인데 단정', run(**{l.replace('-', '_'): '%s | %s%s%s | %s | s' % ('x', HOOK[l], '그렇다.' if l == 'ko' else 'So.' if l == 'en' else '是。', ' ' + MARK + ' y', MARK) for l in LANGS}), True),
         ('소수점에서 끊김', ['끊김'] if convert(parse('### 1 | 전쟁사 | 낱말\n' + '\n'.join('- %s: %s' % (l, v.replace('왜일까요?', '약 3.8입니다.').replace('Why?', 'About 3.8 now.').replace('なぜか。', '約3.8です。').replace('為何？', '約3.8。').replace('为何？', '约3.8。')) for l, v in P.items()))[0], cur)[0][0]['hook']['ja'] != '約3.8です。' else [], False),
         ('칸 부족', run(ko='한 줄 | 훅: 왜? 네. | 확실'), True), ('늦은 해', run(ko='한 줄 | 훅: 왜? 1999년입니다. | 확실 | 출처'), True)]
    bad = [n for n, e, want in T if bool(e) != want]
    print('자가 점검 %d/%d 통과' % (len(T) - len(bad), len(T)), '· 실패: ' + ', '.join(bad) if bad else '')
    return 1 if bad else 0


def main():
    a = argparse.ArgumentParser(description='어원·상식 팝업 자료 만들기')
    for x in ('--check', '--strict', '--selftest'):
        a.add_argument(x, action='store_true')
    a = a.parse_args()
    if a.selftest:
        return selftest()
    d, err, warn = build()
    print('항목 %d/%d · 언어 칸 %d/%d · 추정/전승 %d · 고친 표기 %d곳 · 사람 확인 대기 %d' % (d['count'], TOTAL, sum(len(r['lead']) for r in d['items']), d['count'] * 5, sum(r['certainty'] == 'tradition' for r in d['items']), len(json.load(open(os.path.join(SRC, 'curation.json'), encoding='utf-8'))['fix']), sum('review' in r for r in d['items'])))
    if d['missing']:
        print('없는 번호 %d개: %d~%d' % (len(d['missing']), d['missing'][0], d['missing'][-1]))
    for x in warn:
        print('🟡', x)
    for x in err:
        print('🔴', x)
    if err:
        return 1
    if a.check:
        same = os.path.exists(OUT) and open(OUT, encoding='utf-8').read() == dump(d)
        print('JSON 이 원본과 같다' if same else '🔴 JSON 이 원본과 다르다. 다시 만든다')
        if not same:
            return 1
    else:
        os.makedirs(os.path.dirname(OUT), exist_ok=True)
        open(OUT, 'w', encoding='utf-8').write(dump(d))
        print('썼다:', os.path.relpath(OUT, ROOT), os.path.getsize(OUT), 'bytes')
    return 1 if a.strict and d['missing'] else 0


if __name__ == '__main__':
    sys.exit(main())
