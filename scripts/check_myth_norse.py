#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""북유럽 신화 시범(assets/myth-norse, assets/myth-icons) 자료 검사. 브라우저 없이 몇 초

  python3 scripts/check_myth_norse.py
  python3 scripts/check_myth_norse.py --selftest    일부러 어긴 예를 모두 잡는지 확인

보는 것: 세계 아홉 곳과 장면 여섯~여덟 개, 5개국어 빈칸·글자 섞임, 출처 연결, 역본의 저작권 조건, 톨킨 창작 요소 0건, 로딩 화면 번짐(H11), 아이콘 원본 일치.
대륙 지도(worldmap.*): 길의 처음과 끝이 norse.json 의 장면과 같고 세계의 자리와 만나는지(M05), 배와 요르문간드가 바다에 있는지(M01), 룬 글자 0건.
규격은 docs/MYTH_NORSE_SPEC.md.
"""
import copy, json, math, os, re, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
DIR = ('assets/myth-norse', 'assets/myth-icons')
NINE = {'asgard', 'vanaheim', 'alfheim', 'midgard', 'jotunheim', 'svartalfheim', 'niflheim', 'muspelheim', 'hel'}
# 소설과 영화에서 온 말. 에다에 나오는 난쟁이 이름 일부(Gandalfr 등)도 소설로 읽히므로 쓰지 않는다
TOLKIEN = [r'tolkien', r'middle[- ]earth', r'\bhobbits?\b', r'gandalf', r'\bfrodo\b', r'\bbilbo\b', r'sauron', r'mordor', r'\bor[ck]s?\b', r'nazg', r'gondor', r'\brohan\b', r'\bmoria\b', r'mithril', r'balrog', r'silmaril', r'\bthorin\b', r'\bgimli\b', r'legolas', r'aragorn', r'elrond', r'mirkwood', r'\bdwarves\b', r'\bdwarven\b', r'\belven\b', r'\belvish\b',
           '톨킨', '중간계', '가운데땅', '호빗', '간달프', '사우론', '모르도르', '오크', '곤도르', '미스릴', '발록', '레골라스', '엘프', '드워프', '절대반지',
           'トールキン', '中つ国', 'ホビット', 'ガンダルフ', 'サウロン', 'モルドール', 'オーク', 'ミスリル', 'エルフ', 'ドワーフ', '托爾金', '托尔金', '中土', '哈比', '霍比特', '甘道夫', '索倫', '索伦', '魔多', '半獸人', '半兽人', '秘銀', '秘银', '魔戒']
# 유니코드 룬 칸의 U+16F1~16F3 은 톨킨이 만든 글자다
TOLKIEN_RUNE = re.compile('[\u16f1-\u16f3]')
ANY_RUNE = re.compile('[\u16a0-\u16ff]')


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


def sea_depth():
    """해안까지의 거리(칸). 바다는 음수. Pillow 가 없으면 None"""
    try:
        from PIL import Image
    except ImportError:
        return None
    im = Image.open(os.path.join(ROOT, DIR[0], 'world', 'mask.webp')).convert('RGB')
    px, (w, h) = im.load(), im.size
    def at(x, y):
        s = px[min(w - 1, max(0, int(x / 16 * w))), min(h - 1, max(0, int(y / 10.5 * h)))][0] / 127.5 - 1.004
        return s * abs(s)
    return at


def check_world(d, g, files, depth):
    bad = []
    pl, ws = g['places'], {w['id'] for w in d['worlds']}
    if set(pl) != ws:
        bad.append('대륙 지도에 없는 자리: ' + ', '.join(sorted(set(pl) ^ ws)))
    if set(g['lands']) != NINE:
        bad.append('대륙 지도의 땅이 아홉이 아님')
    for s in d['scenes']:
        rs = g['routes'].get(s['id'])
        if rs is None or [(r['from'], r['to']) for r in rs] != [tuple(r[:2]) for r in s['routes']]:
            bad.append('%s: 길이 norse.json 의 장면과 다름' % s['id'])
            continue
        for r in rs:
            if r['pts'][0] != pl[r['from']]['at'] or r['pts'][-1] != pl[r['to']]['at']:
                bad.append('%s: 길의 끝점이 세계의 자리와 만나지 않음 (M05)' % s['id'])
    for p, o in texts(g['marks']):
        for l in LANGS:
            if not o.get(l):
                bad.append('marks%s: %s 빈칸' % (p, l))
    for k in g['tour']:
        if k[4] not in ws and k[4] not in g['marks']:
            bad.append('수면 모드의 길에 없는 이름 ' + str(k[4]))
    for f, t in files.items():
        if '/worldmap' in f and ANY_RUNE.search(t):
            bad.append(f + ': 대륙 지도에 룬 글자')
    if depth:
        for x, y, a, z in g['ships']:   # 뱃머리에서 고물까지
            if max(depth(x + math.cos(a) * u * z, y + math.sin(a) * u * z) for u in (-.15, -.07, 0, .07, .15)) > -.006:
                bad.append('배가 땅에 걸침 (%.2f, %.2f) (M01)' % (x, y))
        S = g['serpent']
        for i in range(720):
            t = i / 720 * 2 * math.pi
            for q in (-.20, 0, .20):
                if depth(S['at'][0] + (S['r'][0] + q) * math.cos(t), S['at'][1] + (S['r'][1] + q) * math.sin(t)) > 0:
                    bad.append('요르문간드의 바닷길에 땅이 있음 (각도 %.2f)' % t)
                    return bad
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
    g, dep = json.load(open(os.path.join(ROOT, DIR[0], 'worldmap.json'), encoding='utf-8')), sea_depth()
    def m(name, want, f):
        x, y = copy.deepcopy(g), dict(fs)
        f(x, y)
        if not any(want in b for b in check_world(d, x, y, dep)):
            miss.append(name)
    m('길의 끝점 어긋남', 'M05', lambda x, y: x['routes']['baldr'][0]['pts'].pop())
    m('다른 길', '장면과 다름', lambda x, y: x['routes']['hammer'][0].update(to='hel'))
    m('대륙 지도의 룬', '룬 글자', lambda x, y: y.update({'assets/myth-norse/worldmap.html': '\u16b1'}))
    if dep:
        m('땅 위의 배', 'M01', lambda x, y: x['ships'].append([8.0, 5.2, 0, 1]))
        m('땅 위의 뱀', '바닷길', lambda x, y: x['serpent'].update(r=[2.5, 1.5]))
    print('자가 점검: ' + ('놓친 것 ' + ', '.join(miss) if miss else '일부러 어긴 예 %d개를 모두 잡음' % (17 if dep else 15)))
    return 1 if miss else 0


if __name__ == '__main__':
    if '--selftest' in sys.argv:
        sys.exit(selftest())
    d, fs = load()
    bad = check(d, fs)
    dep = sea_depth()
    bad += check_world(d, json.load(open(os.path.join(ROOT, DIR[0], 'worldmap.json'), encoding='utf-8')), fs, dep)
    if not dep:
        print('미검사: Pillow 가 없어 배와 뱀의 자리를 보지 못함')
    if subprocess.run([sys.executable, os.path.join(ROOT, 'scripts', 'build_myth_icons.py'), '--check'], stdout=subprocess.DEVNULL).returncode:
        bad.append('아이콘이 scripts/build_myth_icons.py 의 원본과 다름')
    print('\n'.join('- ' + b for b in bad) if bad else '위반 0: 세계 9곳 · 장면 %d개 · 5개국어 · 출처 %d종 · 파일 %d개' % (len(d['scenes']), len(d['sources']), len(fs)))
    sys.exit(1 if bad else 0)
