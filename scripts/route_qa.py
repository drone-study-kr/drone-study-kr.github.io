#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M05 길과 화살표 검사. 지도 전편의 모든 이동 경로를 본다.

    python3 scripts/route_qa.py --data                        좌표만(브라우저 없이, 1초)
    python3 scripts/route_qa.py --only alexander-map.html      한 편을 실제로 그려서
    python3 scripts/route_qa.py                                지도 전편을 실제로 그려서
    python3 scripts/route_qa.py --selftest                     판정 코드 자가 점검(브라우저 없이)

좌표(episodes/<편>/episode.json)
  ① 이어지는 길: 같은 색 길의 끝점과 다음 길의 시작점이 같은 핀 둘레인데 한 점이 아니면 🔴, 핀 없이 바로 곁이면 🟡
그리기(지도가 실제로 그리는 선을 켠 그림과 끈 그림의 차이로 본다)
  ② 끊김: 길 위에서 선이 보이지 않는 곳이 10px 넘게 이어진다. 지형에 묻히거나 가려지거나 몸통이 잘린 것이 모두 여기서 걸린다
  ③ 촉: 화살촉이 가리키는 쪽이 그 자리에서 길이 나아가는 쪽과 25° 넘게 다르다
usan_qa.py 가 이 파일을 불러 --spec 과 전편 검사에 함께 쓴다."""
import argparse, asyncio, glob, json, math, os, sys
sys.dont_write_bytecode = True

PIN, SIDE, TOUCH = .04, .011, .0005         # 장면 폭에 대한 비율: 핀 둘레 · 바로 곁 · 맞닿음
GAP, TURN = 10, 25                          # px · 도


def dist(a, b):
    return math.hypot((a[0] - b[0]) * math.cos(math.radians((a[1] + b[1]) / 2)), a[1] - b[1])


def scene_gaps(s):
    """[(심각?, 앞 길, 뒤 길, 간격(도), 핀 이름)]"""
    A = [(j, a) for j, a in enumerate(s.get('arrows') or []) if isinstance(a, dict) and len(a.get('ll') or []) > 1]
    P = [p for p in s.get('pins') or [] if p.get('ll')]
    L = [q for _, a in A for q in a['ll']] + [p['ll'] for p in P]
    if not A:
        return []
    span = max(max(q[0] for q in L) - min(q[0] for q in L), max(q[1] for q in L) - min(q[1] for q in L)) or 1
    near = lambda q: min(P, key=lambda p: dist(p['ll'], q)) if P else None
    out = []
    for j, a in A:
        for k, b in A:
            x, y = a['ll'][-1], b['ll'][0]
            g = dist(x, y)
            if j == k or a.get('color') != b.get('color') or bool(a.get('sea')) != bool(b.get('sea')) or g <= span * TOUCH:
                continue
            p, q = near(x), near(y)
            if not a.get('sea') and p is not None and p is q and dist(p['ll'], x) < PIN * span and dist(p['ll'], y) < PIN * span and g < PIN * 1.5 * span:
                out.append((True, j + 1, k + 1, g, str(p.get('name') or p.get('label') or p.get('id'))))
            elif g < span * SIDE and not (a.get('sea') and k < j):
                out.append((False, j + 1, k + 1, g, ''))
    return out


def data_check(root):
    """{편: [(심각?, 글)]}"""
    out = {}
    for f in sorted(glob.glob(os.path.join(root, 'episodes', '*', 'episode.json'))):
        try:
            e = json.load(open(f, encoding='utf-8'))
        except ValueError:
            continue
        rows = []
        for i, s in enumerate(e.get('scenes') or []):
            rows += [(bad, '%d장면 길 %d → %d: %.2f° 벌어짐%s' % (i + 1, j, k, g, ' (핀 %s)' % n[:18] if n else '')) for bad, j, k, g, n in scene_gaps(s)]
        out[e.get('slug') or os.path.basename(os.path.dirname(f))] = rows
    return out


# 한 장면을 그려 본다. 길을 켠 그림과 끈 그림을 같은 카메라로 이어서 그려, 길 위의 점마다 차이가 있는지 본다
DRAW = """async () => { const G = window.EXPLORATION_GLOBE, GX = window.USAN_GFX, i = ROME.cur(); if (!G || !G.lanes || !G.dbg || !G.still || !G.sg || G.mode() !== '3d') return { skip: '3D 지도가 아님' };
  const A = (G.lanes()[i] || []), S = ROME.SCENES[i].arrows || [], out = { n: 0, gap: [], turn: [] }; if (!A.length) return out; const R = 180 / Math.PI, ll = p => [Math.atan2(p[0], p[2]) * R, Math.asin(Math.max(-1, Math.min(1, p[1]))) * R];
  const cv = [...document.querySelectorAll('canvas')].filter(c => c.getClientRects().length && c.width > 200 && (c.getContext('webgl2') || 0)).sort((a, b) => b.width * b.height - a.width * a.height)[0]; if (!cv) return { skip: '그림판 없음' };
  const V = { W: G.sg.view().W, H: Math.min(G.sg.view().H, cv.clientHeight || 1e9) }, W = cv.width, H = cv.height, kx = W / (cv.clientWidth || V.W), t = document.createElement('canvas'); t.width = W; t.height = H; const x = t.getContext('2d', { willReadFrequently: true });
  const off = { noUnits: 1, noShips: 1, noMon: 1, noAtm: 1 }, grab = o => { G.dbg(Object.assign({}, off, o)); G.still({ t: 7, stop: 1 }); x.drawImage(cv, 0, 0); return x.getImageData(0, 0, W, H).data; };
  const cam0 = G.v2 && G.v2.cam ? G.v2.cam() : null, seen = A.map(() => 0);
  /* 촉: 몸통과 같은 길 표에서 읽은 촉의 앞쪽과, 그 자리에서 길이 나아가는 쪽 */
  A.forEach((a, j) => { const P = a.line, rows = []; let s = 0; const L = [0]; for (let k = 1; k < P.length; k++) { s += Math.hypot(P[k][0] - P[k-1][0], P[k][1] - P[k-1][1], P[k][2] - P[k-1][2]); L.push(s); } P.forEach((p, k) => rows.push(p[0], p[1], p[2], L[k] / (s || 1))); if (!(s > 0)) return; const T = GX.path(rows, s), w = s * .015 / 8.6;
    [.4, .7, 1].forEach(f => { const h = GX.head(T, f, w, [[0, 1]], 8.6), d = T.getPointAt(Math.max(0, f - .015)), e = T.getPointAt(f), v = [e[0] - d[0], e[1] - d[1], e[2] - d[2]], l = Math.hypot(...v) || 1, c = (h[6] * v[0] + h[7] * v[1] + h[8] * v[2]) / l, deg = Math.acos(Math.max(-1, Math.min(1, c))) * R; if (deg > TURN) out.turn.push('길 ' + (j + 1) + '의 ' + Math.round(f * 100) + '% 자리: 촉이 ' + Math.round(deg) + '° 어긋남'); }); });
  const joint = []; A.forEach((a, j) => { [a.line[0], a.line[a.line.length - 1]].forEach(p => { const q = ll(p); if (!joint.some(z => Math.hypot(z[0] - q[0], z[1] - q[1]) < .02)) joint.push(q); }); });
  /* 전체가 들어오는 카메라 하나와, 길의 끝과 이음새마다 다가간 카메라 */
  const all = A.flatMap(a => a.line.filter((_, k) => k % 32 === 0).map(ll)), lo = all.map(p => p[0]), la = all.map(p => p[1]), mid = [(Math.min(...lo) + Math.max(...lo)) / 2, (Math.min(...la) + Math.max(...la)) / 2];
  const fit = (c, pts) => { let d = 1.06; for (let n = 0; n < 24; n++) { G.still({ cam: [c[0], c[1], d], stop: 1 }); if (pts.every(p => { const o = G.sg.proj(p[0], p[1], G.sg.arc); return o.f && o.x > 10 && o.x < V.W - 10 && o.y > 10 && o.y < V.H - 10; })) return d; d = 1 + (d - 1) * 1.3; if (d > 4.5) break; } return d; };
  const far = fit(mid, all), cams = [[mid[0], mid[1], far]].concat(joint.slice(0, MAXJ).map(q => [q[0], q[1], Math.max(1.06, 1 + (far - 1) * .45)]));
  for (const c of cams) { G.still({ cam: c, stop: 1 }); const on = grab({ noArcs: 0 }), no = grab({ noArcs: 1 });
    A.forEach((a, j) => { if (S[j] && S[j].x) return; const E = []; for (let k = 0; k < a.line.length; k++) { const q = ll(a.line[k]), o = G.sg.proj(q[0], q[1], G.sg.arc), D = Math.PI / 180, face = Math.sin(q[1] * D) * Math.sin(c[1] * D) + Math.cos(q[1] * D) * Math.cos(c[1] * D) * Math.cos((q[0] - c[0]) * D); E.push(o.f && face > 1 / c[2] + .1 * (1 - 1 / c[2]) ? [o.x, o.y] : null);   /* 지구 가장자리에서 옅어지는 곳은 뺀다 */ }
      let run = 0, rk = 0, from = null, prev = null, any = 0; const holes = [], dash = S[j] && (S[j].dash || a.road.some(z => z === 1)), tot = a.line.reduce((t, p, k) => k ? t + Math.hypot(p[0] - a.line[k-1][0], p[1] - a.line[k-1][1], p[2] - a.line[k-1][2]) : 0, 0), lim = GAP, M = a.line.length - 1,
        over = k => run > lim && (!dash || (k - rk) / M > Math.max(.022, .0085 / tot) * 1.6);   /* 점선은 빈칸 하나보다 길 때만 */
      E.forEach((p, k) => { const inb = p && p[0] > 6 && p[1] > 6 && p[0] < V.W - 6 && p[1] < V.H - 6; if (!inb) { if (over(k)) holes.push([from, run]); run = 0; prev = null; return; } const step = prev ? Math.hypot(p[0] - prev[0], p[1] - prev[1]) : 0; if (prev && step < 1.2) return; let hit = 0; const X = Math.round(p[0] * kx), Y = Math.round(p[1] * kx); for (let u = -3; u <= 3; u++) for (let v = -3; v <= 3; v++) { const z = ((Y + v) * W + X + u) * 4; if (z < 0 || z + 2 >= on.length) continue; hit = Math.max(hit, Math.abs(on[z] - no[z]) + Math.abs(on[z+1] - no[z+1]) + Math.abs(on[z+2] - no[z+2])); }
        prev = p; if (hit > 14) { any++; if (over(k)) holes.push([from, run]); run = 0; } else { if (!run) { from = p; rk = k; } run += step || 1; } }); if (over(M)) holes.push([from, run]);
      if (any) { seen[j]++; holes.forEach(h => out.gap.push('길 ' + (j + 1) + ': ' + Math.round(h[1]) + 'px 끊김 (화면 ' + Math.round(h[0][0]) + ', ' + Math.round(h[0][1]) + ', 거리 ' + c[2].toFixed(2) + ')')); } });
  }
  G.dbg({ noUnits: 0, noShips: 0, noMon: 0, noArcs: 0 }); out.n = A.length; out.hide = A.map((_, j) => j + 1).filter(j => !seen[j - 1] && !(S[j - 1] && S[j - 1].x)); return out; }""".replace('TURN', str(TURN)).replace('GAP', str(GAP)).replace('MAXJ', '8')


async def page_scan(pw, base, path, chrome='', log=None, only=0):
    bad, yel, n, other = [], [], 0, 0
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'], executable_path=chrome or None)
    try:
        c = await b.new_context(viewport=dict(width=900, height=700), locale='ko-KR')
        await c.add_init_script("try{localStorage.setItem('usannote_map_tut_v1','1');localStorage.setItem('usan_lang','ko');localStorage.setItem('usannote_mv2_mode_v1','explore')}catch(e){}")
        p = await c.new_page()
        p.set_default_timeout(120000)
        await p.goto(base.rstrip('/') + '/' + path, wait_until='load', timeout=180000)
        await p.wait_for_function("window.__qaStub || window.ROME && /(^| )mv-(sc-)?ready( |$)/.test(document.documentElement.className) && !document.documentElement.classList.contains('us-boot') && !document.getElementById('usLoader')", timeout=180000)
        if await p.evaluate('!!window.__qaStub'):
            return [], [], 0, 0
        await p.wait_for_timeout(1500)
        own = await p.evaluate("async () => { const l = document.querySelector('link[href*=\"episode.json\"]'); return l ? (await (await fetch(l.href)).json()).scenes.map(s => (s.arrows || []).length) : []; }")
        for i in range(await p.evaluate('ROME.N')):
            if only and i != only - 1 or not await p.evaluate('i => (ROME.SCENES[i].arrows || []).length', i):
                continue
            await p.evaluate("i => { const q = document.querySelector('#steps .step[data-era=\"' + i + '\"]') || document.querySelectorAll('#steps .step')[i]; if (ROME.cur() !== i) q.click(); }", i)
            await p.wait_for_timeout(1800)
            # 감상으로 열리는 화면(S40)은 길을 재생에 맞춰 그려 가고, 지난 길은 일부러 옅게 둔다. 그리는 도중에 재면 아직 안 그린 곳이 끊김으로,
            # 옅은 길은 '못 찾음'으로 잡힌다. 끝까지 재생한 뒤 모든 길이 제 진하기로 보이는 탐색으로 바꿔 잰다(다른 지도와 같은 조건). 기준(GAP·TURN)은 같다
            if await p.evaluate("() => { const g = window.USAN_DGATE; if (!g) return false; try { if (g.state().on && g.seek && window.MV2 && MV2.mode) { g.seek(100); g.pause(); return true; } g.pause(); } catch (e) {} return false; }"):
                await p.wait_for_timeout(600)
                at = await p.evaluate("() => [ROME.cur(), USAN_DGATE.state().pct]")
                await p.evaluate("() => MV2.mode('explore')")
                last, same = None, 0
                for _ in range(60):                                # 길이 다 자랄 때까지(느린 서버는 30초까지)
                    await p.wait_for_timeout(500)
                    rv = await p.evaluate("() => { const G = window.EXPLORATION_GLOBE, f = G && (G.probe || G.v2 && G.v2.probe); return f ? JSON.stringify(f().rv || []) : ''; }")
                    same = same + 1 if rv == last else 0
                    last = rv
                    if same >= 3:
                        break
                if same < 3 or at[0] != i or at[1] < 99.9 or await p.evaluate("() => MV2.current() !== 'explore' || ROME.cur()") != i:
                    yel.append('%d장면: 끝까지 재생한 자리를 만들지 못해 재지 못함(%d장면 %.0f%%)' % (i + 1, at[0] + 1, at[1]))
                    await p.evaluate("() => MV2.mode('watch')")
                    continue
                r = await p.evaluate(DRAW)
                await p.evaluate("() => MV2.mode('watch')")
            else:
                r = await p.evaluate(DRAW)
            if r.get('skip'):
                other += await p.evaluate('i => ROME.SCENES[i].arrows.length', i)
                continue
            if len(r.get('hide') or []) == r['n']:                # 1·2차 대전처럼 다른 그림판에 그리는 길
                other += r['n']
                continue
            n += r['n']
            bad += ['%d장면 %s' % (i + 1, x) for x in dict.fromkeys(r['gap'] + r['turn'])]
            yel += ['%d장면 길 %d: 화면에서 찾지 못함' % (i + 1, j) for j in r.get('hide') or [] if i >= len(own) or j <= own[i]]   # 연출이 재생 중에만 덧그리는 길은 뺀다
            if log:
                log('    %d장면 길 %d개 %s' % (i + 1, r['n'], '위반: ' + ' · '.join(r['gap'] + r['turn']) if r['gap'] + r['turn'] else '통과' + (' · 못 찾음 %s' % r['hide'] if r.get('hide') else '')))
    finally:
        await b.close()
    return bad, yel, n, other


def selftest():
    pin = [dict(id='a', ll=[10, 10], name='가'), dict(id='b', ll=[14, 10])]
    A = lambda *L: dict(pins=pin, arrows=[dict(ll=x, color='gold', sea=False) for x in L])
    ok = A([[6, 10], [10, 10]], [[10, 10], [14, 10]])
    cases = [('맞닿음', ok, []), ('핀에서 끊김', A([[6, 10], [9.9, 10]], [[10.1, 10], [14, 10]]), [True]), ('핀 없이 끊김', A([[6, 12], [8, 12]], [[8.06, 12], [14, 12]]), [False]), ('따로 가는 길', A([[6, 10], [10, 10]], [[12, 12], [14, 10]]), [])]
    fail = [n for n, s, w in cases if [x[0] for x in scene_gaps(s)] != w]
    print('M05 자가 점검 %s' % ('실패: ' + ', '.join(fail) if fail else '통과 (%d종)' % len(cases)))
    return not fail


async def main():
    a = argparse.ArgumentParser()
    a.add_argument('--only', default='')
    a.add_argument('--root', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    a.add_argument('--data', action='store_true')
    a.add_argument('--scene', type=int, default=0)
    a.add_argument('--chrome', default=os.environ.get('USAN_QA_CHROME', ''))
    a.add_argument('--selftest', action='store_true')
    a = a.parse_args()
    if a.selftest:
        return 0 if selftest() else 1
    red, D = 0, data_check(os.path.abspath(a.root))
    only = a.only.replace('.html', '')
    for k, rows in D.items():
        if only and only not in k:
            continue
        red += sum(x[0] for x in rows)
        print('%s %s 좌표: 끊김 %d건, 확인 %d건' % ('🔴' if any(x[0] for x in rows) else '🟡' if rows else '🟢', k, sum(x[0] for x in rows), sum(not x[0] for x in rows)))
        for x in rows:
            print('    %s %s' % ('🔴' if x[0] else '🟡', x[1]))
    if a.data:
        return 1 if red else 0
    import usan_qa as Q
    from playwright.async_api import async_playwright
    srv, base = Q.serve(os.path.abspath(a.root))
    async with async_playwright() as pw:
        for x in sorted(os.path.basename(f) for f in glob.glob(os.path.join(a.root, '*-map.html'))):
            if only and only not in x:
                continue
            bad, yel, n, other = await page_scan(pw, base, x, a.chrome, lambda s: print(s, flush=True), a.scene)
            red += len(bad)
            print('%s %s 그리기: 길 %d개, 위반 %d건%s' % ('🔴' if bad else '🟡' if yel else '🟢', x, n, len(bad), (', 확인 못 함: ' + ' · '.join(yel) if yel else '') + (', 좌표로만 본 길 %d개(다른 그림판)' % other if other else '')), flush=True)
    return 1 if red else 0


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
