#!/usr/bin/env python3
"""3D 영상 2편(로마 제국 · 대항해시대)의 5개국어 시각 대응표를 만든다.

그림은 언어와 상관없이 한국어 시각표 하나로 흐르고, 언어마다 길이와 쉼이 다른 녹음은
'녹음의 이 시각 = 그림의 이 시각' 표로 그림에 맞춘다. 표는 문장이 시작하는 시각을 이은 것이다.

  python3 scripts/build_3d_sync.py            assets/usannote-3d/sync/{roman,discovery}.js 를 다시 만든다
  python3 scripts/build_3d_sync.py --check    만든 파일이 원본과 같은지, 녹음의 md5 가 맞는지만 본다(다르면 1로 끝난다)

원본: 대항해시대 discovery-timeline-v2[.언어].json 의 say · voice(hook · title · end) / 로마 audio/roman-3d/voices.json
"""
import hashlib
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LANGS = ['ko', 'en', 'ja', 'zh-tw', 'zh-cn']
p = lambda *a: os.path.join(ROOT, *a)


def load(f):
    return json.load(open(p(f), encoding='utf-8'))


def md5(f):
    return hashlib.md5(open(p(f), 'rb').read()).hexdigest()[:8]


def discovery():
    marks, src = {}, {}
    for l in LANGS:
        f = 'discovery-timeline-v2%s.json' % ('' if l == 'ko' else '.' + l)
        d = load(f)
        v, t = d['voice'], d['hook']['dur']
        m = list(v['hook'])
        for i, s in enumerate(d['scenes']):
            m.append(v['title'][i])
            m += [round(t + a, 2) for b in s['beats'] for a, _ in b['say']]
            t = round(t + s['dur'], 2)
        m.append(v['end'])
        marks[l], src[l] = m, (v['file'], v['md5'], f)
    return marks, src


def roman():
    v = {x['lang']: x for x in load('audio/roman-3d/voices.json')['voices']}
    return {l: v[v[l].get('same', l)]['say'] for l in LANGS}, {l: (v[l]['file'], v[l]['md5'], 'audio/roman-3d/voices.json') for l in LANGS}


def build(name, fn):
    marks, src = fn()
    bad, film = [], marks['ko']
    for l in LANGS:
        m = marks[l]
        if len(m) != len(film):
            bad.append('%s %s: 문장 수 %d ≠ 한국어 %d' % (name, l, len(m), len(film)))
        if any(b - a < .2 for a, b in zip(m, m[1:])):
            bad.append('%s %s: 시각의 차례가 뒤바뀌었거나 0.2초보다 가까움' % (name, l))
        f, h, where = src[l]
        if not os.path.isfile(p(f)) or md5(f) != h:
            bad.append('%s %s: 녹음(%s)이 시각표(%s)를 잰 것과 다름' % (name, l, f, where))
    if len({md5(src[l][0]) for l in LANGS if os.path.isfile(p(src[l][0]))}) != len(LANGS):
        bad.append('%s: 언어가 다른데 내용이 같은 녹음 파일이 있음' % name)
    js = ('/* scripts/build_3d_sync.py 가 만든 파일. 직접 고치지 않는다. film = 그림(한국어 시각표)의 초, 언어별 배열 = 그 언어 녹음의 초 */\n'
          'window.USAN_U3D_SYNC=' + json.dumps({'film': film, 'voice': {l: (0 if marks[l] == film else marks[l]) for l in LANGS}}, separators=(',', ':')) + ';\n')
    return js, bad


def main():
    check, bad = '--check' in sys.argv, []
    for name, fn in (('roman', roman), ('discovery', discovery)):
        js, b = build(name, fn)
        bad += b
        out = p('assets/usannote-3d/sync/%s.js' % name)
        old = open(out, encoding='utf-8').read() if os.path.isfile(out) else ''
        if check:
            if old != js:
                bad.append('%s: 원본이 바뀌었는데 다시 만들지 않음' % os.path.relpath(out, ROOT))
        elif not b and old != js:
            open(out, 'w', encoding='utf-8').write(js)
            print('썼음', os.path.relpath(out, ROOT), len(js), '바이트')
    print('\n'.join('🔴 ' + x for x in bad) or '🟢 3D 영상 2편 × 5개국어: 시각 대응표와 녹음이 맞음')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
