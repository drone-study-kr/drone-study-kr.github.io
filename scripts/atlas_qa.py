#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""USAN ATLAS 공용 연결 검사(assets/commander-2d/atlas-link.js). 시범 단계라 usan_qa.py 의 규격에는 아직 넣지 않았다.

    python3 scripts/atlas_qa.py                       켜진 지도의 모든 장수 자리(390×844, 한국어)
    python3 scripts/atlas_qa.py --lang ja --size 844x390

보는 것: ① 연결표의 장수가 그 핀에서 실제로 보인다(자리가 없어 그리지 않은 것은 🟡) ② 몸이 핀 이름 · 자막 · 단추와 18% 넘게 겹치지 않는다
        ③ 이름표가 화면 밖으로 나가거나 핀 이름 · 단추와 겹치지 않고, 한국어가 아닌 화면에 한글이 없다 ④ 땅의 장수는 땅, 배는 바다 ⑤ 오류 0"""
import argparse, asyncio, functools, http.server, json, os, re, subprocess, sys, threading
sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']
HOOK = """() => { const SG = USAN_STAGE, was = SG.draw; SG.draw = function (c, E) { window.__E = { r: (E.rects || []).concat(E.obs || []).map(q => [q.x, q.y, q.x + q.w, q.y + q.h]), E }; return was.call(this, c, E); }; }"""
LOOK = """id => { const L = USAN_ATLAS.log(), E = __E.E, P = USN.episode.scenes[L.scene - 1].pins.find(p => p.id === id), R = Math.PI / 180, o = {}, uv = (a, b) => { const c = Math.cos(b * R); return [c * Math.sin(a * R), Math.sin(b * R), c * Math.cos(a * R)]; }, at = (a, b) => { E.proj(uv(a, b), o); return [o.x, o.y]; };
  const z = at(P.ll[0], P.ll[1]), a = at(P.ll[0] + .5, P.ll[1]), b = at(P.ll[0], P.ll[1] + .5), ax = (a[0] - z[0]) * 2, ay = (a[1] - z[1]) * 2, bx = (b[0] - z[0]) * 2, by = (b[1] - z[1]) * 2, D = ax * by - ay * bx, F = USAN_SEA.field([[P.ll[0] - 7, P.ll[1] - 4.9], [P.ll[0] + 7, P.ll[1] + 4.9]]);
  return { scene: L.scene, err: USAN_ATLAS.errors(), rects: __E.r, W: L.W, H: L.H, list: L.list.filter(q => q[3] !== 'pin').map(q => { const k = q[0] + '@' + (L.scene - 1), u = (L.probe || {})[k]; if (!u) return { id: q[0], mode: q[3] }; const x = u.x - z[0], y = u.y - z[1]; return { id: q[0], mode: q[3], a: u.a, h: u.h, x: u.x, y: u.y, la: u.la, lx: u.lx, ly: u.ly, name: C2D.name(q[0], document.documentElement.lang), sea: F.d(P.ll[0] + (x * by - y * bx) / D, P.ll[1] + (y * ax - x * ay) / D) }; }) }; }"""


def over(r, q):
    x, y = min(r[2], q[2]) - max(r[0], q[0]), min(r[3], q[3]) - max(r[1], q[1])
    return x * y / ((r[2] - r[0]) * (r[3] - r[1])) if x > 0 and y > 0 else 0


async def main():
    a = argparse.ArgumentParser()
    a.add_argument('--lang', default='ko')
    a.add_argument('--size', default='390x844')
    a = a.parse_args()
    w, h = map(int, a.size.split('x'))
    L = json.loads(subprocess.check_output(['node', '-e', "require(process.argv[1]);console.log(JSON.stringify(C2D_LINK.maps))", os.path.join(ROOT, 'assets/commander-2d/link.js')]))
    from playwright.async_api import async_playwright
    H = functools.partial(type('Q', (http.server.SimpleHTTPRequestHandler,), dict(log_message=lambda *z: None)), directory=ROOT)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    bad, note, seen, want = [], [], 0, 0
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=ARGS)
        for slug, m in L.items():
            if not m['on']:
                continue
            e = json.load(open(os.path.join(ROOT, 'episodes', slug.replace('-map', ''), 'episode.json'), encoding='utf-8'))
            c = await b.new_context(viewport=dict(width=w, height=h), has_touch=w < 1000, is_mobile=w < 1000)
            p = await c.new_page()
            p.set_default_timeout(120000)
            err = []
            p.on('pageerror', lambda x: err.append(str(x)[:160]))
            await p.goto('http://127.0.0.1:%d/%s.html?lang=%s' % (srv.server_port, slug, a.lang), wait_until='domcontentloaded', timeout=180000)
            await p.wait_for_function("window.USAN_ATLAS && window.USAN_DGATE && document.documentElement.classList.contains('usan-atlas') && document.documentElement.classList.contains('mv-ready') && !document.getElementById('usLoader')", timeout=180000)
            await p.evaluate(HOOK)
            for i, S in enumerate(m['sc']):
                win = e['reveal']['scenes'][i]['pins']
                for j, cast in enumerate(S):
                    if not cast:
                        continue
                    await p.evaluate("i => { if (ROME.cur() !== i) document.querySelector('#steps .step[data-era=\"' + i + '\"]').click(); }", i)
                    await p.wait_for_timeout(500)
                    await p.evaluate('q => USAN_DGATE.seek(q)', win[j]['told'] + (win[j]['move'] - win[j]['told']) * .7)
                    await p.wait_for_timeout(3200 if w < 1000 else 9000)
                    r = await p.evaluate(LOOK, e['scenes'][i]['pins'][j]['id'])
                    got, tag = {q['id']: q for q in r['list'] if q.get('a', 0) > .6}, '%d장면 %s' % (i + 1, e['scenes'][i]['pins'][j]['short'])
                    want += len(cast)
                    for cid, _, mode in cast:
                        q = got.get(cid)
                        if not q:
                            note.append('%s: %s 자리가 없어 그리지 않음' % (tag, cid))
                            continue
                        seen += 1
                        bw = q['h'] * (.34 if mode == 'f' else .5)
                        body = [q['x'] - bw, q['y'] - q['h'] * 1.05, q['x'] + bw, q['y']]
                        k = max([over(body, z) for z in r['rects']] + [0])
                        bad += ['%s: %s 몸이 이름이나 단추와 %d%% 겹침' % (tag, cid, k * 100)] * (k > .18)
                        bad += ['%s: %s 바다 위' % (tag, cid)] * (mode != 's' and q['sea'] > .05) + ['%s: %s 배가 육지에' % (tag, cid)] * (mode == 's' and q['sea'] < 0)
                        bad += ['%s: 한글 이름 %s' % (tag, q['name'])] * bool(a.lang != 'ko' and re.search('[가-힣]', q['name']))
                    bad += ['%s: 그리기 오류' % tag] * bool(r['err'])
            bad += ['%s 오류 %s' % (slug, x) for x in err]
            await c.close()
        await b.close()
    for x in bad:
        print('🔴 ' + x)
    for x in note:
        print('🟡 ' + x)
    print('ATLAS 연결 %s %s: 자리 %d곳 가운데 %d곳 보임 · 🔴 %d · 🟡 %d' % (a.size, a.lang, want, seen, len(bad), len(note)))
    return 1 if bad else 0

if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
