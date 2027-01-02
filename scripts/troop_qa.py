#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M07 병사 대열 검사. 지도 위의 병사가 서로 끼거나 떨지 않는지 본다.

    python3 scripts/troop_qa.py --data                          코드만(브라우저 없이, 1초)
    python3 scripts/troop_qa.py --only roman-empire-map.html     한 편의 모든 전투 · 행군을 실제로 움직여서
    python3 scripts/troop_qa.py                                  지도 전편
    python3 scripts/troop_qa.py --selftest                       판정 코드 자가 점검(브라우저 없이)

코드
  ① 병사를 그리는 지도는 공용 모듈 assets/usan-world/troops.js 를 core-v3.js 보다 먼저 부른다
  ② 병사마다 다른 박자로 빠르게 흔드는 식 Math.sin(t*5+i*1.7) 이 없다(초당 0.4번 넘는 것)
움직임(지도가 스스로 적는 병사의 화면 자리 __TROOPS 로 잰다. 카메라를 세우고 1초에 30장씩 3초를 잰다)
  ③ 끼임: 몸통이 겹친 병사 0명(적과도, 제 편과도)
  ④ 떨림: 제 부대와 다르게 앞뒤로 흔들리는 병사 0명(둘레 21장의 평균 움직임을 뺀 나머지 0.15px(빠른 행렬은 제 빠르기의 5%) 이상이 1초에 0.6번 넘게 오감)
  ⑤ 튐: 한 장의 움직임이 둘레 9장의 평균에서 4px 넘게 벗어나지 않음(순간 이동)
usan_qa.py 가 이 파일을 불러 --spec 과 전편 검사에 함께 쓴다."""
import argparse, asyncio, collections, glob, json, math, os, re, sys
sys.dont_write_bytecode = True

JUMP, SHAKE, SWAY = 4, .15, 2.5            # px · px · 라디안/초(초당 0.4번)
FIELD_PAGE = 'exploration-map.html'      # 야전 모듈을 이 쪽에서 세워 잰다
NEAR = .42                                 # 땅 위의 자리를 아는 지도: 두 병사 사이(병사 키의 비율)
WIDE, DEEP = .40, .26                      # 몸통의 좌우 · 앞뒤(병사 키의 비율). 화면에서는 세로가 .62 로 눌린다
MODULE, CORE = 'assets/usan-world/troops.js', 'assets/core-v3.js'
DRAWN = ['assets/core-v3.js', 'assets/korea-fx/korea-units.js', 'assets/alexander-fx/alexander-fx.js', 'assets/mongol-fx/mongol-fx.js', 'assets/fx-modules/fx-field-battle.js']


def shaky(js):
    """병사마다 다른 박자로 흔드는 식: sin(시각 × 빠르기 + 번호 × 어긋남)"""
    out = []
    for m in re.finditer(r'Math\.sin\(\s*(?:E\.)?[tT]\s*\*\s*(\d*\.?\d+)\s*\+\s*(?:[a-z]\.)?[imuj]\s*\*\s*\d*\.?\d+\s*\)', js):
        if float(m.group(1)) > SWAY and not re.search(r'\.\d+\s*[+*]\s*\.?\d*\s*\*?\s*$', js[max(0, m.start() - 14):m.start()]):      # .7+.3*sin( … ) 은 불꽃의 밝기다
            out.append((js.count('\n', 0, m.start()) + 1, m.group(0)))
    return out


def data_check(root):
    """{파일: [글]}. 빈 목록이면 통과"""
    out = {}
    for f in sorted(glob.glob(os.path.join(root, '*-map.html'))):
        s = open(f, encoding='utf-8', errors='replace').read()
        if CORE not in s:
            continue
        a, b = s.find(MODULE), s.find(CORE + '?')
        out[os.path.basename(f)] = [] if 0 <= a < b else ['공용 병사 모듈(%s)을 core-v3.js 보다 먼저 부르지 않음' % MODULE]
    for rel in DRAWN:
        f = os.path.join(root, rel)
        if os.path.exists(f):
            out[rel] = ['%d줄 %s: 병사마다 다른 박자로 흔듦(USAN_TROOPS.push 를 쓴다)' % x for x in shaky(open(f, encoding='utf-8', errors='replace').read())]
    return out


def judge(F):
    """F: 장마다 [[부대, 번호, x, y, 키, 짙기, 방향, 말, 쓰러짐, 색, (땅 위의 자리 셋)]]. {jump, shake, foe, ally, men}"""
    tr = collections.defaultdict(list)
    for k, fr in enumerate(F):
        for q in fr:
            tr[(q[0], q[1])].append((k, q))
    sg = lambda v: (v > 0) - (v < 0)
    jump, shake = 0, 0
    step = {key: {j: (b[2] - a[2], b[3] - a[3]) for (i, a), (j, b) in zip(L, L[1:]) if j - i == 1 and min(a[5], b[5]) > .1} for key, L in tr.items()}
    unit = collections.defaultdict(list)                        # 부대 전체의 움직임: 함께 나아가고 물러서는 것은 떨림이 아니다
    for key, d in step.items():
        for j, v in d.items():
            unit[(key[0], j)].append(v)
    mean = {k: (sum(v[0] for v in L) / len(L), sum(v[1] for v in L) / len(L)) for k, L in unit.items()}

    def turns(v, half=10, least=SHAKE):
        s = n = 0
        for i in range(half, len(v) - half):
            e = v[i] - sum(v[i - half:i + half + 1]) / (2 * half + 1)
            if abs(e) > least:
                n += bool(s and sg(e) != s)
                s = sg(e)
        return n / max(.5, (len(v) - 2 * half) / 30) if n > 2 else 0      # 두 번까지는 다가섰다 멈추는 한 번의 움직임이다
    for (u, _), d in step.items():
        runs, ks = [], []                                       # 이어서 보인 동안만 견준다: 옅어져 안 보인 사이의 이동은 튐이 아니다
        for k in sorted(d):
            if ks and k != ks[-1] + 1:
                runs.append(ks)
                ks = []
            ks.append(k)
        ks = max(runs + [ks], key=len)
        if len(ks) < 36:
            continue
        for i, k in enumerate(ks):
            near = [d[x] for x in ks[max(0, i - 4):i + 5]]
            jump = max(jump, math.hypot(d[k][0] - sum(x[0] for x in near) / len(near), d[k][1] - sum(x[1] for x in near) / len(near)))
        fast = max(SHAKE, .05 * sum(math.hypot(*d[k]) for k in ks) / len(ks))      # 빠르게 지나가는 행렬은 제 빠르기의 5% 부터 눈에 띈다
        shake += max(min(turns([d[k][ax] - mean[(u, k)][ax] for k in ks], 10, fast), turns([d[k][ax] for k in ks], 10, fast)) for ax in (0, 1)) >= 1.2 or max(turns([d[k][ax] for k in ks], 4, fast) for ax in (0, 1)) >= 3
    foe, ally = set(), set()
    live = [q for q in (F[len(F) // 2] if F else []) if q[5] > .5 and not q[8]]
    for i, q in enumerate(live):
        for t in live[i + 1:]:
            s = (q[4] + t[4]) / 2
            if (math.dist(q[10:13], t[10:13]) < NEAR if len(q) > 12 and len(t) > 12 and abs(q[4] - t[4]) < .2 * s else abs(q[2] - t[2]) / s < WIDE and abs(q[3] - t[3]) / s / .62 < DEEP):
                (foe if q[9] != t[9] else ally).update([(q[0], q[1]), (t[0], t[1])])
    return dict(jump=round(jump, 1), shake=shake, foe=len(foe), ally=len(ally), men=max([len(f) for f in F] or [0]))


def faults(r):
    return [x for x in (r['foe'] and '적과 몸이 겹친 병사 %d명' % r['foe'], r['ally'] and '제 편과 몸이 겹친 병사 %d명' % r['ally'], r['shake'] and '떠는 병사 %d명' % r['shake'], r['jump'] > JUMP and '한 장에 %.1fpx 튐' % r['jump']) if x]


# 지도가 쓰는 세 가지 방식에서 병사의 자리를 꺼낸다: show(로마) · field(한국사 · 대항해시대) · stage(알렉산드로스)
HOOK = """() => { if (window.__tq) return; const cv = document.createElement('canvas'); cv.width = cv.height = 4; const cx = cv.getContext('2d'), last = {}, Q = window.__tq = { err: '' };
  Q.kind = () => Q.mode ? Q.mode : window.EXPLORATION_GLOBE && EXPLORATION_GLOBE.troops && window.ROME_SHOW ? 'show' : window.USAN_STAGE && USN.episode.reveal.type === 'stage' ? 'stage' : window.UsanFX ? 'field' : '';
  Q.hook = () => { const F = window.UsanFX, T = F && F.modules.field && F.modules.field.types; if (T) ['army', 'charge'].forEach(t => { if (T[t].__w) return; const f = T[t].draw2d; T[t].draw2d = function (c, o, E) { last[o.i] = [f, o, E, performance.now()]; return f.call(this, c, o, E); }; T[t].__w = 1; });
    const s = window.USAN_STAGE, f = s && s.draw; if (f && !f.__w) { s.draw = function (c, E) { Q.E = E; return f.call(s, c, E); }; s.draw.__w = 1; s.draw.alx = f.alx; Q.sd = f; } };
  Q.sweep = (p, dur, n) => { const k = Q.kind(), R = [], r3 = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v; for (let i = 0; i < n; i++) { const q = p + i / 30 * 100 / dur, t = 20 + i / 30; let L = window.__TROOPS = [];
      try { if (k === 'show') L = EXPLORATION_GLOBE.troops(q, t);
        else if (k === 'field') { const now = Object.values(last).sort((a, b) => b[3] - a[3])[0]; Object.values(last).forEach(z => { if (now[3] - z[3] > 250 || now[2].st !== z[2].st) return; const E = Object.create(z[2]), o = z[1], a = o.a, n0 = L.length; E.pct = q; E.T = t; if (UsanFX.step) { UsanFX.step(o, q, E.dur || dur); if (!o.on) return; } cx.globalAlpha = 1; z[0].call(null, cx, o, E); o.a = a;
            if (L.length === n0 && !window.HIST_UNITS && q > o.startPct) { const F = UsanFX, f = F.fieldFrame(o, q); for (let u = 0; u < o.count; u += 1) { const m = F.fieldMan(o, u, q, f.m, f.mv, t, {}), P = E.at(m.x, m.z); L.push([o.i, u, P[0], P[1], .8 * o.size * E.s, o.a == null ? 1 : o.a, m.yaw, o.unit === 'cavalry' ? 1 : 0, m.fall > .05 ? 1 : 0, o.color]); } } }); }
        else if (k === 'stage' && Q.E && Q.sd) { const G = USAN_DGATE, st = G.state, s0 = st(), E = Object.create(Q.E); E.t = t; E.qaPct = q; G.state = () => Object.assign({}, s0, { pct: q }); try { cx.globalAlpha = 1; Q.sd.call(USAN_STAGE, cx, E); } finally { G.state = st; } }
      } catch (e) { Q.err = String(e && e.stack || e).slice(0, 300); } R.push(L.map(z => z.map(r3))); } window.__TROOPS = null; return R; }; }"""
# 장면마다 볼 때: 행군 가운데와 끝, 맞붙기 직전과 직후, 무너져 달아나는 동안
WHEN = """i => { const R = USN.episode.reveal || {}, s = (R.scenes || [])[i] || {}, n = (a, b) => a == null ? b : a; return (s.fx || []).filter(o => Array.isArray(o) && ['march', 'path', 'siege', 'battle', 'horde', 'clash', 'ring'].includes(o[0])).map(u => [u[1], u[2], /battle|clash/.test(u[0]) ? u[1] + (u[2] - u[1]) * .44 : null, /battle|clash/.test(u[0]) ? u[1] + (u[2] - u[1]) * .6 : null]).concat((s.fx || []).filter(o => o && (o.type === 'army' || o.type === 'charge')).map(o => [n(o.s, n(o.startPct, 0)), n(o.e, n(o.endPct, 100)), o.clashPct, o.breakPct]).concat((s.units || []).filter(u => u[0] === 'march' || u[0] === 'battle' || u[0] === 'siege').map(u => [u[1], u[2], u[0] === 'battle' ? u[1] + (u[2] - u[1]) * .42 : null, u[0] === 'battle' ? u[1] + (u[2] - u[1]) * .6 : null]))); }"""


# 야전 모듈(fx-field-battle.js)은 장면 자료에 적히지 않고 불려 나오므로, 정해 둔 전투 하나를 세워서 잰다: 보병끼리 맞붙고, 기병이 무너져 달아난다
FIELD = """async () => { const A = f => new Promise((ok, no) => { if (window.UsanFX) return ok(); const t = document.createElement('script'); t.src = f; t.onload = ok; t.onerror = no; document.head.appendChild(t); });
  const u = ((performance.getEntriesByType('resource').find(e => /fx-core\\.js/.test(e.name)) || {}).name) || 'assets/fx-modules/fx-core.js'; if (!window.UsanFX) await A(u); const h = document.createElement('div'); h.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:600px;z-index:99999'; document.body.appendChild(h);
  const a = (o) => Object.assign({ module: 'field', type: 'army', startPct: 0, endPct: 30, clashPct: 32, size: 1 }, o);
  window.__qf = await UsanFX.auto(h, { duration: 40, stage: { bounds: [0, 0, 8, 10], land: 'all', ranges: false }, phases: [{ endPct: 100 }], steps: [], effects: [a({ id: 'a', coords: [[2, 2], [3.6, 4.6]], count: 90, color: '#4aa3ff', unit: 'spear', losses: .1 }), a({ id: 'b', coords: [[6, 8], [4, 5.2]], count: 110, color: '#ff8f6b', unit: 'sword', losses: .4, breakPct: 60, fleeTo: [6.5, 9] }), a({ type: 'charge', id: 'c', coords: [[1, 9], [2, 7]], count: 30, color: '#ffd76a', unit: 'cavalry', clashPct: 50, startPct: 30, endPct: 50 })] }, { bar: false, caption: false, autoplay: false, quality: 'std', base: 'assets/fx-modules/' });
  __tq.hook(); __tq.mode = 'field'; }"""


def moments(L, quick=False):
    ps = set()
    for s, e, cl, br in L:
        if cl is not None and cl < 100:
            ps.add(round(cl + 3, 1))
        if not quick:
            ps |= {round(s + (e - s) * .45, 1), round(s + (e - s) * .9, 1)}
            if cl is not None and cl < 100:
                ps.add(round(cl - 2, 1))
            if br is not None:
                ps |= {round(br + 3, 1), round(br + 8, 1)}
        elif cl is None:
            ps.add(round(s + (e - s) * .6, 1))
    out = []
    for p in sorted(x for x in ps if x < 92):         # 그 뒤에는 다음 장면으로 넘어갈 수 있다
        if not out or p - out[-1] > (4 if quick else .6):
            out.append(p)
    return out


async def page_scan(pw, base, path, chrome='', log=None, only=0, quick=False, size=(390, 844)):
    """(위반 글, 확인하지 못한 글, 잰 횟수, 잰 병사 수)"""
    bad, yel, n, men = [], [], 0, 0
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'], executable_path=chrome or None)
    try:
        c = await b.new_context(viewport=dict(width=size[0], height=size[1]), locale='ko-KR', has_touch=size[0] < 900, is_mobile=size[0] < 900)
        await c.add_init_script("try{localStorage.setItem('usannote_map_tut_v1','1');localStorage.setItem('usan_lang','ko');localStorage.setItem('usannote_mv2_mode_v1','watch')}catch(e){}")
        p = await c.new_page()
        p.set_default_timeout(120000)
        k = 0
        while True:
            k += 1
            if only and k != only:
                if k > only:
                    break
                continue
            await p.goto(base.rstrip('/') + '/' + path + '?scene=%d' % min(k, 30), wait_until='load', timeout=180000)
            if await p.evaluate('!!window.__qaStub'):
                return [], [], 0, 0
            await p.wait_for_function("!!(window.USN && USN.episode && USN.loaded)", timeout=180000)
            if k > await p.evaluate('USN.episode.scenes.length'):
                break
            T = moments(await p.evaluate(WHEN, k - 1), quick)
            if not T:
                continue
            await p.wait_for_function("!!(window.USAN_DGATE && USAN_DGATE.seek)", timeout=120000)
            await p.wait_for_timeout(2500)
            await p.evaluate(HOOK)
            dur = await p.evaluate('(USN.episode.reveal || {}).DUR || 40')
            for q in T:
                await p.evaluate('q => USAN_DGATE.seek(q)', q)
                await p.wait_for_timeout(700)
                await p.evaluate('__tq.hook()')
                await p.wait_for_timeout(900)
                F = await p.evaluate('a => __tq.sweep(a[0], a[1], 90)', [q, dur])
                r = judge(F)
                n, men = n + 1, men + r['men']
                x = faults(r)
                bad += ['%d장면 %s%%: %s' % (k, q, ' · '.join(x))] if x else []
                if log:
                    log('    %d장면 %5.1f%% 병사 %3d명 · 튐 %.1fpx %s' % (k, q, r['men'], r['jump'], '위반: ' + ' · '.join(x) if x else '통과'))
            err = await p.evaluate('__tq.err')
            if err:
                yel.append('%d장면: %s' % (k, err))
        if os.path.basename(path) == FIELD_PAGE and not only:
            await p.evaluate(HOOK)
            await p.evaluate(FIELD)
            for q in (34, 62) if quick else (12, 27, 34, 45, 52, 62, 68, 80):
                await p.evaluate('q => __qf.seek(q)', q)
                await p.wait_for_timeout(500)
                r = judge(await p.evaluate('q => __tq.sweep(q, 40, 90)', q))
                x = faults(r) + ([] if r['men'] else ['병사를 그리지 않음'])
                n, men, bad = n + 1, men + r['men'], bad + (['야전 모듈 %s%%: %s' % (q, ' · '.join(x))] if x else [])
                if log:
                    log('    야전 모듈 %4d%% 병사 %3d명 · 튐 %.1fpx %s' % (q, r['men'], r['jump'], '위반: ' + ' · '.join(x) if x else '통과'))
            err = await p.evaluate('__tq.err')
            yel += ['야전 모듈: ' + err] if err else []
    finally:
        await b.close()
    return bad, yel, n, men


def selftest():
    man = lambda a, i, x, y, col='red', al=1: [a, i, x, y, 20, al, 0, 0, 0, col]
    grid = lambda f: [[man(0, i, 100 + i * 12 + f(i, k), 100) for i in range(5)] + [man(1, i, 100 + i * 12 + f(i, k), 110, 'blue') for i in range(5)] for k in range(90)]
    ok = lambda i, k: k * .8 + 1.5 * math.sin(2 * math.pi * .17 * k / 30)
    far = [[q if q[0] == 0 else man(1, q[1], q[2], q[3] - 9, 'blue') for q in fr] for fr in grid(ok)]
    cases = [('정상', grid(ok), []), ('제각각 흔들기', grid(lambda i, k: 2 * math.sin(k / 30 * 9 + i * 1.9)), ['떠는']), ('걸어가며 흔들기', grid(lambda i, k: k + 3.4 * math.sin(k / 30 * 5 + i * 1.9)), ['떠는']), ('길을 돌아가기', [[man(0, i, 100 + i * 30 + 60 * math.sin(k / 40), 100 + 60 * math.cos(k / 40)) for i in range(5)] for k in range(90)], []), ('적과 겹침', far, ['적과']), ('제 편 겹침', [[man(0, i, 100 + i * 5, 100) for i in range(5)] for _ in range(90)], ['제 편']), ('순간 이동', grid(lambda i, k: 40 if k > 20 else 0), ['튐'])]
    fail = [n for n, F, w in cases if len(faults(judge(F))) < len(w) or any(not any(y in x for x in faults(judge(F))) for y in w) or (not w and faults(judge(F)))]
    fail += [n for n, js, w in (('흔드는 식', 'x+=Math.sin(t*5+u*1.9)*gp; y+=Math.sin(E.T * 5 + i * 1.7)*H;', 2), ('느린 너울', 'Math.sin(t*1.7+s*2)+Math.sin(T * 4 - j)', 0)) if len(shaky(js)) != w]
    print('M07 자가 점검 %s' % ('실패: ' + ', '.join(fail) if fail else '통과 (%d종)' % (len(cases) + 2)))
    return not fail


async def main():
    a = argparse.ArgumentParser()
    a.add_argument('--only', default='')
    a.add_argument('--root', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    a.add_argument('--data', action='store_true')
    a.add_argument('--scene', type=int, default=0)
    a.add_argument('--quick', action='store_true', help='장면마다 맞붙은 때만(--spec 이 쓰는 방식)')
    a.add_argument('--size', default='390x844')
    a.add_argument('--chrome', default=os.environ.get('USAN_QA_CHROME', ''))
    a.add_argument('--selftest', action='store_true')
    a = a.parse_args()
    if a.selftest:
        return 0 if selftest() else 1
    red, only = 0, a.only.replace('.html', '')
    for k, rows in data_check(os.path.abspath(a.root)).items():
        if only and only not in k and not k.startswith('assets/'):
            continue
        red += len(rows)
        print('%s %s 코드%s' % ('🔴' if rows else '🟢', k, ': ' + ' · '.join(rows) if rows else ''))
    if a.data:
        return 1 if red else 0
    import usan_qa as Q
    from playwright.async_api import async_playwright
    srv, base = Q.serve(os.path.abspath(a.root))
    async with async_playwright() as pw:
        for x in sorted(os.path.basename(f) for f in glob.glob(os.path.join(a.root, '*-map.html'))):
            if only and only not in x:
                continue
            bad, yel, n, men = await page_scan(pw, base, x, a.chrome, lambda s: print(s, flush=True), a.scene, a.quick, tuple(int(v) for v in a.size.split('x')))
            red += len(bad)
            print('%s %s 병사: %d번 재어 병사 %d명, 위반 %d건%s' % ('🔴' if bad else '🟡' if yel else '🟢', x, n, men, len(bad), ', 확인 못 함: ' + ' · '.join(yel) if yel else ''), flush=True)
    return 1 if red else 0


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
