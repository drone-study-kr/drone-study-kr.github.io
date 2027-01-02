#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""S37 재생 단추 검사. 지도 전편의 모든 장면에서 소리를 끈 채로, 켠 채로 ▶ 를 눌러 본다.

    python3 scripts/play_qa.py --only alexander-map.html      한 편
    python3 scripts/play_qa.py                                지도 전편
    python3 scripts/play_qa.py --selftest                     판정 코드 자가 점검(브라우저 없이)

장면마다 [재생 → 1초 → 일시정지 → 재생]을 두 번 이어서 하며 0.04초마다 적는다. 다음을 위반으로 본다.
  ① 진행: 보던 자리보다 뒤로 가거나, 한순간에 10% 넘게 건너뛰거나, 멈춘 동안 움직인다
  ② 자막: 이미 지나간 자막이 다시 나오거나, 멈추는 순간 다른 글로 바뀐다
  ③ 단추: 아이콘(⏸/▶)과 읽어 주는 이름이 실제 재생 상태와 0.3초 넘게 다르다
  ④ 자막 폭: 글자가 화면이나 자막 상자의 양끝에 닿거나(여유 3px 미만) 아래 줄이 잘린다. 그 장면에서 쓰는 5개국어 자막을 모두 넣어 본다
usan_qa.py 가 이 파일을 불러 --spec 과 전편 검사에 함께 쓴다."""
import argparse, asyncio, glob, os, sys
sys.dont_write_bytecode = True

VIEWS = [(1180, 820), (844, 390), (390, 844), (820, 1180)]        # 태블릿 가로 · 폰 가로 · 폰 세로 · 태블릿 세로
BACK, JUMP, LAG, EDGE = 1.5, 10, 300, 3                          # 뒤로 %p · 앞으로 %p · 단추 늦음 ms · 좌우 여유 px

REC = """() => { const L = window.__play = [], A = document.getElementById('docentAudio'); let last = 's'; clearInterval(window.__playT);
  window.__playN = window.__playN || 0;
  window.__playS = () => { const gs = (window.USAN_VOICE_GATES || []).filter(g => { try { return g.on(); } catch (e) { return false; } }), g = gs[0], d = window.USAN_DGATE ? USAN_DGATE.state() : null;
    const voice = !!A && !A.paused && !A.ended, step = !!(d && d.playing && d.on !== false) || gs.some(x => { try { return x.playing(); } catch (e) { return false; } }), pct = g && g.pct ? g.pct() : d && d.on !== false ? d.pct : null;
    if (voice) last = 'a'; else if (step) last = 's';
    const b = document.getElementById('gvPlay'), m = document.getElementById('gvCapMain'), c = document.getElementById('gvCap');
    return { t: performance.now(), n: window.__playN, sc: ROME.cur(), k: last, on: voice || step, at: last === 'a' ? (A.duration > 1 && isFinite(A.duration) ? A.currentTime / A.duration * 100 : null) : pct == null ? null : +pct,
      b: b ? b.getAttribute('aria-pressed') === 'true' : null, i: b ? (b.querySelector('svg') ? b.getAttribute('data-hyb-p') === 'pause' : b.textContent.includes('⏸')) : null, l: b ? b.getAttribute('aria-label') || '' : '', c: m && c && !c.hidden && m.getClientRects().length ? m.textContent.trim() : '' }; };
  window.__playT = setInterval(() => L.push(__playS()), 40); }"""
# 자막 글자가 화면과 상자 안에 있는지. texts 를 주면 잠깐 넣어 재고 곧바로 되돌린다(그려지기 전에 끝난다)
CAP = """texts => { const m = document.getElementById('gvCapMain'), c = document.getElementById('gvCap'); if (!m || !c || !m.getClientRects().length) return []; const keep = m.textContent, bad = [];
  const look = (s, live) => { const r = document.createRange(); r.selectNodeContents(m); const q = [...r.getClientRects()].filter(x => x.width > 1); if (!q.length) return; let a = Math.min(...q.map(x => x.left)), b = Math.max(...q.map(x => x.right)), lo = 0, hi = innerWidth, who = '화면';
    const turn = document.documentElement.classList.contains('ux-land'); if (turn) return;
    for (let n = m; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (n === m || !/visible/.test(s.overflowX)) { const x = n.getBoundingClientRect(); if (x.left > lo) { lo = x.left; who = n.id || 'body'; } if (x.right < hi) { hi = x.right; who = n.id || 'body'; } } }
    const gap = Math.min(a - lo, hi - b); if (gap < EDGE) bad.push('자막 좌우 여유 ' + gap.toFixed(1) + 'px(' + who + ') "' + s.slice(0, 24) + '…"');
    if (live && m.scrollHeight - m.clientHeight > 4) bad.push('자막 아래 줄이 ' + (m.scrollHeight - m.clientHeight) + 'px 잘림 "' + s.slice(0, 24) + '…"'); };
  look(keep, true); for (const s of texts || []) { m.textContent = s; look(s, false); } if (texts && texts.length) m.textContent = keep; return bad; }""".replace('EDGE', str(EDGE))
TEXTS = """async () => { const l = document.querySelector('link[href*="episode.json"]'); if (!l) return {}; const e = await (await fetch(l.href)).json(), out = {}, C = e.audio && e.audio.cues && e.audio.cues.ko || [];
  (e.scenes || []).forEach((s, i) => { const T = new Set(); (C[i] || []).forEach(q => q.slice(2, 7).forEach(x => typeof x === 'string' && T.add(x)));
    ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'].forEach(l => { try { T.add(String(ROME.scene(i, l).lede).replace(/<[^>]+>/g, '').split(/(?<=[.。!?])\\s*/)[0]); } catch (x) {} }); out[i] = [...T].filter(Boolean).sort((a, b) => b.length - a.length).slice(0, 15); }); return out; }"""
SEEN = "() => { const b = document.getElementById('gvPlay'), r = b && b.getBoundingClientRect(); if (!r || !r.width) return false; const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && (e === b || b.contains(e)); }"


def way(a, b):
    k = {'a': '해설', 's': '단계'}
    return '' if a['k'] == b['k'] else ' (%s → %s)' % (k[a['k']], k[b['k']])


def judge(L, taps):
    """L: 0.04초마다 적은 줄, taps: 누른 시각과 누르기 직전에 재생 중이었는지 [[ms, bool]]. 위반 글을 돌려준다"""
    bad, L = [], [x for x in L if x]
    if not L:
        return ['기록 없음']
    for a, b in zip(L, L[1:]):                                    # ① 진행
        if a['sc'] != b['sc']:
            bad.append('장면이 바뀜 %d → %d' % (a['sc'] + 1, b['sc'] + 1))
            return bad
        if a['at'] is None or b['at'] is None:
            continue
        d = b['at'] - a['at']
        if d < -BACK:
            bad.append('되감김 %.1f%% → %.1f%%%s' % (a['at'], b['at'], way(a, b)))
        elif d > JUMP and b['t'] - a['t'] < 900:
            bad.append('건너뜀 %.1f%% → %.1f%%%s' % (a['at'], b['at'], way(a, b)))
    seen, now = [], ''                                            # ② 자막 왕복
    for x in L:
        if not x['c'] or x['c'] == now:
            continue
        if x['c'] in seen:
            bad.append('지난 자막이 다시 나옴 "%s…"' % x['c'][:26])
            break
        now = x['c']
        seen.append(now)
    for k, (t, was) in enumerate(taps):
        end = taps[k + 1][0] if k + 1 < len(taps) else L[-1]['t'] + 1
        W = [x for x in L if t + 250 <= x['t'] < end]
        if not W:
            continue
        if all(x['on'] == was for x in W):
            bad.append('%d번째 누름: %s 않음' % (k + 1, '멈추지' if was else '재생되지'))
        if was:                                                   # 멈춘 동안
            P = [x for x in W if x['at'] is not None and not x['on']]
            if P and max(x['at'] for x in P) - min(x['at'] for x in P) > 1:
                bad.append('%d번째 누름: 멈췄는데 진행률이 %.1f%% 움직임' % (k + 1, max(x['at'] for x in P) - min(x['at'] for x in P)))
            # 누르는 순간 마침 다음 문장이 시작할 수는 있다. 엉뚱한 글로 바뀐 것이면 다시 재생할 때 지난 자막으로 돌아가므로 위에서 걸린다
            post = list(dict.fromkeys(x['c'] for x in W if x['c'] and x['t'] > t + 500))
            if len(post) > 1:
                bad.append('%d번째 누름: 멈춘 동안 자막이 바뀜 "%s…" → "%s…"' % (k + 1, post[0][:16], post[1][:16]))
    for key, ko in (('b', '눌림 상태가'), ('i', '아이콘이')):           # ③ 단추
        since = worst = None
        for x in L:
            if x[key] is None or x[key] == x['on']:
                since = None
                continue
            since = x['t'] if since is None else since
            if x['t'] - since > LAG and (worst is None or x['t'] - since > worst[0]):
                worst = (x['t'] - since, x['on'])
        if worst:
            bad.append('단추 %s 실제와 다름 %.1f초 (실제 %s)' % (ko, worst[0] / 1000, '재생 중' if worst[1] else '멈춤'))
    on, off = [{x['l'] for x in L if x['on'] == v and x['b'] == v and x['l']} for v in (True, False)]
    if on & off:
        bad.append('읽어 주는 이름이 재생 중과 멈춤에서 같음 "%s"' % sorted(on & off)[0])
    return list(dict.fromkeys(bad))


# usan_qa.py --selftest 가 나쁜 지도에 심는 기록: 멈췄다 다시 누르면 처음으로 되감기고, 지난 자막이 돌아오고, 아이콘은 ▶ 그대로다
BAD = [[dict(t=i * 40, n=0, sc=0, k='s', on=i < 26 or i > 45, at=0 if i > 45 else 5, b=i < 26, i=i < 26, l='일시정지' if i < 26 else '재생', c='나' if 20 < i < 46 else '가') for i in range(70)], [[1038, True], [1838, False]]]


async def page_scan(pw, base, path, chrome='', quick=False, log=None, scene=0, few=0):
    """돌려주는 값: (위반 목록, 본 횟수). quick 은 장면마다 화면 하나, 아니면 두 화면"""
    out, n, B = [], 0, None
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'], executable_path=chrome or None)
    try:
        for sound in (0, 1):
            c = await b.new_context(viewport=dict(width=VIEWS[0][0], height=VIEWS[0][1]), locale='ko-KR', is_mobile=True, has_touch=True)
            await c.add_init_script("try{localStorage.setItem('usannote_map_tut_v1','1');localStorage.setItem('usan_lang','ko');localStorage.setItem('usannote_mv2_mode_v1','watch');localStorage.setItem('usannote_audio_on_v1','%d')}catch(e){}" % sound)      # 0 = 스피커로 직접 끈 사람. 처음 누를 때 소리가 켜지는 것은 A06 이 본다
            p = await c.new_page()
            p.set_default_timeout(60000)
            await p.goto(base.rstrip('/') + '/' + path, wait_until='load', timeout=180000)
            await p.wait_for_function("window.__qaStub || window.ROME && /(^| )mv-(sc-)?ready( |$)/.test(document.documentElement.className) && !document.documentElement.classList.contains('us-boot') && !document.getElementById('usLoader')", timeout=180000)
            if await p.evaluate('!!window.__qaStub'):
                B = await p.evaluate('window.__playBad || null')
                return (judge(*B) if B else []), 1
            await p.wait_for_timeout(1500)
            if sound:
                await p.evaluate("() => { if (!USAN_AUDIO_ON()) { const e = document.querySelector('#uxAudioBtn,.ux-au'); if (e) e.click(); } }")
                await p.wait_for_timeout(500)
            T = await p.evaluate(TEXTS)
            N = await p.evaluate('ROME.N')
            jobs = [(i, VIEWS[(i + sound + q) % 4]) for i in range(N) for q in ((0,) if quick else (0, 2))]
            jobs += [(0, v) for v in VIEWS if v not in {x[1] for x in jobs}]
            jobs = [x for x in jobs if not scene or x[0] == scene - 1]
            if few and len(jobs) > few:                         # 고르게 few 장면만. 네 화면이 모두 들어간다
                jobs = [(jobs[round(k * (len(jobs) - 1) / (few - 1))][0], VIEWS[(k + sound) % 4]) for k in range(few)]
            for i, (w, h) in jobs:
                at = '%d장면 %d×%d 소리 %s' % (i + 1, w, h, '켬' if sound else '끔')
                await p.set_viewport_size(dict(width=w, height=h))
                await p.evaluate("i => { const a = document.getElementById('docentAllBtn'); if (a && a.getAttribute('data-on') === 'true') a.click(); const o = (i + 1) % ROME.N, q = k => document.querySelector('#steps .step[data-era=\"' + k + '\"]') || document.querySelectorAll('#steps .step')[k]; if (ROME.cur() === i && ROME.N > 1) q(o).click(); setTimeout(() => q(i).click(), 350); }", i)
                await p.wait_for_timeout(2600)
                await p.evaluate(REC)
                await p.wait_for_timeout(250)
                taps = []
                st = await p.evaluate('__playS()')
                seq = (['멈춤'] if st['on'] else []) + ['재생', '멈춤', '재생', '멈춤', '재생']
                miss = ''
                for what in seq:
                    await p.evaluate("() => window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }))")
                    try:
                        await p.evaluate("() => { const f = e => { window.__tapAt = [performance.now(), __playS().on]; }; addEventListener('click', f, { capture: true, once: true }); }")
                        if not await p.evaluate(SEEN):            # 5초 뒤 숨은 조작 막대는 지도를 한 번 눌러 불러온다
                            await p.evaluate("() => { const m = document.getElementById('mapbox'), r = m.getBoundingClientRect(); ['pointerdown', 'pointerup', 'click'].forEach(k => m.dispatchEvent(new (k === 'click' ? MouseEvent : PointerEvent)(k, { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }))); }")
                            await p.wait_for_timeout(450)
                        await p.evaluate("() => { if (window.USN_ZEN) { USN_ZEN.wake(); window.__qaWake = setInterval(USN_ZEN.wake, 400); } }")   # 새 지도 화면(S40)은 3초 뒤 숨는다. 느린 검사 서버에서 누르는 동안만 붙들어 둔다
                        await p.tap('#gvPlay', timeout=40000)       # 느린 검사 서버
                        await p.evaluate('() => clearInterval(window.__qaWake)')
                    except Exception as e:
                        miss = '%s 단추를 누르지 못함: %s' % (what, ' '.join(str(e).split('\n')[-4:])[:300])
                        break
                    taps.append(await p.evaluate('__tapAt'))
                    await p.wait_for_timeout(1000 if what == '재생' else 800)
                L = await p.evaluate('() => { clearInterval(__playT); return __play; }')
                bad = ([miss] if miss else []) + judge(L, taps) + await p.evaluate(CAP, T.get(str(i), []))
                n += 1
                out += ['%s: %s' % (at, x) for x in bad]
                if log:
                    log('    %s %s' % (at, '위반 %d: %s' % (len(bad), bad[0]) if bad else '통과'))
            await c.close()
    finally:
        await b.close()
    return out, n


def selftest():
    def row(t, at, on, c='가', b=None, sc=0, l=None):
        b = on if b is None else b
        return dict(t=t, n=0, sc=sc, k='s', on=on, at=at, b=b, i=b, l=l or ('일시정지' if b else '재생'), c=c)
    good = [row(i * 40, 5 + i * .1, True) for i in range(26)] + [row(1040 + i * 40, 7.6, False) for i in range(20)] + [row(1840 + i * 40, 7.6 + i * .1, True, '가' if i < 9 else '나') for i in range(20)]
    taps = [[1038, True], [1838, False]]
    rew = [dict(x, at=0) if x['t'] >= 1840 else x for x in good]
    back = [dict(x, c='나' if 1040 <= x['t'] < 1840 else '가') for x in good]
    icon = [dict(x, b=False, i=False) if x['t'] >= 1840 else x for x in good]
    drift = [dict(x, c='다') if 1700 <= x['t'] < 1840 else x for x in good]
    cases = [('정상', good, None), ('되감김', rew, '되감김'), ('자막 왕복', back, '지난 자막이 다시'), ('멈춘 동안 바뀜', drift, '멈춘 동안 자막이 바뀜'), ('아이콘', icon, '단추 아이콘'), ('건너뜀', [dict(x, at=100) if x['t'] >= 1840 else x for x in good], '건너뜀'),
             ('이름', [dict(x, l='재생') for x in good], '읽어 주는 이름')]
    fail = [n for n, L, w in cases if (bool(judge(L, taps)) if w is None else not any(w in x for x in judge(L, taps)))]
    print('S37 자가 점검 %s' % ('실패: ' + ', '.join(fail) if fail else '통과 (%d종)' % len(cases)))
    return not fail


async def main():
    a = argparse.ArgumentParser()
    a.add_argument('--only', default='')
    a.add_argument('--root', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    a.add_argument('--quick', action='store_true', help='장면마다 화면 하나만')
    a.add_argument('--scene', type=int, default=0, help='이 장면만')
    a.add_argument('--chrome', default=os.environ.get('USAN_QA_CHROME', ''))
    a.add_argument('--selftest', action='store_true')
    a = a.parse_args()
    if a.selftest:
        return 0 if selftest() else 1
    import usan_qa as Q
    from playwright.async_api import async_playwright
    srv, base = Q.serve(os.path.abspath(a.root))
    pages = sorted(os.path.basename(f) for f in glob.glob(os.path.join(a.root, '*-map.html')))
    pages = [x for x in pages if not a.only or a.only.replace('.html', '') in x]
    red = 0
    async with async_playwright() as pw:
        for x in pages:
            bad, n = await page_scan(pw, base, x, a.chrome, a.quick, lambda s: print(s, flush=True), a.scene)
            red += len(bad)
            print('%s %s: %d번 눌러 봄, 위반 %d건' % ('🔴' if bad else '🟢', x, n, len(bad)), flush=True)
    return 1 if red else 0


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
