#!/usr/bin/env python3
"""다음 지도(assets/usan-world/webgl-maps/next/)의 검사기. 앞선 11편의 검사(webgl_maps_qa.py)에 아래를 더한다.

  pip install playwright shapely pillow
  python3 scripts/webgl_maps_next_qa.py [편 …]              모든 장면을 초당 30장으로 걸어 본다(모바일 390×844, PC 1440×900)
  python3 scripts/webgl_maps_next_qa.py --capture [편 …]    docs/webgl-maps/<편>-mobile.webp · -pc.webp
  python3 scripts/webgl_maps_next_qa.py --json 파일 …

더하는 것
  해안선 대조   그려진 배와 병사의 자리를 코어가 쓰는 칸 그림이 아니라 줄이지 않은 Natural Earth 1:10m 도형에 따로 대어 본다. 배는 뱃머리와 고물도 본다
  모바일 용량   그래픽 메모리(텍스처 + 꼭짓점 셈)와 첫 화면까지 내려받은 크기가 각각 35MB 이하
  이동체 떨림   글자뿐 아니라 배와 병사의 자리와 크기도 한 장 만에 되돌아오는 폭이 0.5px 이하
  보이는 몫     이동체가 있는 길마다, 움직이는 동안 실제로 그려진 몫. 숨겨서 통과한 것을 드러낸다
"""
import argparse, asyncio, io, json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import check_maps_next_10 as spec
import webgl_maps_qa as base

ROOT, VIEW = base.ROOT, base.VIEW
WORKS = ['black-death', 'imjin', 'us-civil-war', 'polo-zhenghe', 'aztec-inca']
STILLS = {'black-death': (4, 1), 'imjin': (3, 2), 'us-civil-war': (4, 0), 'polo-zhenghe': (5, 2), 'aztec-inca': (2, 2)}     # [장면, 길]. 그 길의 60%를 간 순간
MB = 35
SPOTS = """() => { const m = __map, out = [], seen = []; m.probe = true; for (let s = 0; s < m.scenes; s++) { __go(s); const D = m.pack.scenes[s].dur, n = Math.round(D * 5), R = m.pack.scenes[s].routes, on = R.map(() => 0), all = R.map(() => 0), site = {}; for (let f = 0; f <= n; f++) { const t = f / n * 100; m.update(t, { dt: .2, playing: true, dry: true, force: true }); const S = m.spots(); R.forEach((r, i) => { if (r.u.some(u => u) && t > r.k[0][0] + 2 && t < r.k[1][0]) { all[i]++; if (S.some(q => q[0] === i && q[5] >= .35)) on[i]++; } }); for (const q of S) if (q[2] === 'site') { const a = site[q[1]] || (site[q[1]] = { at: t, px: +q[6].toFixed(1) }); if (q[5] > .99 && a.full == null) a.full = +((t - a.at) / 100 * D).toFixed(2); } else out.push([s + 1, R[q[0]].i, q[1], q[2], +q[3].toFixed(5), +q[4].toFixed(5), q[5], q[6], q[7], q[8], q[9]]); } R.forEach((r, i) => { if (all[i]) seen.push([s + 1, r.i, +(on[i] / all[i]).toFixed(2)]); }); for (const k in site) seen.push([s + 1, k, site[k]]); } m.probe = false; return { out, seen }; }"""

# 이동체의 떨림: 카메라와 길은 한쪽으로 가는데 모형의 자리가 잇달아 두 번 되돌아오거나(지그재그) 크기가 한 장 만에 되돌아오면 떨림이다(초당 30장). jump 는 한 장에 크기가 바뀐 폭
SHAKE = """() => { const m = __map; let pos = 0, size = 0, jump = 0, at = '', as = ''; m.probe = true; for (let s = 0; s < m.scenes; s++) { __go(s); const n = Math.round(m.pack.scenes[s].dur * 30), H = new Map(); for (let f = 0; f <= n; f++) { m.update(f / n * 100, { dt: 1 / 30, playing: true, dry: true, force: true }); const now = new Set(); for (const q of m.spots()) { if (q[2] === 'site' || !(q[10] > -60 && q[10] < innerWidth + 60 && q[11] > -60 && q[11] < innerHeight + 60)) continue; const id = q[0] + q[1] + q[12]; now.add(id); const h = H.get(id) || []; h.push([q[10], q[11], q[5] * q[6]]); if (h.length > 4) h.shift(); H.set(id, h); const k = h.length; if (k > 1) { const j = Math.abs(h[k - 1][2] - h[k - 2][2]); if (j > jump) jump = j; } if (k === 4) { const d = [0, 1, 2].map(i => [h[i + 1][0] - h[i][0], h[i + 1][1] - h[i][1], h[i + 1][2] - h[i][2]]), L = d.map(v => Math.hypot(v[0], v[1])); if (d[0][0] * d[1][0] + d[0][1] * d[1][1] < 0 && d[1][0] * d[2][0] + d[1][1] * d[2][1] < 0 && Math.min(...L) > pos) { pos = Math.min(...L); at = (s + 1) + ' ' + id + ' ' + (f / n * 100).toFixed(1); } if (d[0][2] * d[1][2] < 0 && Math.min(Math.abs(d[0][2]), Math.abs(d[1][2])) > size) { size = Math.min(Math.abs(d[0][2]), Math.abs(d[1][2])); as = (s + 1) + ' ' + id + ' ' + (f / n * 100).toFixed(1); } } } for (const k of H.keys()) if (!now.has(k)) H.delete(k); } } m.probe = false; return { pos: +pos.toFixed(2), size: +size.toFixed(2), jump: +jump.toFixed(2), at, as }; }"""


def shore(out):
    """줄이지 않은 1:10m 도형과 대조: 배의 한가운데나 뱃머리 · 고물(길이의 92%)이 땅 위, 병사의 한가운데가 바다 위인 것"""
    from shapely import STRtree, points
    import math
    if not out: return []
    polys, tree = spec.coast(); bad = {}
    def on(f):
        P = points([(q[4] + q[8] * q[10] * f / max(.2, math.cos(math.radians(q[5]))), q[5] + q[9] * q[10] * f) for q in out]); return set(tree.query(P, predicate='intersects')[0].tolist())
    mid, ends = on(0), on(.46) | on(-.46)
    for i, q in enumerate(out):
        if (q[3] == 'sea' and (i in mid or i in ends)) or (q[3] == 'land' and i not in mid): bad.setdefault((q[0], q[1], q[2], q[3]), [0, round(q[4], 4), round(q[5], 4), '몸통' if i in mid or q[3] == 'land' else '끝'])[0] += 1
    return [[*k, *v] for k, v in bad.items()]


async def run(o):
    from playwright.async_api import async_playwright
    url, out, bad = base.serve(), {}, 0
    async with async_playwright() as p:
        b = await p.chromium.launch(args=base.ARGS, **({'executable_path': o.chrome} if o.chrome else {}))
        async def page(view, q):
            w, h, d, m = VIEW[view]; c = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=d, is_mobile=m, has_touch=m); g = await c.new_page(); err, got = [], []
            g.on('pageerror', lambda e: err.append('오류 ' + str(e)[:200])); g.on('console', lambda e: err.append(e.type + ' ' + e.text[:200]) if e.type == 'error' else None); g.on('response', lambda r: (err.append(f'{r.status} {r.url}') if r.status >= 400 else None, got.append(r)))
            await g.goto(url + q); await g.wait_for_function('window.__READY', timeout=120000); return c, g, err, got
        for key in o.works or WORKS:
            if o.capture:
                from PIL import Image
                s, n = STILLS[key]; r = next(r for r in json.loads((ROOT / f'assets/usan-world/webgl-maps/next/{key}.json').read_text('utf-8'))['scenes'][s - 1]['routes'] if r['i'] == n); t = base.moment(r['k'])
                for view in VIEW:
                    c, g, err, _ = await page(view, f'map={key}&scene={s}&t={t}&dpr={1.5 if view == "mobile" else 1}'); await g.wait_for_timeout(2500); im = Image.open(io.BytesIO(await g.screenshot())).convert('RGB'); im.save(ROOT / f'docs/webgl-maps/{key}-{view}.webp', 'WEBP', quality=80, method=6); print('캡처', key, view, im.size, err); bad += bool(err); await c.close()
                continue
            for view in VIEW:
                c, g, err, got = await page(view, f'map={key}&dpr=1&t=0'); await g.wait_for_timeout(300); size = 0
                for r in got:
                    try: size += len(await r.body())
                    except Exception: pass
                r = await g.evaluate(base.WALK); r['lang'] = await g.evaluate(base.LANGS) if view == 'pc' else []; q = await g.evaluate(SPOTS); r['shake'] = await g.evaluate(SHAKE); r['mb'] = await g.evaluate('__map.stats().mb'); r['down'] = round(size / 1048576, 1); r['shore'] = shore(q['out']); r['spots'] = len(q['out']); r['seen'] = q['seen']; low = [x for x in q['seen'] if isinstance(x[1], int) and x[2] < .5]; sites = [x for x in q['seen'] if isinstance(x[1], str)]
                v = [n for n, x in {'오류': err, '길 4개 초과': r['active'] > 4, '이름표 급점프': r['step'] > 25.01, '떨림': max(r['jitter'], r['flip'], r['shake']['pos'], r['shake']['size']) > .5, '땅 위의 배': r['badShip'] or any(x[3] == 'sea' for x in r['shore']), '바다 위의 병사': r['badMan'] or any(x[3] == 'land' for x in r['shore']), '모바일 용량': view == 'mobile' and max(r['mb'], r['down']) > MB, '삼각형': r['tris'] > 1.5e6, 'GL 오류': r['gl'], '겹침': r['hits'], '번역': r['lang'], '유적': [x for x in sites if x[2].get('full', 9) > 2 or not 12 <= x[2]['px'] <= 84], '그 밖': r['notes']}.items() if x]
                print('🔴' if v else '🟢', key, view, f"삼각형 {r['tris']:,} · 호출 {r['calls']} · 그래픽 {r['mb']}MB · 내려받기 {r['down']}MB · 또렷한 길 최대 {r['active']} · 글 이동 {r['step']:.1f}px · 떨림 {max(r['jitter'], r['flip']):.2f}px · 이동체 떨림 자리 {r['shake']['pos']:.2f}px 크기 {r['shake']['size']:.2f}px(한 장 최대 {r['shake']['jump']:.1f}px) · 1:10m 대조 {r['spots']:,}점 중 어긋남 {sum(x[4] for x in r['shore'])}", ' '.join(v), r['shake']['at'] if r['shake']['pos'] > .5 else '', r['shake']['as'] if r['shake']['size'] > .5 else '', err[:3], r['hits'][:6], r['lang'][:8], r['shore'][:12])
                if low: print('   🟡 절반 넘게 숨은 길 [장면, 길, 보인 몫]', low)
                if sites: print('   유적', [(x[0], x[1], x[2].get('full'), x[2]['px']) for x in sites])
                bad += bool(v); out[f'{key}/{view}'] = {**r, 'err': err}; await c.close()
        await b.close()
    if o.json: Path(o.json).write_text(json.dumps(out, ensure_ascii=False, indent=1), 'utf-8')
    return 1 if bad else 0


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('works', nargs='*'); a.add_argument('--capture', action='store_true'); a.add_argument('--json'); a.add_argument('--chrome', default=''); sys.exit(asyncio.run(run(a.parse_args())))
