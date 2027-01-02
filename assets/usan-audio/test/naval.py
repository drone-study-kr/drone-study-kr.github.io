#!/usr/bin/env python3
"""12대 해전의 현장음 실측. 휴대폰 조건(390×844, 터치, 자동재생 제한)에서 ⚙ 의 소리를 켜고, 스피커로 나가는 소리를 녹음해 잰다.

  python3 assets/usan-audio/test/naval.py [--shots 폴더] [--sec 해전마다 녹음할 초]

'폰' 값은 400 Hz 아래를 잘라 내어 작은 스피커를 어림한 것이다. 실제 기기에서 들은 값이 아니다.
"""
import argparse
import base64
import functools
import http.server
import os
import re
import subprocess
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
PAGE = '/museum/naval-battles-12-3d.html'
TAP = '''(() => { const c = AudioNode.prototype.connect; window.__pcm = []; window.__rec = false; window.__ctx = 0; window.__started = [];
AudioNode.prototype.connect = function (to) { if (to instanceof AudioDestinationNode && !(this instanceof ScriptProcessorNode)) { const p = to.context.createScriptProcessor(4096, 2, 2); window.__sr = to.context.sampleRate; window.__ctx++;
  p.onaudioprocess = e => { if (!__rec) return; const l = e.inputBuffer.getChannelData(0), r = e.inputBuffer.getChannelData(1), o = new Float32Array(8192); for (let i = 0; i < 4096; i++) { o[2 * i] = l[i]; o[2 * i + 1] = r[i]; } __pcm.push(o); }; c.call(this, p); c.call(p, to); } return c.apply(this, arguments); };
window.__take = () => { const n = __pcm.length, o = new Float32Array(n * 8192); __pcm.forEach((b, i) => o.set(b, i * 8192)); __pcm = []; const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }; })()'''


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def lufs(raw, sr, pre=''):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(sr), '-ac', '2', '-i', '-', '-af', pre + 'ebur128=peak=sample', '-f', 'null', '-'], input=raw, capture_output=True).stderr.decode(errors='ignore')
    return float(re.findall(r'I:\s+(-?[\d.]+|-inf) LUFS', e)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+|-inf) dBFS', e)[-1])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--shots', default='')
    ap.add_argument('--sec', type=float, default=9)
    a = ap.parse_args()
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = 'http://127.0.0.1:%d%s' % (srv.server_port, PAGE)
    fails = []

    def ok(name, cond, note=''):
        print('%s %s %s' % ('🟢' if cond else '🔴', name, note), flush=True)
        if not cond:
            fails.append(name)

    with sync_playwright() as p:
        br = p.chromium.launch(args=['--autoplay-policy=document-user-activation-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])

        def page(w, h, touch, q=''):
            c = br.new_context(viewport=dict(width=w, height=h), has_touch=touch, is_mobile=touch, device_scale_factor=1, locale='ko-KR')
            c.add_init_script(TAP)
            g = c.new_page()
            g.errs, g.sfx = [], []
            g.route(lambda u: '127.0.0.1' not in u, lambda r: r.fulfill(body='', content_type='text/javascript'))   # 바깥 통계
            g.on('pageerror', lambda e: g.errs.append('pageerror ' + str(e)))
            g.on('console', lambda m: m.type == 'error' and g.errs.append('console ' + m.text))
            g.on('response', lambda r: r.status >= 400 and g.errs.append('%d %s' % (r.status, r.url)))
            g.on('request', lambda r: '/assets/sfx/' in r.url and g.sfx.append(r.url.split('/')[-1].split('.')[0]))
            g.goto(url + q)
            g.wait_for_function('window.NAVAL && NAVAL.M && window.USHELL', timeout=120000)
            g.wait_for_timeout(5000)
            return g

        for w, h, touch in ((390, 844, True), (844, 390, True), (1440, 900, False)):
            g = page(w, h, touch)
            ok('%d×%d 열기: 소리 장치 0, 소리 파일 요청 0' % (w, h), g.evaluate('__ctx') == 0 and not g.sfx)
            # 사람이 하는 대로: ⚙ 를 펼치고 '소리' 칸을 누른다
            # 상자는 3.5초 뒤 접히고 검사 서버는 그림이 느리므로, 펼친 직후의 자리를 바로 누른다
            hit = g.touchscreen.tap if touch else g.mouse.click
            spot = lambda q: g.evaluate("q => { const r = [...document.querySelectorAll(q)].filter(e => e.getClientRects().length)[0]?.getBoundingClientRect(); return r ? [r.x + r.width / 2, r.y + r.height / 2] : null; }", q)
            for _ in range(4):
                hit(*spot('.usn-gear-b')); g.wait_for_timeout(700)
                c = spot('button.uwb-tool[aria-label="현장음 켜기"]')
                if c:
                    hit(*c); g.wait_for_timeout(700)
                if g.evaluate('NAVAL.audio.state().on'):
                    break
                g.wait_for_timeout(4200)
            g.wait_for_timeout(2500)
            st = g.evaluate('[NAVAL.audio.state(), USAN_AUDIO.state()]')
            ok('%d×%d 한 번 눌러 켜짐' % (w, h), st[0]['on'] and st[1]['context'] == 'running' and 'sea_shore_wave' in st[1]['playing'] and abs(st[1]['gain']['sfx'] - .2) < 1e-6, '%s 음량 %.2f' % (st[1]['playing'], st[1]['gain']['sfx']))
            if a.shots:
                g.screenshot(path=os.path.join(a.shots, 'naval-%dx%d.png' % (w, h)))
            if (w, h) == (390, 844):
                n = g.evaluate('NAVAL.DATA.length')
                g.evaluate('''() => { const f = USAN_AUDIO.play; window.__n = {}; USAN_AUDIO.play = function (id) { __n[id] = (__n[id] || 0) + 1; return f.apply(this, arguments); }; }''')
                for i in range(n):
                    d = g.evaluate('i => { const b = NAVAL.DATA[i]; return [b.name[0], b.yr[0]]; }', i)
                    g.evaluate('async i => { await NAVAL.go(i, 0); __n = {}; }', i)
                    # 가장 오래 쏘는 단계로 옮겨 잰다
                    g.evaluate('''() => { let t = 0, d = 0; for (const p of NAVAL.M.P) { const f = p.fire || p.p?.fire || [], k = f.length && p.d + (f.some(x => /cannon|shell/.test(x[2])) ? 1000 : 0); if (k > d) { d = k; t = p.s + p.d * .2; } } NAVAL.seek(t); NAVAL.play(); }''')
                    g.wait_for_timeout(1500)
                    g.evaluate('() => { __pcm = []; __rec = true; }'); g.wait_for_timeout(int(a.sec * 1000)); g.evaluate('() => { __rec = false; }')
                    raw, sr = base64.b64decode(g.evaluate('__take()')), g.evaluate('__sr')
                    L, pk = lufs(raw, sr); P, _ = lufs(raw, sr, 'highpass=f=400,highpass=f=400,')
                    s, c = g.evaluate('USAN_AUDIO.state()'), g.evaluate('__n')
                    import numpy as np
                    f = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '2', '-i', '-', '-af', 'highpass=f=400,highpass=f=400', '-ac', '1', '-f', 'f32le', '-'], input=raw, capture_output=True).stdout, np.float32)
                    z = sr // 10; e = [20 * np.log10(np.sqrt((f[k:k + z] ** 2).mean()) + 1e-9) for k in range(0, len(f) - z, z)]
                    pop = max(e) - float(np.median(e))
                    steel = d[1] >= 1900
                    guns = g.evaluate("NAVAL.M.P.some(p => (p.fire || p.p?.fire || []).some(x => /cannon|shell/.test(x[2])))")
                    good = bool(c.get('ww2_distant_artillery')) == guns and not g.errs and L > -50 and pk <= -17.9 and ('sea_wooden_hull' in s['playing']) != steel
                    ok('%s (%d)' % tuple(d), good, '%.1f LUFS, 최고 %.1f dBFS, 폰 %.1f LUFS(튀는 폭 %.0f dB) · 포격 %d번 · %s' % (L, pk, P, pop, c.get('ww2_distant_artillery', 0), ', '.join(x for x in s['playing'])))
                # 설명 창을 열면 낮아지고, 닫으면 돌아온다
                g.evaluate('NAVAL.openT(0)'); g.wait_for_timeout(700); lo = g.evaluate('USAN_AUDIO.state().duckDb')
                g.evaluate("document.querySelector('#tx').click()"); g.wait_for_timeout(3400)
                ok('진형 창을 여는 동안 -10 dB', abs(lo + 10) < .1 and g.evaluate('USAN_AUDIO.state().duckDb') > -.1)
                # 화면을 벗어나면 멈추고 스스로 다시 켜지 않는다. ▶ 를 누르면 이어진다
                g.evaluate('USAN_GUARD.hold()'); g.wait_for_timeout(400); h1 = g.evaluate('[USAN_AUDIO.state().context, NAVAL.playing]')
                g.evaluate('USAN_GUARD.show()'); g.wait_for_timeout(800); h2 = g.evaluate('USAN_AUDIO.state().context')
                g.evaluate('NAVAL.pause && 0'); g.touchscreen.tap(195, 300); g.wait_for_timeout(300); g.locator('#play').tap(); g.wait_for_timeout(1200)
                ok('이탈하면 멈추고 ▶ 로 이어짐', h1[0] == 'suspended' and h2 == 'suspended' and g.evaluate('USAN_AUDIO.state().context') == 'running', str((h1, h2, g.evaluate('USAN_AUDIO.state().context'))))
            g.evaluate('NAVAL.audio.disable()'); g.wait_for_timeout(900)
            ok('%d×%d 끄면 모두 멈춤' % (w, h), not g.evaluate('USAN_AUDIO.playing()'))
            ok('%d×%d 콘솔·페이지 오류 0, 4xx 0, 파일마다 한 번만 받음' % (w, h), not g.errs and len(g.sfx) == len(set(g.sfx)), str(g.errs[:3]) if g.errs else str(sorted(g.sfx)))
            g.context.close()
        g = page(390, 844, True, '?clean=1')
        ok('?clean=1: 소리 장치 0, 오류 0', g.evaluate('__ctx') == 0 and not g.errs and not g.sfx, str(g.errs[:2]) if g.errs else '')
        br.close()
    srv.shutdown()
    print('\n' + ('🔴 %d건' % len(fails) if fails else '🟢 모두 통과'))
    sys.exit(bool(fails))


if __name__ == '__main__':
    main()
