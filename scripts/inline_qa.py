#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""범례 없는 지도(assets/shell/usn-inline.js) 검사. 시범 단계라 usan_qa.py 의 규격에는 아직 넣지 않았다.

    python3 scripts/inline_qa.py --data                 자료만(브라우저 없이): 길의 수와 종류, 핀 id, 추정 표기
    python3 scripts/inline_qa.py                        세 편을 실제로 그려서
    python3 scripts/inline_qa.py --only ww1-map.html    한 편만
    python3 scripts/inline_qa.py --fast                 한국어 390×844 만

보는 것
  ① 늘 떠 있는 범례 상자(#legend)가 보이지 않고, [범례]를 누르면 창이 열리고 뒤로 가기로 그 창만 닫힌다
  ② 점선은 추정뿐이고, 추정인 길의 이름표에는 [추정]이 있다
  ③ 보이는 전투 핀 곁에 검이 있다. 해는 핀 이름표나 검 옆에 적힌다
  ④ 이름표가 핀 이름 · 지명 · 자막 · 단추와, 그리고 서로 겹치지 않고 화면 밖으로 나가지 않는다
  ⑤ 한국어가 아닌 화면의 이름표에 한글이 없다   ⑥ 오류 0"""
import argparse, asyncio, functools, http.server, json, os, re, sys, threading
sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = {'roman-empire-map.html': 'roman-empire', 'exploration-map.html': 'exploration', 'ww1-map.html': 'ww1'}
KINDS, SHIPS, LANGS = {'army', 'fleet', 'trade', 'line'}, {'galley', 'sail', 'steel'}, ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
EST = {'ko': '[추정]', 'en': '[est.]'}


def data_check(slug):
    e = json.load(open(os.path.join(ROOT, 'episodes', slug, 'episode.json'), encoding='utf-8'))
    c, bad = e.get('inline') or {}, []
    S, R = c.get('scenes') or [], e['reveal']['scenes']
    if c.get('ship') not in SHIPS:
        bad.append('ship 값이 없음')
    if len(S) != len(e['scenes']):
        bad.append('장면 수 %d ≠ %d' % (len(S), len(e['scenes'])))
    for i, (q, s) in enumerate(zip(S, e['scenes'])):
        x = R[i].get('extra') or [] if isinstance(R, list) else []
        n, pins = len(s['arrows']) + len(x), [p['id'] for p in s['pins']]
        bad += ['%d장면: 길 %d개에 종류 %d개' % (i + 1, n, len(q['k']))] * (len(q['k']) != n)
        bad += ['%d장면: 모르는 종류 %s' % (i + 1, k) for k in q['k'] if k not in KINDS]
        bad += ['%d장면: 없는 길 %s' % (i + 1, j) for j in q.get('est', []) if not 0 <= j < n]
        bad += ['%d장면: 없는 핀 %s' % (i + 1, b) for b in q.get('battle', []) if b not in pins]
    return bad


LOOK = """() => { const L = USN_INLINE.log(), g = document.querySelector('#legend'), pins = [...document.querySelectorAll('#globeOverlay .gpin[data-id]')].filter(e => e.style.display !== 'none' && e.getClientRects().length).map(e => e.dataset.id);
  return { L, pins, legend: !!g && g.getClientRects().length > 0 && getComputedStyle(g).visibility !== 'hidden', bad: USN_INLINE.errors(), gl: EXPLORATION_GLOBE.mode(), lbl: [...document.querySelectorAll('#globeOverlay .galbl')].filter(e => e.getClientRects().length).length }; }"""


def judge(r, cf, lang):
    L, out = r['L'], []
    if r['gl'] != '3d':
        return ['3D 지도가 아님']
    out += ['범례 상자가 보임'] * r['legend'] + ['그리기 오류 %d' % r['bad']] * bool(r['bad']) + ['엔진의 길 이름이 겹쳐 보임'] * bool(r['lbl'])
    M = [m for m in L['marks'] if m['al'] > .5]
    out += ['겹침: ' + h for h in L['hit']]
    for a in range(len(M)):
        m = M[a]
        out += ['화면 밖: %s' % (m['text'] or m['t'])] * (m['x'] < 0 or m['y'] < 0 or m['x'] + m['w'] > L['W'] + 1 or m['y'] + m['h'] > L['H'] + 1)
        out += ['한글이 남음: ' + m['text']] * bool(lang != 'ko' and re.search('[가-힣]', m['text'] or ''))
        for n in M[a + 1:]:
            x, y = min(m['x'] + m['w'], n['x'] + n['w']) - max(m['x'], n['x']), min(m['y'] + m['h'], n['y'] + n['h']) - max(m['y'], n['y'])
            out += ['이름표끼리 겹침: %s ↔ %s' % (m['text'] or m['t'], n['text'] or n['t'])] * (x > 3 and y > 3)
    for m in M:
        out += ['추정인데 표기가 없음'] * bool(m['est'] and m['text'] and EST.get(lang, '[推定]') not in m['text'])
    want = [b for b in cf.get('battle', []) if b in r['pins']]
    have = {m['id'] for m in M if m['t'] == 'battle'}
    return out, [b for b in want if b not in have]


async def page_scan(pw, base, page, slug, fast):
    cf = json.load(open(os.path.join(ROOT, 'episodes', slug, 'episode.json'), encoding='utf-8'))['inline']['scenes']
    bad, note, n = [], [], 0
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'])
    plans = [(390, 844, l, [55, 90] if l == 'ko' else [90]) for l in (['ko'] if fast else LANGS)] + ([] if fast else [(844, 390, 'ko', [60]), (1440, 900, 'ko', [55, 90]), (1440, 900, 'en', [90])])
    for w, h, lang, pcts in plans:
        c = await b.new_context(viewport=dict(width=w, height=h), has_touch=w < 1000, is_mobile=w < 1000)
        await c.add_init_script("try{localStorage.setItem('usan_lang','%s');localStorage.setItem('usannote_mv2_mode_v1','watch');localStorage.setItem('usannote_map_tut_v1','1')}catch(e){}" % lang)
        p = await c.new_page()
        p.set_default_timeout(120000)
        err = []
        p.on('pageerror', lambda e: err.append(str(e)[:160]))
        await p.goto('%s/%s?lang=%s' % (base, page, lang), wait_until='domcontentloaded', timeout=180000)
        await p.wait_for_function("window.USN_INLINE && window.USAN_DGATE && document.querySelector('#usnRead') && !document.getElementById('usLoader') && !document.documentElement.classList.contains('us-boot')")
        for i, q in enumerate(cf):
            await p.evaluate("i => { if (ROME.cur() !== i) document.querySelector('#steps .step[data-era=\"' + i + '\"]').click(); }", i)
            await p.wait_for_timeout(1200)
            for x in pcts:
                at = '%s %d×%d %s %d장면 %d%%' % (page, w, h, lang, i + 1, x)
                await p.evaluate("x => { try { USAN_DGATE.seek(x); } catch (e) {} }", x)
                o = miss = None
                for _ in range(5):                                  # 카메라가 서고 이름표가 자리를 잡을 때까지
                    await p.wait_for_timeout(1500)
                    r = await p.evaluate(LOOK)
                    if r['L'].get('scene') != i + 1:
                        o, miss = ['그리지 않음'], []
                        continue
                    z = judge(r, q, lang)
                    o, miss = (z, []) if isinstance(z, list) else z
                    if not o and not miss:
                        break
                n += 1
                bad += ['%s: %s' % (at, y) for y in dict.fromkeys(o)]
                note += ['%s: 검을 놓을 빈자리가 없음 %s' % (at, ', '.join(miss))] if miss else []
        # 범례 창
        u = p.url
        await p.evaluate("() => { const z = document.querySelector('.usn-read-b'), k = document.querySelector('.usn-cells [data-k=lg]'); (z || k).click(); }")
        await p.wait_for_timeout(900)
        s = await p.evaluate("() => { const e = document.querySelector('#usnRead'); return [!e.hidden, e.querySelectorAll('.ui-signs li').length, [...e.querySelectorAll('b,small,h2')].filter(x => x.scrollWidth > x.clientWidth + 1).length, e.querySelector('.ui-b').getBoundingClientRect().bottom <= innerHeight]; }")
        await p.go_back()
        await p.wait_for_timeout(700)
        s2 = await p.evaluate("() => document.querySelector('#usnRead').hidden")
        bad += ['%s %d×%d %s 범례 창: %s' % (page, w, h, lang, s)] if s[:3] != [True, 6, 0] or not s[3] else []
        bad += ['%s %d×%d %s 범례 창: 뒤로 가기로 닫히지 않음' % (page, w, h, lang)] if not s2 or p.url != u else []
        bad += ['%s %s 오류: %s' % (page, lang, e) for e in err]
        print('  %s %d×%d %s 끝 · 지금까지 🔴 %d · 🟡 %d' % (page, w, h, lang, len(bad), len(note)), flush=True)
        await c.close()
    await b.close()
    return bad, note, n


async def main():
    a = argparse.ArgumentParser()
    a.add_argument('--data', action='store_true')
    a.add_argument('--only', default='')
    a.add_argument('--fast', action='store_true')
    a = a.parse_args()
    P = {k: v for k, v in PAGES.items() if a.only in k}
    bad = ['%s: %s' % (s, x) for s in P.values() for x in data_check(s)]
    note, n = [], 0
    if not a.data:
        from playwright.async_api import async_playwright
        H = functools.partial(type('Q', (http.server.SimpleHTTPRequestHandler,), dict(log_message=lambda *z: None)), directory=ROOT)
        srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        async with async_playwright() as pw:
            for page, slug in P.items():
                x = await page_scan(pw, 'http://127.0.0.1:%d' % srv.server_port, page, slug, a.fast)
                bad, note, n = bad + x[0], note + x[1], n + x[2]
    for x in bad:
        print('🔴 ' + x)
    for x in note:
        print('🟡 ' + x)
    print('범례 없는 지도: %d편 · 화면 %d개 · 🔴 %d · 🟡 %d' % (len(P), n, len(bad), len(note)))
    return 1 if bad else 0

if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
