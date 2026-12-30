#!/usr/bin/env python3
"""우산노트 · 대항해시대 2~8장면 공개 일정 변환기

data/discovery_scenes_2to8_gate.json  →  discovery-gate-data.js (화면이 바로 읽는 작은 자료)
같은 규칙으로 exploration-map.html 의 장면 영토(regions)를 그 장면 100% 시점 상태로 맞춘다.
그 시점에 아직 오스만령이 아닌 곳(heldRegions)은 칠하지 않는다.
그리스·터키는 data/ottoman_1453_borders.geojson 의 31개 지역(split1453)으로 나눠 칠한다.
나눈 도형은 discovery-1453-regions.js 로 만들어 2D 지도와 3D 지구본이 함께 쓴다.

사용: python3 assets/fx-modules/tools/build-discovery-gate.py [--check]
"""
import json, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent.parent
ROOT = HERE.parent.parent
SRC = HERE / 'data' / 'discovery_scenes_2to8_gate.json'
OUT = HERE / 'discovery-gate-data.js'
GEO = HERE / 'data' / 'ottoman_1453_borders.geojson'
GEO_OUT = HERE / 'discovery-1453-regions.js'
WHOLE = ('Turkey', 'Greece')      # 나눈 지역이 대신하는 원래 도형
PAGE = ROOT / 'exploration-map.html'
BUF = ['buf', '오스만 조공·미병합 지역']


def base_regions(c):
    r = {k: v for k, v in c['base']['regions'].items() if k not in WHOLE}
    r.update(c['base']['split1453'])
    return r


def final_regions(c):
    r = base_regions(c)
    for t in c['territories']:
        r[t['region']] = t['toKey']
    return r


def regions_js(g):
    """나눈 지역 도형: 2D 는 SVG path, 3D 는 [다각형][고리][경도,위도,...]"""
    out = {}
    for f in g['features']:
        if not f['properties']['replacesRegion']:
            continue                     # 발칸 5곳은 사이트에 이미 있는 도형
        q = f['geometry']
        polys = q['coordinates'] if q['type'] == 'MultiPolygon' else [q['coordinates']]
        out[f['id'] if 'id' in f else f['properties']['id']] = [[[round(v, 3) for pt in ring[:-1] for v in pt] for ring in poly] for poly in polys]
    assert len(out) == 31, len(out)
    return ('/* 자동 생성 파일 · 직접 고치지 말 것. 원본 data/ottoman_1453_borders.geojson, 변환 tools/build-discovery-gate.py\n'
            '   1453년 그리스·터키 세부 경계(모식선). 역사 경계 대조: Cliopatria (Seshat Global History Databank), CC BY 4.0\n'
            '   https://github.com/Seshat-Global-History-Databank/cliopatria */\n'
            '(function(){ var R=window.USAN_1453_REGIONS=' + json.dumps(out, separators=(',', ':')) + ';\n'
            "  var g=document.getElementById('regions'), k; if(!g) return;\n"
            "  for(k in R){ var d=R[k].map(function(P){ return P.map(function(r){ var s=''; for(var i=0;i<r.length;i+=2) s+=(i?'L':'M')+((r[i]+150)*3).toFixed(2)+' '+((62-r[i+1])*3).toFixed(2); return s+'Z'; }).join(''); }).join('');\n"
            "    var e=document.createElementNS('http://www.w3.org/2000/svg','path'); e.setAttribute('class','terr hidden'); e.setAttribute('data-region',k); e.setAttribute('fill-rule','evenodd'); e.setAttribute('d',d); g.appendChild(e); }\n"
            '})();\n')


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
            'base': base_regions(c),
            'terr': [[t['region'], t['fromKey'], t['toKey'], t['startPct'], t['endPct']] for t in c['territories']],
            'points': by('points'), 'facts': by('facts'),
            'legend': [[l['key'], l['startPct']] for l in sorted(c['legend'], key=lambda l: l['index'])],
        }
    return out


def page(html, src):
    i = html.index('var DATA = ') + len('var DATA = ')
    data, n = json.JSONDecoder().raw_decode(html[i:])
    # 1장면(1453)은 2장면의 출발 상태와 같다
    s0, split = data['scenes'][0], src['scenes'][0]['base']['split1453']
    keep = {k: v for k, v in s0['regions'].items() if k not in WHOLE and k not in split}
    s0['regions'] = {**keep, **split}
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
    geo = regions_js(json.loads(GEO.read_text(encoding='utf-8')))
    html = PAGE.read_text(encoding='utf-8')
    new = page(html, src)
    if '--check' in sys.argv:
        ok = OUT.read_text(encoding='utf-8') == js and GEO_OUT.read_text(encoding='utf-8') == geo and new == html
        print('OK' if ok else '다시 변환 필요')
        sys.exit(0 if ok else 1)
    OUT.write_text(js, encoding='utf-8')
    GEO_OUT.write_text(geo, encoding='utf-8')
    if new != html:
        PAGE.write_text(new, encoding='utf-8', newline='')
    print('변환 완료', OUT.name, len(js), 'bytes')


if __name__ == '__main__':
    main()
