#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""북유럽 신화 대지도(assets/myth-norse/atlas.html, atlas/) 자료 검사. 브라우저 없이 1초

  python3 scripts/check_myth_norse_atlas.py
  python3 scripts/check_myth_norse_atlas.py --selftest    일부러 어긴 예를 모두 잡는지 확인

보는 것: 지명과 자막의 5개국어 빈칸·글자 섞임, 출처 연결, 자막 차례, 이동 경로의 자리, 수면 모드의 길, 요르문간드의 움직임과 자막, 만든 원본과 일치.
톨킨 창작 요소·로딩 화면 번짐(H11) 은 check_myth_norse.py 의 같은 검사를 대지도 파일에 쓴다. 규격은 docs/MYTH_NORSE_SPEC.md 8장.
"""
import copy, json, os, re, subprocess, sys
import check_myth_norse as C

W = os.path.join(C.ROOT, 'assets', 'myth-norse', 'atlas')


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
    # 수면 모드의 길: 아홉 세계를 모두 지나고 한 바퀴가 11~13분
    known = ids | {x['id'] for x in a['places']}
    for k in a['tour']:
        if not (b[0] < k[0] < b[2] and b[1] < k[1] < b[3]) or k[4] and k[4] not in known:
            bad.append('수면 모드: 지도 밖이거나 모르는 자리 %s' % k)
    miss = C.NINE - {k[4] for k in a['tour']}
    if miss or not 11 <= len(a['tour']) * 38 / 60 <= 13:
        bad.append('수면 모드: 지나지 않는 세계 %s, 한 바퀴 %.1f분' % (sorted(miss), len(a['tour']) * 38 / 60))
    # 요르문간드: 자막이 뭍에 오른다고 말하는 동안(다음 자막 전)에 움직이고, 끝은 비그리드 들판 앞
    say = [t for t, _ in a['steps'][-1]]
    at = next((i for i, (_, o) in enumerate(a['steps'][-1]) if '뱀이 뭍으로' in o['ko']), None)
    s, v = p['serpent'], next(x['ll'] for x in a['places'] if x['id'] == 'vigrid')
    if at is None or not say[at] - 4 <= s['k'][0] <= say[at] or not s['k'][0] < s['k'][1] <= say[at + 1]:
        bad.append('요르문간드: 움직이는 때가 자막과 다름')
    if ((s['ll'][-1][0] - v[0]) ** 2 + (s['ll'][-1][1] - v[1]) ** 2) ** .5 > 6 or s['sink'][0] < s['k'][1]:
        bad.append('요르문간드: 비그리드 들판 앞에서 끝나지 않거나 먼저 잠김')
    for q, o in C.texts(a):
        for l in C.LANGS:
            t = o.get(l)
            if not isinstance(t, str) or not t.strip():
                bad.append('대지도%s: %s 빈칸' % (q, l))
            elif l != 'ko' and re.search('[가-힣]', t) or l != 'ja' and re.search('[ぁ-んァ-ヶ]', t) or l == 'en' and re.search('[\u3400-\u9fff]', t):
                bad.append('대지도%s: %s 에 다른 언어 글자' % (q, l))
    return bad


def load():
    f = lambda *n: json.load(open(os.path.join(*n), encoding='utf-8'))
    d = C.load()[0]
    fs = {n: open(os.path.join(W, n), encoding='utf-8').read() for n in sorted(os.listdir(W)) if n.endswith(('.js', '.json'))}
    fs['atlas.html'] = open(W + '.html', encoding='utf-8').read()
    return d, f(W, 'atlas.json'), f(W, 'norse.json'), fs


def selftest():
    d, a0, p0, fs = load()
    miss = []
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
    u('수면 모드에서 빠진 세계', '수면 모드', lambda a, p: [a['tour'].remove(k) for k in list(a['tour']) if k[4] == 'hel'])
    u('뱀이 자막보다 늦음', '자막과 다름', lambda a, p: p['serpent'].update(k=[72, 78]))
    u('뱀이 들판에 못 미침', '비그리드', lambda a, p: p['serpent']['ll'].append([-12, -3]))
    for name, want, t in (('대지도 톨킨 말', '톨킨 창작', '중간계'), ('대지도 톨킨 룬', '룬 글자', '\u16f1'), ('대지도 로딩 화면', '로딩', '<script src="usannote-loader.js">')):
        if not any(want in b for b in C.check(d, dict(fs, **{'x.html': t}))):
            miss.append(name)
    print('자가 점검: ' + ('놓친 것 ' + ', '.join(miss) if miss else '일부러 어긴 예 13개를 모두 잡음'))
    return 1 if miss else 0


if __name__ == '__main__':
    if '--selftest' in sys.argv:
        sys.exit(selftest())
    d, a, p, fs = load()
    bad = C.check(d, fs) + atlas(d, a, p)
    if subprocess.run([sys.executable, '-B', os.path.join(C.ROOT, 'scripts', 'build_myth_norse_atlas.py'), '--check'], stdout=subprocess.DEVNULL).returncode:
        bad.append('대지도 자료가 scripts/build_myth_norse_atlas.py 의 원본과 다름')
    print('\n'.join('- ' + b for b in bad) if bad else '위반 0: 지명 %d곳 · 길 %d개 · 5개국어 · 파일 %d개' % (len(a['places']), sum(len(s['routes']) for s in p['scenes']), len(fs)))
    sys.exit(1 if bad else 0)
