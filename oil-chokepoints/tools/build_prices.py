#!/usr/bin/env python3
"""유가 자료 만들기 → data/prices.json   저장소 맨 위에서: python3 oil-chokepoints/tools/build_prices.py [--fetch] [--check]
세 자료는 재는 값이 서로 달라 하나로 잇지 않는다
  annual  1970~1973  미국 정유사의 수입 원유 구입 가격, 연평균 (EIA R1300____3, 연간)
  rac     1974-01~1987-04  같은 값, 월평균 (EIA R1300____3, 월간)
  brent   1987-05~   유럽 브렌트유 현물, 월평균 (EIA RBRTE). GitHub datasets/oil-prices 가 EIA 자료를 옮겨 둔 CSV 를 쓴다
글에 나오는 하루 가격(daily · wti)은 --fetch 때 하루 자료에서 골라 data/src/daily-picks.csv 에 적는다. 손으로 적지 않는다
모두 그때의 달러이며 물가를 반영하지 않았다. --check 는 파일을 쓰지 않고 지금 prices.json 이 원본과 같은지만 본다"""
import csv, io, json, os, sys, urllib.request
H = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); SRC = os.path.join(H, 'data/src'); OUT = os.path.join(H, 'data/prices.json')
BASE = 'https://raw.githubusercontent.com/datasets/oil-prices/main/data/'; READ = '2027-01-02'   # 자료를 받은 날
def rows(p): return list(csv.reader(open(os.path.join(SRC, p), encoding='utf-8')))[1:]
def get(f): return [(r[0], float(r[1])) for r in list(csv.reader(io.StringIO(urllib.request.urlopen(BASE + f, timeout=60).read().decode())))[1:] if r[1]]
def fetch():
    m = get('brent-monthly.csv'); open(os.path.join(SRC, 'brent-monthly.csv'), 'w').write('month,usd\n' + ''.join(f'{d[:7]},{v}\n' for d, v in m))
    b, w = get('brent-daily.csv'), get('wti-daily.csv'); top = lambda L, a, z: max((x for x in L if a <= x[0] <= z), key=lambda x: x[1])
    picks = [('brent', 'all-time-high', *top(b, '1987', '9999')), ('brent', '2022-high', *top(b, '2022-01', '2022-12-31')), ('brent', '2026-high', *top(b, '2026-01', '2026-12-31')), ('brent', 'latest', *b[-1]), ('wti', 'low', *min(w, key=lambda x: x[1]))]
    open(os.path.join(SRC, 'daily-picks.csv'), 'w').write('series,why,date,usd\n' + ''.join(','.join(map(str, p)) + '\n' for p in picks))
def build():
    rac = [float(v) for r in rows('eia-rac-monthly.csv') for v in r[1:] if v]; br = rows('brent-monthly.csv'); y, mo = 1987, 5
    for d, _ in br:
        assert d == f'{y}-{mo:02d}', ('빠진 달', d, y, mo); y, mo = (y + 1, 1) if mo == 12 else (y, mo + 1)
    assert len(rac) == 13 * 12 + 4, len(rac)
    pk = rows('daily-picks.csv')
    return {'unit': 'USD/barrel, nominal', 'read': READ, 'annual': {r[0]: float(r[1]) for r in rows('eia-rac-annual.csv')}, 'rac': {'start': '1974-01', 'v': rac}, 'brent': {'start': '1987-05', 'end': br[-1][0], 'v': [float(r[1]) for r in br]},
            'daily': {r[2]: float(r[3]) for r in pk if r[0] == 'brent'}, 'wti': {r[2]: float(r[3]) for r in pk if r[0] == 'wti'}, 'why': {r[1]: r[2] for r in pk}}
if __name__ == '__main__':
    if '--fetch' in sys.argv: fetch()
    s = json.dumps(build(), ensure_ascii=False, separators=(',', ':')) + '\n'
    if '--check' in sys.argv:
        same = os.path.exists(OUT) and open(OUT, encoding='utf-8').read() == s; print('prices.json = 원본' if same else 'prices.json 이 원본과 다르다'); sys.exit(0 if same else 1)
    open(OUT, 'w', encoding='utf-8').write(s); d = json.loads(s); print('월', len(d['rac']['v']) + len(d['brent']['v']), '마지막', d['brent']['end'], d['why'])
