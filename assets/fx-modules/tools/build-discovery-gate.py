#!/usr/bin/env python3
"""우산노트 · 대항해시대 2~8장면 공개 일정 변환기

data/discovery_scenes_2to8_gate.json  →  discovery-gate-data.js (화면이 바로 읽는 작은 자료)
같은 규칙으로 exploration-map.html 의 장면 영토(regions)를 그 장면 100% 시점 상태로 맞춘다.
그 시점에 아직 오스만령이 아닌 곳(heldRegions)은 칠하지 않는다.

사용: python3 assets/fx-modules/tools/build-discovery-gate.py [--check]
"""
import json, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent.parent
ROOT = HERE.parent.parent
SRC = HERE / 'data' / 'discovery_scenes_2to8_gate.json'
OUT = HERE / 'discovery-gate-data.js'
PAGE = ROOT / 'exploration-map.html'
BUF = ['buf', '오스만 조공·미병합 지역']


def final_regions(c):
    r = dict(c['base']['regions'])
    for t in c['territories']:
        if t['layer'] == 'site':
            r[t['region']] = t['toKey']
    return r


def convert(src):
    out = {}
    for c in src['scenes']:
        by = lambda f: [x['startPct'] for x in sorted((t for t in c['texts'] if t['field'] == f), key=lambda t: t['index'])]
        out[c['sceneIndex']] = {
            'open': c['revealAllPct'],
            'pins': [[p['id'], p['startPct'], p['endPct'], p['detailStartPct'], p['nextHintStartPct']] for p in sorted(c['pins'], key=lambda p: p['index'])],
            'routes': [{'from': r['from'], 'to': r['to'], 's': r['startPct'], 'e': r['endPct'],
                        **({'kf': r['keyframes'], 'kf2': r['keyframes2D']} if r.get('keyframes') else {})} for r in c['routes']],
            'lines': [[l['startPct'], l['endPct']] for l in sorted(c['lines'], key=lambda l: l['index'])],
            'base': c['base']['regions'],
            'terr': [[t['region'], t['fromKey'], t['toKey'], t['startPct'], t['endPct']] for t in c['territories'] if t['layer'] == 'site'],
            'points': by('points'), 'facts': by('facts'),
            'legend': [[l['key'], l['startPct']] for l in sorted(c['legend'], key=lambda l: l['index'])],
        }
    return out


def page(html, src):
    i = html.index('var DATA = ') + len('var DATA = ')
    data, n = json.JSONDecoder().raw_decode(html[i:])
    for c in src['scenes']:
        s = data['scenes'][c['sceneIndex']]
        assert [p['id'] for p in s['pins']] == [p['id'] for p in sorted(c['pins'], key=lambda p: p['index'])], c['sceneNo']
        fin = final_regions(c)
        s['regions'] = {k: fin[k] for k in [*[k for k in s['regions'] if k in fin], *[k for k in fin if k not in s['regions']]]}
        if 'buf' in fin.values() and all(l[0] != 'buf' for l in s['legend']):
            s['legend'].append(BUF)
        held = [h['region'] for h in c['heldRegions'] if h['region'] in s['regions']]
        assert not held, (c['sceneNo'], held)
    return html[:i] + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + html[i + n:]


def main():
    src = json.loads(SRC.read_text(encoding='utf-8'))
    js = ('/* 자동 생성 파일 · 직접 고치지 말 것. 원본 data/discovery_scenes_2to8_gate.json, 변환 tools/build-discovery-gate.py */\n'
          'window.USAN_DGATE_DATA=' + json.dumps(convert(src), ensure_ascii=False, separators=(',', ':')) + ';\n')
    html = PAGE.read_text(encoding='utf-8')
    new = page(html, src)
    if '--check' in sys.argv:
        ok = OUT.read_text(encoding='utf-8') == js and new == html
        print('OK' if ok else '다시 변환 필요')
        sys.exit(0 if ok else 1)
    OUT.write_text(js, encoding='utf-8')
    if new != html:
        PAGE.write_text(new, encoding='utf-8', newline='')
    print('변환 완료', OUT.name, len(js), 'bytes')


if __name__ == '__main__':
    main()
