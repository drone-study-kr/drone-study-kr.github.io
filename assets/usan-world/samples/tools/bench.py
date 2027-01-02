"""검사 서버(그래픽카드 없음)에서 전후의 한 장 시간을 잰다. 서로 견주는 데만 쓴다(CLAUDE.md F01). 실제 기기 값은 live.html 의 ⚙ → 이 기기에서 재기
python3 assets/usan-world/samples/tools/bench.py [장 수=4] [이것만. 예: pc/hansan]  → perf/server.json"""
import json, sys
from playwright.sync_api import sync_playwright
from common import *
N = int(sys.argv[1]) if len(sys.argv) > 1 else 4; ONLY = sys.argv[2] if len(sys.argv) > 2 else ''; F = HERE / 'perf/server.json'; SET = dict(mobile_low=('low', 390, 844), mobile=('medium', 488, 1055), pc=('high', 1440, 900)); out = json.loads(F.read_text())['result'] if ONLY and F.exists() else {}
with sync_playwright() as p:
    for k, (tier, w, h) in SET.items():
        for s in SCENES:
            if ONLY and ONLY not in f'{k}/{s}': continue
            for m in ('before', 'after'):
                b = browser(p); err = []; g = page(b, serve(), w, h, err); r = g.evaluate(OPEN, [s, m, tier, w, h]); q = [g.evaluate('async([t,n])=>{const r=await E.bench(t,n,2);return {...r,...E.info()}}', [t, N]) for t in CUTS]
                ms = [x['median'] for x in q]; r.update(tier=tier, size=f'{w}x{h}', ms=[round(x) for x in ms], avg=round(sum(ms) / 3), calls=[x['calls'] for x in q], tris=[x['tris'] for x in q], errors=err); out[f'{k}/{s}/{m}'] = r; print(k, s, m, r['ms'], r['calls'], r['memMB'], err[:2], flush=True); b.close()
                F.write_text(json.dumps(dict(about='그래픽카드 없는 검사 서버의 소프트웨어 렌더러. 전과 후를 견주는 데만 쓴다', frames=N, result=out), ensure_ascii=False, indent=1))
