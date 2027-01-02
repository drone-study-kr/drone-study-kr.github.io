#!/usr/bin/env python3
"""지도 원본(episodes/<편>/episode.json)의 영토 전환(reveal.scenes[].falls)을 One Earth 공용 규격 usannote.territory/1 로 옮긴다.
연도, 색, 이름, 땅 모양은 모두 원본에서 읽는다. 손으로 적는 값은 없다.
  python3 assets/usan-world/territory/tools/build_data.py            만들기
  python3 assets/usan-world/territory/tools/build_data.py --check    원본과 같은지 보기(다르면 1)"""
import json, os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..')); sys.path.insert(0, os.path.join(ROOT, 'scripts'))
from align_coast import decode
OUT = os.path.join(ROOT, 'assets/usan-world/territory/data'); EPS = ['roman-empire']
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']


def owner(rows, p):
    c = None
    for q in rows:
        if p >= q['s'] and (q.get('until') is None or p < q['until']): c = q['key']
    return c


def build(slug):
    ep = json.load(open(os.path.join(ROOT, 'episodes', slug, 'episode.json'), encoding='utf-8')); rev = ep['reveal']; sc = ep['geo'].get('scale', .01); out, used, keys = [], set(), set()
    for i, d in enumerate(rev['scenes']):
        for f in d.get('falls', []):
            own = {n: k for n, k in ((n, owner(r, f['s'] - .01)) for n, r in d['regions'].items()) if k}
            # 핀의 연도는 그 핀이 떠 있는 동안의 것을 쓴다
            pin = max((k for k, q in enumerate(d['pins']) if q['show'] <= f['s']), default=0); P = ep['scenes'][i]['pins'][pin]
            out.append({**f, 'scene': '%s#%d' % (slug + '-map', i + 1), 'pin': d['pins'][pin]['id'], 'at': P['ll'], 'year': P['year'], 'seconds': round((f['e'] - f['s']) / 100 * rev['DUR'], 3), 'owners': own})
            used |= set(own) | set(f['regions']); keys |= set(own.values()) | {f['from'], f['to']}
    geo = {n: [[[[round(x * sc, 3), round(y * sc, 3)] for x, y in r] for r in poly] for poly in decode(ep['geo']['regions'][n])] for n in sorted(used)}
    return {'schema': 'usannote.territory/1', 'source': 'episodes/%s/episode.json' % slug, 'factions': {k: {'color': ep['factions'][k]['color'], 'name': ep['factions'][k]['name']} for k in sorted(keys)}, 'transitions': out, 'regions': geo}


def main():
    bad = 0
    for slug in EPS:
        t = json.dumps(build(slug), ensure_ascii=False, separators=(',', ':')) + '\n'; f = os.path.join(OUT, slug + '.json')
        if '--check' in sys.argv:
            same = os.path.exists(f) and open(f, encoding='utf-8').read() == t; print(('같음 ' if same else '다름 ') + os.path.relpath(f, ROOT)); bad |= not same
        else:
            open(f, 'w', encoding='utf-8').write(t); print('만듦', os.path.relpath(f, ROOT), len(t) // 1024, 'KB')
    return bad


if __name__ == '__main__': sys.exit(main())
