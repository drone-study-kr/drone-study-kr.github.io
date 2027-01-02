#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""북유럽 신화 시범과 대지도(assets/myth-norse, assets/myth-icons) 자료 검사. 브라우저 없이 1초

  python3 scripts/check_myth_norse.py
  python3 scripts/check_myth_norse.py --selftest    일부러 어긴 예를 모두 잡는지 확인

보는 것: 세계 아홉 곳과 장면 여섯~여덟 개, 5개국어 빈칸·글자 섞임, 출처 연결, 역본의 저작권 조건, 톨킨 창작 요소 0건, 로딩 화면 번짐(H11), 아이콘 원본 일치.
규격은 docs/MYTH_NORSE_SPEC.md.
"""
import copy, json, os, re, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
DIR = ('assets/myth-norse', 'assets/myth-norse/world', 'assets/myth-icons')
NINE = {'asgard', 'vanaheim', 'alfheim', 'midgard', 'jotunheim', 'svartalfheim', 'niflheim', 'muspelheim', 'hel'}
# 소설과 영화에서 온 말. 에다에 나오는 난쟁이 이름 일부(Gandalfr 등)도 소설로 읽히므로 쓰지 않는다
TOLKIEN = [r'tolkien', r'middle[- ]earth', r'\bhobbits?\b', r'gandalf', r'\bfrodo\b', r'\bbilbo\b', r'sauron', r'mordor', r'\bor[ck]s?\b', r'nazg', r'gondor', r'\brohan\b', r'\bmoria\b', r'mithril', r'balrog', r'silmaril', r'\bthorin\b', r'\bgimli\b', r'legolas', r'aragorn', r'elrond', r'mirkwood', r'\bdwarves\b', r'\bdwarven\b', r'\belven\b', r'\belvish\b',
           '톨킨', '중간계', '가운데땅', '호빗', '간달프', '사우론', '모르도르', '오크', '곤도르', '미스릴', '발록', '레골라스', '엘프', '드워프', '절대반지',
           'トールキン', '中つ国', 'ホビット', 'ガンダルフ', 'サウロン', 'モルドール', 'オーク', 'ミスリル', 'エルフ', 'ドワーフ', '托爾金', '托尔金', '中土', '哈比', '霍比特', '甘道夫', '索倫', '索伦', '魔多', '半獸人', '半兽人', '秘銀', '秘银', '魔戒']
# 유니코드 룬 칸의 U+16F1~16F3 은 톨킨이 만든 글자다
TOLKIEN_RUNE = re.compile('[\u16f1-\u16f3]')


def texts(o, path=''):
    if isinstance(o, dict):
        if set(LANGS) & set(o):
            yield path, o
        else:
            for k, v in o.items():
                yield from texts(v, path + '/' + str(o.get('id', '')) + '.' + k)
    elif isinstance(o, list):
        for v in o:
            yield from texts(v, path)


def check(d, files):
    bad = []
    ws = {w['id']: w for w in d['worlds']}
    nine = {i for i, w in ws.items() if w['kind'] == 'world'}
    if nine != NINE:
        bad.append('아홉 세계가 다름: ' + ', '.join(sorted(nine ^ NINE)))
    if ws.get('valhalla', {}).get('kind') != 'hall' or ws.get('valhalla', {}).get('inside') != 'asgard':
        bad.append('발할라는 아스가르드 안의 전당(kind=hall, inside=asgard)이어야 함')
    if not (ws.get('hel', {}).get('disputed') and ws.get('hel', {}).get('note')):
        bad.append('헬에 이설 표시와 설명이 없음')
    if not 6 <= len(d['scenes']) <= 8 or [s['no'] for s in d['scenes']] != list(range(1, len(d['scenes']) + 1)):
        bad.append('장면 수나 번호가 맞지 않음')
    for x in d['worlds'] + d['scenes']:
        if not x['refs']:
            bad.append(x['id'] + ': 출처 없음')
        for r in x['refs']:
            w = d['works'].get(r['w'])
            if not w or w['src'] not in d['sources']:
                bad.append('%s: 없는 출처 %s' % (x['id'], r['w']))
            elif w['unit'] != 'part' and not re.fullmatch(r'\d+(-\d+)?(, \d+(-\d+)?)*', r['at']):
                bad.append('%s: 연·절 번호가 이상함 %r' % (x['id'], r['at']))
    for s in d['scenes']:
        for i in s['focus'] + [p for r in s['routes'] for p in r[:2]]:
            if i not in ws:
                bad.append('%s: 없는 세계 %s' % (s['id'], i))
    for k, s in d['sources'].items():   # 미국(1931년 전 발행)과 사후 70년 나라에서 모두 보호 기간이 끝난 역본만
        if s['published'] >= 1931 or s['died'] + 70 >= 2027:
            bad.append('%s: 역본의 보호 기간이 남아 있음(발행 %d, 역자 사망 %d)' % (k, s['published'], s['died']))
    for p, o in texts(d):
        for l in LANGS:
            t = o.get(l)
            if not isinstance(t, str) or (not t.strip() and '.part' not in p):
                bad.append('%s: %s 빈칸' % (p, l))
                continue
            if l != 'ko' and re.search('[가-힣]', t) or l not in ('ja',) and re.search('[ぁ-んァ-ヶ]', t) or l == 'en' and re.search('[\u3400-\u9fff]', t):
                bad.append('%s: %s 에 다른 언어 글자' % (p, l))
    for f, t in files.items():
        for w in TOLKIEN:
            m = re.search(w, t, re.I)
            if m:
                bad.append('%s: 톨킨 창작 요소로 읽히는 말 "%s"' % (f, m.group(0)))
        if TOLKIEN_RUNE.search(t):
            bad.append(f + ': 톨킨이 만든 룬 글자(U+16F1~16F3)')
        if f.endswith('.html'):
            if 'usannote-loader' in re.sub(r'<!--.*?-->', '', t, flags=re.S):
                bad.append(f + ': 시범 화면은 로딩 화면을 부르지 않음')
            if not re.search(r'name="robots" content="noindex', t) or 'rel="canonical"' in t:
                bad.append(f + ': 시범 화면은 noindex 이고 canonical 이 없어야 함')
            for css in re.findall(r'<style>(.*?)</style>', t, re.S):
                if re.search(r'(?:^|[},/])\s*(?:svg|path|g|circle|\*)\s*\{[^}]*\b(?:stroke|fill|filter)\s*:', css):
                    bad.append(f + ': 모든 그림에 걸리는 stroke·fill·filter (H11)')
        if f.endswith('.svg') and '<style' in t:
            bad.append(f + ': 아이콘에 스타일 시트 (H11)')
    return bad


def atlas(d, a, p):
    """대지도: 지명·자막 5개국어와 출처, 장면의 길이 지도 안에 있고 시각이 차례대로인지"""
    bad = []
    ids = {w['id'] for w in d['worlds']}
    if set(a['seats']) != ids:
        bad.append('대지도: 이름표 자리가 세계와 다름 ' + ', '.join(sorted(set(a['seats']) ^ ids)))
    for x in a['places']:
        for r in x['refs']:
            if r['w'] not in d['works']:
                bad.append('%s: 없는 출처 %s' % (x['id'], r['w']))
        if not x['refs']:
            bad.append(x['id'] + ': 출처 없음')
    if len(a['steps']) != len(d['scenes']) or len(p['scenes']) != len(d['scenes']) + 1:
        bad.append('대지도: 장면 수가 다름')
    for i, s in enumerate(a['steps'], 1):
        if s[0][0] != 0 or [t for t, _ in s] != sorted({t for t, _ in s}):
            bad.append('대지도 장면 %d: 자막 시각이 차례대로가 아님' % i)
    b = p['box']
    for i, s in enumerate(p['scenes']):
        for r in s['routes']:
            if any(not (b[0] < x < b[2] and b[1] < y < b[3]) for x, y in r['ll']) or not 0 <= r['k'][0][0] < r['k'][-1][0] <= 100:
                bad.append('대지도 장면 %d: 길이 지도 밖이거나 시각이 이상함' % i)
            if 'm' in r and r['m']['name'] not in a['moverNames']:
                bad.append('대지도 장면 %d: 이름 없는 이동체 %s' % (i, r['m']['name']))
    for q, o in texts(a):
        for l in LANGS:
            t = o.get(l)
            if not isinstance(t, str) or not t.strip():
                bad.append('대지도%s: %s 빈칸' % (q, l))
            elif l != 'ko' and re.search('[가-힣]', t) or l != 'ja' and re.search('[ぁ-んァ-ヶ]', t) or l == 'en' and re.search('[\u3400-\u9fff]', t):
                bad.append('대지도%s: %s 에 다른 언어 글자' % (q, l))
    return bad


def load():
    d = json.load(open(os.path.join(ROOT, DIR[0], 'norse.json'), encoding='utf-8'))
    fs = {}
    for a in DIR:
        for n in sorted(os.listdir(os.path.join(ROOT, a))):
            if n.endswith(('.json', '.html', '.js', '.svg', '.md')):
                fs[a + '/' + n] = open(os.path.join(ROOT, a, n), encoding='utf-8').read()
    return d, fs


def selftest():
    d, fs = load()
    miss = []
    def t(name, want, f):
        x, y = copy.deepcopy(d), dict(fs)
        f(x, y)
        if not any(want in b for b in check(x, y)):
            miss.append(name)
    W = lambda x, i: next(w for w in x['worlds'] if w['id'] == i)
    t('세계 빠짐', '아홉 세계', lambda x, y: x['worlds'].remove(W(x, 'hel')))
    t('발할라를 세계로', '발할라', lambda x, y: W(x, 'valhalla').update(kind='world'))
    t('이설 표시 없음', '이설', lambda x, y: W(x, 'hel').pop('disputed'))
    t('장면 과다', '장면 수', lambda x, y: x['scenes'].append(dict(x['scenes'][0], no=9)))
    t('출처 없음', '출처 없음', lambda x, y: x['scenes'][0].update(refs=[]))
    t('브로더 1916', '보호 기간', lambda x, y: x['sources']['ye'].update(died=1971, published=1916))
    t('빈칸', '빈칸', lambda x, y: x['scenes'][1]['text'].update(ja=''))
    t('언어 섞임', '다른 언어', lambda x, y: x['scenes'][1]['text'].update(en='나무'))
    t('톨킨 말', '톨킨 창작', lambda x, y: y.update({'a.json': '중간계'}))
    t('톨킨 룬', '룬 글자', lambda x, y: y.update({'a.svg': '\u16f1'}))
    t('전역 stroke', 'H11', lambda x, y: y.update({'a.html': '<style>svg{stroke:red}</style>'}))
    t('로딩 화면 연결', '로딩', lambda x, y: y.update({'a.html': '<script src="usannote-loader.js">'}))
    w = os.path.join(ROOT, DIR[1])
    a0, p0 = (json.load(open(os.path.join(w, n), encoding='utf-8')) for n in ('atlas.json', 'norse.json'))
    def u(name, want, f):
        a, p = copy.deepcopy(a0), copy.deepcopy(p0)
        f(a, p)
        if not any(want in b for b in atlas(d, a, p)):
            miss.append(name)
    route = lambda p: next(s for s in p['scenes'] if s['routes'])['routes'][0]
    u('대지도 이름표 빠짐', '이름표 자리', lambda a, p: a['seats'].pop('hel'))
    u('대지도 출처 없음', '출처 없음', lambda a, p: a['places'][0].update(refs=[]))
    u('대지도 없는 출처', '없는 출처', lambda a, p: a['places'][0]['refs'][0].update(w='zzz'))
    u('대지도 자막 차례', '차례대로', lambda a, p: a['steps'][0].reverse())
    u('대지도 길이 밖', '지도 밖', lambda a, p: route(p)['ll'].append([90, 0]))
    u('대지도 빈칸', '빈칸', lambda a, p: a['places'][0]['text'].update({'zh-CN': ''}))
    u('대지도 언어 섞임', '다른 언어', lambda a, p: a['places'][0]['text'].update(en='바다'))
    print('자가 점검: ' + ('놓친 것 ' + ', '.join(miss) if miss else '일부러 어긴 예 19개를 모두 잡음'))
    return 1 if miss else 0


if __name__ == '__main__':
    if '--selftest' in sys.argv:
        sys.exit(selftest())
    d, fs = load()
    bad = check(d, fs)
    w = os.path.join(ROOT, DIR[1])
    a, p = (json.load(open(os.path.join(w, n), encoding='utf-8')) for n in ('atlas.json', 'norse.json'))
    bad += atlas(d, a, p)
    if subprocess.run([sys.executable, os.path.join(ROOT, 'scripts', 'build_myth_icons.py'), '--check'], stdout=subprocess.DEVNULL).returncode:
        bad.append('아이콘이 scripts/build_myth_icons.py 의 원본과 다름')
    if subprocess.run([sys.executable, '-B', os.path.join(ROOT, 'scripts', 'build_myth_norse_atlas.py'), '--check'], stdout=subprocess.DEVNULL).returncode:
        bad.append('대지도 자료가 scripts/build_myth_norse_atlas.py 의 원본과 다름')
    print('\n'.join('- ' + b for b in bad) if bad else '위반 0: 세계 9곳 · 장면 %d개 · 5개국어 · 출처 %d종 · 대지도 지명 %d곳 · 길 %d개 · 파일 %d개' % (len(d['scenes']), len(d['sources']), len(a['places']), sum(len(s['routes']) for s in p['scenes']), len(fs)))
    sys.exit(1 if bad else 0)
