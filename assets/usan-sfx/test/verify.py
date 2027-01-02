#!/usr/bin/env python3
"""장면 태그 효과음 자동 연결의 실측 검사.

  python3 assets/usan-sfx/test/verify.py [--shots 폴더] [--real]

기본은 시험용 잡음 파일로 돈다: 임시 폴더에서 만들어 원본 넣기(--import)부터 그대로 거치고, 끝나면 지운다. 저장소에는 남기지 않는다.
이 결과는 '장치가 맞게 움직인다'는 뜻이고 실제 녹음의 음량이 아니다. 실제 음원을 넣은 뒤에는 --real 로 다시 잰다.
"""
import argparse
import base64
import http.server
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
sys.path.insert(0, os.path.join(ROOT, 'scripts'))
sys.dont_write_bytecode = True
import build_usan_sfx as B  # noqa: E402

TAP = '''(() => { const c = AudioNode.prototype.connect; window.__pcm = []; window.__rec = false; window.__ctx = 0;
AudioNode.prototype.connect = function (to) { if (to instanceof AudioDestinationNode && !(this instanceof ScriptProcessorNode)) { const p = to.context.createScriptProcessor(4096, 2, 2); window.__sr = to.context.sampleRate; window.__ctx++;
  p.onaudioprocess = e => { if (!__rec) return; const l = e.inputBuffer.getChannelData(0), r = e.inputBuffer.getChannelData(1), o = new Float32Array(8192); for (let i = 0; i < 4096; i++) { o[2 * i] = l[i]; o[2 * i + 1] = r[i]; } __pcm.push(o); }; c.call(this, p); c.call(p, to); } return c.apply(this, arguments); };
window.__take = () => { const n = __pcm.length, o = new Float32Array(n * 8192); __pcm.forEach((b, i) => o.set(b, i * 8192)); __pcm = []; const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }; })()'''
BARE = '''<!doctype html><html lang="ko"><meta charset="utf-8"><title>sfx</title><link rel="icon" href="data:,"><script src="/assets/usannote-audio-guard.js"></script><button id="go" style="width:200px;height:80px">go</button>
<script src="/assets/usan-audio/usan-audio.js" data-manifest="../usan-sfx/manifest.json"></script><script src="/assets/usan-sfx/sfx-map.js"></script><script>document.getElementById('go').onclick=()=>{USAN_AUDIO.enabled(true);USAN_AUDIO.unlock()}</script></html>'''
SAVE = "Object.defineProperty(navigator,'connection',{value:{saveData:true,effectiveType:'4g',addEventListener(){}},configurable:true})"
FAST = "Object.defineProperty(navigator,'hardwareConcurrency',{value:8});Object.defineProperty(navigator,'deviceMemory',{value:8})"
NOISE = {'sea_waves': 'pink', 'rope_creak': 'brown', 'horse_gallop': 'pink', 'falling_rock': 'white', 'mountain_evening': 'pink', 'night_crickets': 'white', 'group_marching': 'brown', 'musket_volley': 'white', 'tank_m4': 'brown'}
FILES = {'sea_waves': '0698', 'rope_creak': '3417', 'horse_gallop': '1850', 'falling_rock': '1022', 'mountain_evening': '3203', 'night_crickets': '1880', 'group_marching': 'MOVECrwd_Large group marching_CS_USC', 'musket_volley': 'GUNAntq_Musket volley_CS_USC', 'tank_m4': 'G15-22-M-4 Tank'}


def server(sfx):
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def translate_path(self, path):
            p = path.split('?')[0]
            if p.startswith('/assets/usan-sfx/') and sfx:
                return os.path.join(sfx, p[len('/assets/usan-sfx/'):])
            return super().translate_path(path)

        def do_GET(self):
            if self.path.startswith('/__bare'):
                b = BARE.encode()
                self.send_response(200); self.send_header('Content-Type', 'text/html'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
            else:
                super().do_GET()
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), lambda *a: H(*a, directory=ROOT))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, 'http://127.0.0.1:%d/' % s.server_port


def lufs(raw, sr):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(sr), '-ac', '2', '-i', '-', '-af', 'ebur128=peak=sample', '-f', 'null', '-'], input=raw, capture_output=True).stderr.decode(errors='ignore')
    return float(re.findall(r'I:\s+(-?[\d.]+|-inf) LUFS', e)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+|-inf) dBFS', e)[-1])


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--shots', default=''); ap.add_argument('--real', action='store_true'); ap.add_argument('--only', default='', help='이 지도만'); ap.add_argument('--bare', action='store_true', help='소리만(지도는 열지 않는다)')
    a = ap.parse_args()
    fails = []

    def ok(name, cond, note=''):
        print('%s %s %s' % ('🟢' if cond else '🔴', name, note), flush=True)
        if not cond:
            fails.append(name)

    real, tmp = os.path.join(ROOT, B.HOME), tempfile.mkdtemp()
    sfx = None
    if not a.real:
        sfx = os.path.join(tmp, B.HOME); shutil.copytree(real, sfx)
        src = os.path.join(tmp, 'src'); os.mkdir(src)
        for i, (k, c) in enumerate(NOISE.items()):
            shot = k == 'musket_volley'
            subprocess.run(['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', 'anoisesrc=color=%s:d=%d:a=%.3f:seed=%d' % (c, 3 if shot else 40, .05 + .1 * (i % 4), i), '-af', ('afade=t=out:st=0:d=3,' if shot else '') + 'aformat=channel_layouts=stereo', os.path.join(src, FILES[k] + '.mp3')], check=True)
        keep, B.ROOT = B.ROOT, tmp
        done, miss = B.take(src); B.ROOT = keep
        ok('원본 넣기: 9종을 파일 이름으로 찾아 자르고 음량을 맞춤', len(done) == 9 and not miss, str(miss))
    M = json.load(open(os.path.join(sfx or real, 'manifest.json'), encoding='utf-8'))
    have = {k for k, s in M['sounds'].items() if s['file']}
    srv, url = server(sfx)
    srv0, url0 = server(None)

    with sync_playwright() as p:
        br = p.chromium.launch(args=['--autoplay-policy=document-user-activation-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])

        def page(base, path, size=(390, 844), touch=True, init=(FAST,), lang='ko'):
            c = br.new_context(viewport=dict(width=size[0], height=size[1]), has_touch=touch, is_mobile=touch, device_scale_factor=1, locale='ko-KR')
            for s in (TAP,) + tuple(init) + ("try{localStorage.getItem('usan_lang')||localStorage.setItem('usan_lang','%s')}catch(e){}" % lang,):
                c.add_init_script(s)
            g = c.new_page(); g.errs, g.sfx = [], []
            g.route(lambda u: '127.0.0.1' not in u and not u.startswith('data:') and not u.startswith('blob:'), lambda r: r.fulfill(body='', content_type='text/javascript'))
            g.on('pageerror', lambda e: g.errs.append('pageerror ' + str(e)))
            g.on('console', lambda m: m.type == 'error' and g.errs.append('console ' + m.text))
            g.on('response', lambda r: r.status >= 400 and g.errs.append('%d %s' % (r.status, r.url)))
            g.on('request', lambda r: '/masters/' in r.url and g.sfx.append(r.url.split('/')[-1].split('?')[0]))
            g.goto(base + path, wait_until='domcontentloaded')
            return g

        # ── 1. 소리: 지도 없이 모듈만 열어 정확히 잰다 ──
        def rec(g, sec, wait=2.2):
            g.wait_for_timeout(int(wait * 1000)); g.evaluate('() => { __pcm = []; __rec = true; }'); g.wait_for_timeout(int(sec * 1000)); g.evaluate('() => { __rec = false; }')
            return lufs(base64.b64decode(g.evaluate('__take()')), g.evaluate('__sr'))

        def bare(**k):
            g = page(url, '__bare', **k); g.wait_for_function('window.USAN_SFX'); g.evaluate('USAN_SFX.ready.then(() => 0)'); return g
        g = bare()
        ok('처음에는 꺼져 있고 소리 장치·파일 요청 0', g.evaluate('[USAN_AUDIO.enabled(), __ctx]') == [False, 0] and not g.sfx)
        g.tap('#go')
        lo, hi = M['targetLufs']
        for tags, y in ((['sea'], 1492), (['naval'], -31), (['battle'], -216), (['siege'], 1453), (['mountain'], -218), (['night'], None), (['battle', 'sea'], 1521), (['battle'], 1517), (['battle'], 1944)):
            use, _ = B.plan(M, tags, y)
            if not {u['id'] for u in use} <= have:
                print('⚪ %s %s: 음원이 없어 재지 못함' % ('+'.join(tags), y)); continue
            g.evaluate('([t, y]) => { USAN_SFX.scene({ tags: t, year: y }); USAN_SFX.run(true); }', [tags, y])
            L, pk = rec(g, 26 if any(u.get('everySec') for u in use) else 10)
            st = g.evaluate('USAN_SFX.state()')
            ok('%s %s → %s' % ('+'.join(tags), y, ' + '.join(u['id'] for u in use)), lo <= L <= hi and pk <= -17.9 and st['live'] == [u['id'] for u in use], '%.1f LUFS, 최고 %.1f dBFS' % (L, pk))
        for t in ('city', 'snow', 'desert', 'temple'):
            g.evaluate('t => USAN_SFX.scene({ tags: [t], year: 1500 })', t); g.wait_for_timeout(2200)
            ok('%s: 무음' % t, not g.evaluate('USAN_AUDIO.playing()') and g.evaluate('USAN_SFX.state().live') == [], M['silent'][M['tags'][t]['silent']]['ko'])
        if 'sea_waves' in have:
            g.evaluate("USAN_SFX.scene({ tags: ['sea'] })"); base, _ = rec(g, 6)
            g.evaluate('USAN_AUDIO.duck(true)'); duck, _ = rec(g, 6, 1.2); g.evaluate('USAN_AUDIO.duck(false)')
            ok('해설 중 자동으로 낮춤', -14 < duck - base < -9, '%.1f dB (덕킹 -10 dB + 2~4 kHz 를 더 낮춤)' % (duck - base))
            g.evaluate("USAN_AUDIO.volume('sfx', 100)"); up, _ = rec(g, 5, 4); g.evaluate("USAN_AUDIO.volume('sfx', 0)"); zero, zp = rec(g, 3, .6); g.evaluate("USAN_AUDIO.volume('sfx', 50)")
            ok('슬라이더 50 → 100 → 0', 5 < up - base < 9 and zp < -90, '+%.1f dB, 0에서는 무음' % (up - base))
            g.evaluate('USAN_GUARD.hold()'); g.wait_for_timeout(500); h = g.evaluate('USAN_AUDIO.state().context')
            ok('화면을 벗어나면 멈춤', h == 'suspended', h)
        ok('소리 검사: 오류 0, 파일마다 한 번만 받음', not g.errs and len(g.sfx) == len(set(g.sfx)), str(g.errs[:3]) if g.errs else '%d개' % len(g.sfx))
        g.context.close()
        if 'sea_waves' in have:
            g = bare(init=(FAST, SAVE)); ok('데이터 절약 회선: 절약 모드가 저절로 켜짐', g.evaluate('USAN_SFX.saver()') and not g.sfx)
            g.tap('#go'); g.evaluate("USAN_SFX.scene({ tags: ['naval'], year: -31 }); USAN_SFX.run(true)"); L, _ = rec(g, 8)
            size = lambda key, ids: sum(M['sounds'][i][key]['bytes'] for i in ids) // 1024
            ok('절약 모드: 작은 사본 하나만 받음', g.sfx == ['sea_waves.lite.mp3'] and lo <= L <= hi, '%d KB → %d KB, %.1f LUFS' % (size('file', ['sea_waves', 'rope_creak']), size('lite', ['sea_waves']), L))
            ok('절약 모드: 오류 0', not g.errs, str(g.errs[:2]) if g.errs else ''); g.context.close()
        if a.bare:
            br.close(); return done_(fails, tmp)

        # ── 2. 지도 두 편 ──
        def ready(g):
            g.wait_for_function("window.USAN_SFX && window.ROME && document.querySelector('#zen .usn-opts [data-o=sfx]') && !document.documentElement.classList.contains('us-boot')", timeout=150000); g.wait_for_timeout(2500)

        def press(g, sel, touch):
            b = g.locator(sel).first
            b.scroll_into_view_if_needed(); (b.tap if touch else b.click)(timeout=20000)

        def more(g, touch, want=True):
            if (g.evaluate("!document.getElementById('zen-more').hidden")) != want:
                g.evaluate("document.documentElement.classList.remove('zen-hide')")
                press(g, '#zen .z-top button:last-child' if want else '#zen-more .z-x', touch); g.wait_for_timeout(600)
        for work in [w for w in B.WORKS if a.only in w]:
            data = json.load(open(os.path.join(sfx or real, 'scenes', work + '.json'), encoding='utf-8'))['scenes']
            # 음원이 아직 없는 지금 저장소 그대로
            if any(not s['file'] for s in json.load(open(os.path.join(real, 'manifest.json'), encoding='utf-8'))['sounds'].values()):
                g = page(url0, work + '.html'); ready(g); g.evaluate('USAN_AUDIO.enabled(true)'); press(g, '#gvPlay', True); g.wait_for_timeout(1500)
                for i in range(len(data)):
                    g.evaluate('i => document.querySelector(`#steps .step[data-era="${i}"]`).click()', i); g.wait_for_timeout(700)
                ok('%s · 음원이 없는 지금 상태로 전 장면: 오류 0, 소리 요청 0' % work, not g.errs and not g.sfx, str(g.errs[:3]) if g.errs else ''); g.context.close()
            for size, touch in (((390, 844), True), ((844, 390), True), ((1440, 900), False)):
                tag = '%s %d×%d' % (work, *size)
                g = page(url, work + '.html', size, touch); ready(g)
                ok(tag + ' 열기: 꺼져 있고 소리 장치·요청 0', g.evaluate('[USAN_AUDIO.enabled(), __ctx]') == [False, 0] and not g.sfx)
                more(g, touch); press(g, '#zen [data-o=sfx] .usn-sw', touch); g.wait_for_timeout(400)
                box = g.evaluate("""() => { const q = [...document.querySelectorAll('#zen [data-o=sfx],#zen [data-o=sfxvol],#zen [data-o=sfxeco]')].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.height, e.scrollWidth - e.clientWidth]; }); const i = document.getElementById('usfxVol').getBoundingClientRect(); return { q, slider: i.height, w: innerWidth, ref: (e => e.scrollWidth - e.clientWidth)(document.querySelector('#zen [data-o=quiz]')), over: document.documentElement.scrollWidth - innerWidth }; }""")
                ok(tag + ' ⋯ 안에 스위치·슬라이더·절약', len(box['q']) == 3 and all(h >= 44 and o <= box['ref'] and l >= 0 and r <= box['w'] for l, r, h, o in box['q']) and box['slider'] >= 40 and box['over'] <= 0, str(box))
                g.locator('#usfxVol').fill('70'); v = g.evaluate("USAN_AUDIO.volume('sfx')"); g.locator('#usfxVol').fill('50')
                ok(tag + ' 슬라이더가 엔진 음량을 바꿈', v == 70 and g.evaluate("USAN_AUDIO.volume('sfx')") == 50)
                if a.shots:
                    g.locator('#zen [data-o=sfxeco]').scroll_into_view_if_needed(); g.screenshot(path=os.path.join(a.shots, '%s-%dx%d.png' % (work, *size)))
                more(g, touch, False)
                g.evaluate('USAN_SFX.saver(false)')   # 검사 서버는 그림이 느려 절약 모드가 저절로 켜진다
                for _ in range(5):   # 막대는 3초 뒤 물러나므로, 나오게 한 뒤 그 자리를 바로 누른다
                    at = g.evaluate("() => { document.documentElement.classList.remove('zen-hide'); const r = document.getElementById('gvPlay').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }")
                    g.wait_for_timeout(350); (g.touchscreen.tap if touch else g.mouse.click)(*at); g.wait_for_timeout(2500)
                    if g.evaluate('USAN_SOUND.live()'):
                        break
                ok(tag + ' ▶ 한 번에 해설과 효과음 준비', g.evaluate('USAN_SOUND.live()')); g.wait_for_timeout(1000)
                good, seen, low = [], 0, None
                for i in range(len(data) if size == (390, 844) else 2):
                    g.evaluate('i => document.querySelector(`#steps .step[data-era="${i}"]`).click()', i); g.wait_for_timeout(2600)
                    s = g.evaluate('({ s: USAN_SFX.state(), d: USAN_AUDIO.state(), k: (c => { const P = ROME.scene(c).pins; return (P[Math.min(EXPLORATION_GLOBE.v2.stage(), P.length - 1)] || {}).id; })(ROME.cur()), siege: !!(window.SIEGE1453 && SIEGE1453.on() && SIEGE1453.state().gate), cur: ROME.cur() })')
                    stop = next((x for x in data[i] if x['id'] == s['k']), data[i][0]); want = [u['id'] for u in B.plan(M, stop['tags'], stop['year'])[0]]
                    fine = s['cur'] == i and (not s['siege'] or s['s']['tags'] == ['siege']) and s['s']['tags'] == stop['tags'] and s['s']['use'] == want and (not s['s']['going'] or [x for x in want if x in have] == s['s']['live'])
                    good.append(fine); seen += bool(s['s']['live'])
                    if s['d']['voice']:
                        low = s['d']['duckDb']
                    if not fine:
                        print('   ', i + 1, stop, s['s'])
                ok(tag + ' 장면을 넘기면 태그에 맞는 소리', all(good) and (size != (390, 844) or seen > 0), '%d장면, 소리 난 장면 %d' % (len(good), seen))
                if size == (390, 844):
                    ok(tag + ' 해설이 나오는 동안 -10 dB', low is not None and low < -9.9, str(low))
                    same = g.evaluate('d => d.map(s => s.map(p => USAN_SFX.plan(p.tags, p.year).use.map(u => u.id)))', data)
                    ok(tag + ' 모든 지점의 연결이 결과표와 같음', same == [[[u['id'] for u in B.plan(M, q['tags'], q['year'])[0]] for q in s] for s in data], '%d지점' % sum(map(len, data)))
                g.evaluate("document.documentElement.classList.remove('zen-hide')"); g.evaluate("document.getElementById('docentAudio').pause()")
                if g.evaluate("document.getElementById('gvPlay').getAttribute('aria-pressed')") == 'true':
                    g.evaluate("document.getElementById('gvPlay').click()")   # 재생 중에는 막대가 물러나 있다
                g.wait_for_timeout(1800)
                ok(tag + ' 멈추면 소리도 멈춤', not g.evaluate('USAN_SFX.state().going') and not g.evaluate('USAN_AUDIO.playing()'))
                ok(tag + ' pageerror·콘솔 오류·4xx 0', not g.errs, str(g.errs[:3]) if g.errs else ''); g.context.close()
            for l in ('en', 'ja', 'zh-TW', 'zh-CN'):
                g = page(url, work + '.html', lang=l); ready(g); g.evaluate('USAN_AUDIO.enabled(true)'); more(g, True)
                t = g.evaluate("[...document.querySelectorAll('#zen [data-o=sfx] b,#zen [data-o=sfx] small,#zen [data-o=sfxvol] b,#zen [data-o=sfxeco] b')].map(e => [e.textContent, e.scrollWidth - e.clientWidth])")
                ok('%s %s 글자 잘림 0, 한글 0, 오류 0' % (work, l), len(t) == 4 and all(x and o <= 0 and not re.search('[가-힣]', x) for x, o in t) and not g.errs, ' / '.join(x for x, _ in t) + (str(g.errs[:2]) if g.errs else '')); g.context.close()
            g = page(url, work + '.html?clean=1'); g.wait_for_timeout(9000)
            ok(work + ' ?clean=1: 붙지 않음', not g.evaluate('!!window.USAN_SFX') and g.evaluate('__ctx') == 0 and not g.errs, str(g.errs[:2]) if g.errs else ''); g.context.close()
        br.close()
    srv.shutdown(); srv0.shutdown()
    done_(fails, tmp)


def done_(fails, tmp):
    shutil.rmtree(tmp, ignore_errors=True)
    print('\n' + ('🔴 %d건: %s' % (len(fails), fails) if fails else '🟢 모두 통과'))
    sys.exit(bool(fails))


if __name__ == '__main__':
    main()
