#!/usr/bin/env python3
"""One Earth VR 환경음 실측 검사. 크롬이 실제로 낸 소리를 받아 잰다(재는 법은 assets/audio-engine/test/verify.py 와 같다)

  npm i iwer                                                    가상 Meta Quest 3
  python3 vr/test/audio_qa.py --iwer node_modules/iwer/build/iwer.js     전체 검사(그래픽 카드가 없는 컴퓨터에서 약 30분). 하나라도 어긋나면 종료 코드 1
  옵션: --only scene,live,sleep,quest,page,away   --sizes 390x844,…(page 만)   --chrome 경로   --shots 폴더   --json 파일
"""
import argparse, asyncio, functools, http.server, json, os, shutil, sys, threading, time
import numpy as np
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'assets', 'audio-engine', 'test'))
import verify as V      # noqa: E402

SR, IDS, KO = 48000, ['colosseum', 'normandy', 'stardust'], {'colosseum': '콜로세움', 'normandy': '노르망디', 'stardust': '성간 우주'}
DATA = {}
say = V.say

RENDER = """async ([scene, sec, name]) => { const { Ambience } = await import('/vr/js/ambience.js'), c = new OfflineAudioContext(2, sec * 48000, 48000), a = new Ambience({ context: c }); a.to(scene); a.start();
  const b = await c.startRendering(), L = b.getChannelData(0), R = b.getChannelData(1), x = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { x[2 * i] = L[i]; x[2 * i + 1] = R[i]; } await fetch('/' + name, { method: 'POST', body: x }); }"""
SLEEP = """async ([scene, min, name]) => { const { Ambience } = await import('/vr/js/ambience.js'), sr = 8000, c = new OfflineAudioContext(1, (min * 60 + 5) * sr, sr), a = new Ambience({ context: c }); a.to(scene); a.sleep(min); a.mix._mark.onended = null; const b = await c.startRendering(); await fetch('/' + name, { method: 'POST', body: b.getChannelData(0) }); return [a.minutes, !!a.th]; }"""
# 나가는 소리(0·1번)와 덕킹 앞의 소리(2·3번)를 함께 받는다
TAP = """async () => { const A = __OEVR.amb, c = A.ctx, m = A.mix; if (window.__rec) return; const src = `registerProcessor('tap', class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(16384); this.n = 0; } process(i) { const z = new Float32Array(128), g = (p, k) => i[p][k] || i[p][0] || z, q = [g(0, 0), g(0, 1), g(1, 0), g(1, 1)]; if (!this.n) this.t = currentTime; for (let j = 0; j < 128; j++) for (let k = 0; k < 4; k++) this.b[this.n++] = q[k][j]; if (this.n >= 16384) { this.port.postMessage([this.t, this.b]); this.b = new Float32Array(16384); this.n = 0; } return true; } });`;
  await c.audioWorklet.addModule(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); const w = new AudioWorkletNode(c, 'tap', { numberOfInputs: 2, numberOfOutputs: 0 }); m.meter.connect(w, 0, 0); m.bus.connect(w, 0, 1);
  const R = window.__rec = { ts: [], b: [], ev: [], log: [] }; w.port.onmessage = e => { R.ts.push(e.data[0]); R.b.push(e.data[1]); }; window.__mark = s => R.ev.push([c.currentTime, s]); R.node = w;
  const f = m.speech.bind(m); m.speech = b => { R.log.push([c.currentTime, !!b, __OEVR.scene]); f(b); }; }"""
DUMP = "async name => { const R = __rec; await fetch('/' + name, { method: 'POST', body: new Blob(R.b) }); return { ts: R.ts, ev: R.ev, log: R.log, sr: __OEVR.amb.ctx.sampleRate }; }"
GL = ['--autoplay-policy=user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']


class Web(V.Web):
    """녹음의 가운데부터 들려주려면 Range 요청에 답해야 한다(실제 사이트와 같다)"""
    def do_GET(self):
        h, f = self.headers.get('Range', ''), self.translate_path(self.path)
        if not h.startswith('bytes=') or not os.path.isfile(f):
            return super().do_GET()
        n = os.path.getsize(f); u, v = h[6:].split('-')[:2]; u = int(u or 0); v = min(int(v or n - 1), n - 1); self.send_response(206); self.send_header('Content-Type', self.guess_type(f)); self.send_header('Accept-Ranges', 'bytes'); self.send_header('Content-Range', 'bytes %d-%d/%d' % (u, v, n)); self.send_header('Content-Length', str(v - u + 1)); self.end_headers()
        with open(f, 'rb') as q:
            q.seek(u)
            try: self.wfile.write(q.read(v - u + 1))
            except (BrokenPipeError, ConnectionResetError): pass


def db(x): return 10 * np.log10(np.mean(np.square(x, dtype='f8')) + 1e-14)


def steps(x, sr, win=.1):
    """A 곡선을 입힌 0.1초 음량이 한 번에 커지고 작아지는 최댓값(dB)"""
    f = np.fft.rfftfreq(len(x), 1 / sr) ** 2; w = 1.2589 * 12194 ** 2 * f ** 2 / ((f + 20.6 ** 2) * np.sqrt((f + 107.7 ** 2) * (f + 737.9 ** 2)) * (f + 12194 ** 2))
    y = np.fft.irfft(np.fft.rfft(x, axis=0) * w[:, None], len(x), axis=0); n = int(sr * win); p = 10 * np.log10((y[:len(y) // n * n].reshape(-1, n, x.shape[1]) ** 2).mean((1, 2)) + 1e-12); d = np.diff(p)[5:-5]
    return float(d.max()), float(d.min())


def pull(z, sr):
    """덕킹이 0.1초에 바꾸는 크기의 최댓값(dB). 파도가 스스로 잦아드는 몫을 뺀, 사람이 만든 변화만 본다"""
    n = int(sr * .1); m = (z[:len(z) // n * n].reshape(-1, n, 4).astype('f8') ** 2); g = 10 * np.log10((m[:, :, :2].mean((1, 2)) + 1e-14) / (m[:, :, 2:].mean((1, 2)) + 1e-14)); return float(np.abs(np.diff(g)).max())


def clicks(x, sr):
    """딱 소리: 이웃한 표본의 꺾임이 둘레 20ms 의 평균보다 10배 넘게 튄 곳의 수, 가장 큰 배수"""
    d = np.abs(np.diff(x[:, 0].astype('f8'), 2)); n = int(sr * .02); m = d[:len(d) // n * n].reshape(-1, n); r = np.sqrt((m ** 2).mean(1)); base = np.maximum(np.minimum(np.r_[r[1:], r[-1]], np.r_[r[0], r[:-1]]), 1e-7); k = m.max(1) / base
    return int((k > 10).sum()), float(k.max())


async def scene(b, base, a):
    print('\n장면별 음량 (150초씩)'); p = await b.new_page(); await p.goto(base + '/__blank')
    for s in IDS:
        await p.evaluate(RENDER, [s, 150, 'r']); i, m, pk = V.lufs('r'); x = V.load('r')[SR * 3:]; up, dn = steps(x, SR); f = np.abs(np.fft.rfft(x[:, 0])) ** 2; hz = np.fft.rfftfreq(len(x), 1 / SR); mid = float(hz[np.searchsorted(np.cumsum(f) / f.sum(), .5)]); low = float(f[hz < 250].sum() / f.sum() * 100)
        DATA.setdefault(s, {}).update(lufs=i, peak=pk, mom=[min(m[20:]), max(m)], up=up, down=dn, mid=mid, low=low)
        say(abs(i + 24) <= .7 and pk <= -3 and up <= 3 and dn >= -3, KO[s], '%.1f LUFS, 최대 %.1f dBTP, 0.1초 변화 %+.1f / %+.1f dB, 힘의 절반이 %d Hz 아래, 250 Hz 아래 %d%%' % (i, pk, up, dn, mid, low))
    await p.close()


async def sleep(b, base, a):
    print('\n수면 타이머 (15분을 실제 길이로 만들어 잼)'); p = await b.new_page(); await p.goto(base + '/__blank')
    for s in IDS:
        mn, th = await p.evaluate(SLEEP, [s, 15, 's']); x = np.fromfile(os.path.join(V.TMP, 's'), dtype='<f4'); n = 80000; d = np.array([db(q) for q in x[:len(x) // n * n].reshape(-1, n)]); ref = d[2:60].mean(); mid, end, up = d[75] - ref, d[89] - ref, np.diff(d[60:90]).max()
        say(mn == 15 and not th and abs(mid + 30) < 4 and -63 < end < -54 and up < 2.5, KO[s], '10분 유지, 5분 동안 내려감: 가운데 %.1f dB, 끝 %.1f dB, 천둥 없음' % (mid, end)); DATA.setdefault(s, {})['sleep'] = [mid, end]
    await p.close()


async def page_(b, url, size, bad, touch=None, init=None):
    t = size[0] < 1000 if touch is None else touch; c = await b.new_context(viewport=dict(width=size[0], height=size[1]), has_touch=t, is_mobile=t); p = await c.new_page()
    p.on('pageerror', lambda e: bad.append('pageerror %s' % e)); p.on('console', lambda m: bad.append(m.text) if m.type == 'error' else None); p.on('response', lambda r: bad.append('%d %s' % (r.status, r.url)) if r.status >= 400 else None)
    if init:
        await p.add_init_script(init)
    await p.goto(url); await p.wait_for_function('window.__OEVR && __OEVR.ready', timeout=120000); return p


async def until(p, js, sec=60):
    await p.wait_for_function(js, timeout=sec * 1000)


async def grab(p):
    """받은 소리를 읽고, 시각으로 자르는 함수를 함께 돌려준다"""
    r = await p.evaluate(DUMP, 'live'); x = np.fromfile(os.path.join(V.TMP, 'live'), dtype='<f4').reshape(-1, 4); sr = r['sr']
    # 받기 시작할 때 몇 덩이가 비는 일이 있다. 끊김 없이 이어진 데부터 쓰고, 그 뒤에 빈 데가 있으면 재지 않는다
    ts = np.array(r['ts']); gap = np.where(np.abs(np.diff(ts) - 4096 / sr) > .002)[0]; k = int(gap[-1]) + 1 if len(gap) else 0; t0 = r['t0'] = float(ts[k]); x = x[k * 4096:]
    if t0 - ts[0] > 4: raise SystemExit('소리를 끊김 없이 받지 못했습니다(%.1f초에 빈 데)' % (t0 - ts[0]))
    return r, x, sr, lambda u, v: x[max(0, int((u - t0) * sr)):max(0, int((v - t0) * sr))]


def ducking(r, cut, t, e, sr):
    """나간 소리와 덕킹 앞 소리의 차이를 20ms 마다 재어 내려간 깊이, 내리고 돌아오는 시간을 본다. t 에 말하기 시작, e 에 끝"""
    z = cut(t - .5, e + 5.3); n = int(sr * .02); m = z[:len(z) // n * n].reshape(-1, n, 4).astype('f8'); g = 10 * np.log10(((m[:, :, :2] ** 2).mean((1, 2)) + 1e-14) / ((m[:, :, 2:] ** 2).mean((1, 2)) + 1e-14))
    a = int(np.argmax(g < -.2)); b = int(np.argmax(g < -9.8)); k = b + int(np.argmax(g[b:] > -9.8)); c = k + int(np.argmax(g[k:] > -.2))
    w = cut(t - 3, t - .5); return dict(depth=float(np.median(g[b:k])), attack=(b - a) * .02, release=(c - k) * .02, hold=float(g[b:k].max()), sec=(k - b) * .02, before=db(w[:, :2]), during=db(m[b:k, :, :2]))


async def live(b, base, a):
    for size in ((390, 844), (1440, 900)):
        print('\n장면 전환과 덕킹 %d×%d (실제로 나간 소리를 받아 잼)' % size); bad = []; p = await page_(b, base + '/vr/?q=low&lang=ko&scene=1', size, bad); hit = p.tap if size[0] < 1000 else p.click
        pre = await p.evaluate('[__OEVR.amb.on, __OEVR.amb.mix]'); await hit('#amb'); await until(p, "__OEVR.amb.state().context === 'running'"); await p.evaluate(TAP); await p.wait_for_timeout(5000); T = {}
        # 콜로세움은 녹음이 없다: 자막만 볼 때 내려가지 않는지 보고, 덕킹은 말하는 신호를 흉내 내어 잰다
        await hit('#say'); await p.wait_for_timeout(2500); flat = await p.evaluate('[__OEVR.narr.on, __OEVR.amb.mix.state().duckNowDb]'); await hit('#say'); await p.wait_for_timeout(600)
        t = await p.evaluate("(__mark('talk'), __OEVR.amb.mix.speech(true), __OEVR.amb.ctx.currentTime)"); await p.wait_for_timeout(8000); e = await p.evaluate("(__OEVR.amb.mix.speech(false), __OEVR.amb.ctx.currentTime)"); T['colosseum'] = (t, e); await p.wait_for_timeout(5000)
        for s in IDS[1:]:
            await p.evaluate("s => __mark('to ' + s)", s); await hit('#scenes [data-s=%s]' % s); await until(p, "__OEVR.ready && __OEVR.scene === '%s'" % s, 120); await p.wait_for_timeout(5000)
            await hit('#say'); await until(p, '__OEVR.narr.on && !__OEVR.narr.a.paused && __OEVR.narr.a.currentTime > 0', 20); await until(p, '!__OEVR.narr.on', 90); await p.wait_for_timeout(5500)
        # 해설 도중에 장면을 바꾼다
        await hit('#say'); await p.wait_for_timeout(3000); await p.evaluate("__mark('cut')"); await hit('#scenes [data-s=colosseum]'); await until(p, "__OEVR.ready && __OEVR.scene === 'colosseum'", 120); await p.wait_for_timeout(5000); stop = await p.evaluate('(__mark("off"), __OEVR.amb.ctx.currentTime)'); last = await p.evaluate('__OEVR.amb.state()'); await hit('#amb'); await p.wait_for_timeout(1500)
        r, x, sr, cut = await grab(p); off = await p.evaluate('__OEVR.amb.state().context'); L = r['log']
        for s in IDS[1:]:      # 해설이 시작하고 끝난 시각
            u = next(k for k, q in enumerate(L) if q[1] and q[2] == s); T[s] = (L[u][0], next(q[0] for q in L[u:] if not q[1]))
        for s in IDS:
            d = ducking(r, cut, *T[s], sr); DATA.setdefault(s, {})['duck%d' % size[0]] = d
            say(abs(d['depth'] + 10) <= .2 and .25 < d['attack'] < .65 and 2.5 < d['release'] < 3.5 and d['hold'] <= -9.7 and d['sec'] > 5, KO[s] + ' 덕킹' + (' (말하기 신호로 흉내)' if s == 'colosseum' else ''), '깊이 %.1f dB, 내려감 %.2f초, 돌아옴 %.1f초, %.1f초 내내 유지(가장 높을 때 %.1f dB)' % (d['depth'], d['attack'], d['release'], d['sec'], d['hold']))
        z = cut(r['t0'] + 1.5, stop); up, dn = steps(z[:, :2], sr); pu = pull(z, sr); n, k = clicks(z[:, :2], sr); tail = clicks(cut(stop - .5, stop + .75)[:, :2], sr)[0]; DATA['live%d' % size[0]] = dict(up=up, down=dn, clicks=n, crest=k, sec=len(z) / sr)
        say(up <= 4 and dn >= -5 and pu <= 2.5 and not n and not tail, '소리 급변', '%d초 동안(전환 3번, 덕킹 4번) 0.1초 변화 최대 %+.1f / %+.1f dB(덕킹 몫 %.1f dB), 딱 소리 %d회(꺾임 최대 %.1f배)' % (len(z) / sr, up, dn, pu, n, k))
        say(pre == [False, None] and flat[0] and abs(flat[1]) < .1 and last['levels'] == {'wind': 1} and not last['thunder'] and off == 'suspended', '켜고 끄기', '누르기 전 소리 준비 0, 자막만 볼 때 %.1f dB, 돌아온 콜로세움은 바람만, 끄면 쉼' % flat[1]); say(not bad, '콘솔 오류·4xx', ' / '.join(bad[:4]) or '0건'); await p.context.close()


HIDE = "h => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => h ? 'hidden' : 'visible' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }"
CHECK = """() => { const bad = [], q = s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length), B = e => e.getBoundingClientRect(), W = innerWidth; if (document.documentElement.scrollWidth > W) bad.push('가로 넘침'); const D = q('#dock button,#gear,#wm');
  D.forEach((a, i) => { const r = B(a); if (r.left < 0 || r.right > W + .5 || r.bottom > innerHeight) bad.push('화면 밖 ' + a.id); if (a.id !== 'wm' && (r.height < 44 || r.width < 36)) bad.push('누르는 자리 ' + a.textContent); D.slice(i + 1).forEach(b => { const s = B(b); if (r.left < s.right - .5 && s.left < r.right - .5 && r.top < s.bottom - .5 && s.top < r.bottom - .5) bad.push('겹침 ' + a.textContent + '/' + b.textContent); }); });
  q('#dock button span,#opts button,#opts small').forEach(e => { if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) bad.push('글자 잘림 ' + e.textContent); }); return bad; }"""


async def page(b, base, a):
    print('\n화면 5개국어 × 장면 3개, 한 번 눌러 켜기')
    for size in [tuple(map(int, q.split('x'))) for q in a.sizes.split(',')]:
        bad = []
        for l in ('ko', 'en', 'ja', 'zh-TW', 'zh-CN'):
            p = await page_(b, base + '/vr/?q=low&scene=1&lang=' + l, size, bad); hit = p.tap if size[0] < 1000 else p.click; await p.evaluate("document.querySelector('#gyro').hidden = innerWidth > 1000"); await hit('#amb'); await p.wait_for_timeout(1500)
            if await p.evaluate('__OEVR.amb.mix.loudness()') < -60: bad.append(l + ' 한 번 눌러도 소리 없음')
            for s in IDS:
                if s != 'colosseum': await hit('#scenes [data-s=%s]' % s); await until(p, "__OEVR.ready && __OEVR.scene === '%s'" % s, 120)
                bad += [l + ' ' + s + ' ' + q for q in await p.evaluate(CHECK)]
                if a.shots and l == 'ko': os.makedirs(a.shots, exist_ok=True); await p.wait_for_timeout(700); await p.screenshot(path=os.path.join(a.shots, '%d-%s.png' % (size[0], s)))
            await hit('#gear'); await p.wait_for_timeout(200); bad += [l + ' 설정 ' + q for q in await p.evaluate(CHECK)]
            if a.shots: await p.screenshot(path=os.path.join(a.shots, '%d-set-%s.png' % (size[0], l)))
            await p.context.close()
        say(not bad, '%d×%d' % size, ' / '.join(bad[:6]) or '넘침·잘림·겹침·콘솔 오류·4xx 0건')


async def away(b, base, a):
    print('\n화면 이탈'); bad = []; p = await page_(b, base + '/vr/?q=low&scene=2&lang=ko', (390, 844), bad); await p.tap('#amb'); await p.wait_for_timeout(2500); S = "(({ on, held, context }) => [on, held, context])(__OEVR.amb.state())"; await p.evaluate(HIDE, True); await p.wait_for_timeout(600); r1 = await p.evaluate(S); await p.evaluate(HIDE, False); await p.wait_for_timeout(1500); r2 = await p.evaluate(S); pressed = await p.get_attribute('#amb', 'aria-pressed'); await p.tap('#amb'); await p.wait_for_timeout(1500); r3 = await p.evaluate(S)
    say(r1 == r2 == [False, True, 'suspended'] and pressed == 'false' and r3 == [True, False, 'running'] and not bad, '화면 이탈', '벗어나면 멈추고, 돌아와도 멈춘 채, 한 번 누르면 이어짐 %s' % (bad or '')); await p.context.close()


QUEST = """(() => { const { XRDevice, metaQuest3 } = IWER, d = window.__q = new XRDevice(metaQuest3); d.installRuntime({ forceInstall: true }); d.stereoEnabled = true; d.position.set(0, 1.68, 0); d.controllers.right.position.set(.22, 1.3, -.25); d.controllers.left.position.set(-.22, 1.3, -.25); })()"""
# 조종기를 공간의 한 점으로 향하게 한다(발판 rig 안의 좌표로 바꿔 넣는다)
AIM = """([x, y, z]) => { const O = __OEVR, C = __q.controllers.right, p = O.rig.g.worldToLocal(O.rig.g.position.clone().set(x, y, z)), q = O.rig.g.quaternion.clone(), a = p.clone().set(C.position.x, C.position.y, C.position.z), d = p.sub(a).normalize(); q.setFromUnitVectors(a.set(0, 0, -1), d); C.quaternion.set(q.x, q.y, q.z, q.w); }"""
BTN = "([panel, id]) => { const P = __OEVR[panel], b = P.btn.find(q => q.id === id); if (!b) return null; P.m.updateMatrixWorld(true); return P.m.localToWorld(P.m.position.clone().set(((b.a + b.w / 2) / P.c.width - .5) * P.mm, (.5 - (b.b + b.h / 2) / P.c.height) * P.mm * P.c.height / P.c.width, 0)).toArray(); }"


async def quest(b, base, a):
    print('\n가상 Meta Quest 3 (iwer)'); bad = []; init = open(a.iwer, encoding='utf8').read() + ';' + QUEST; p = await page_(b, base + '/vr/?q=low&lang=ko&scene=1', (960, 600), bad, False, init); ev = p.evaluate; frames = lambda n: p.evaluate('n => new Promise(ok => { const s = __OEVR.renderer.info.render.frame; (function w() { __OEVR.renderer.info.render.frame - s >= n ? ok() : setTimeout(w, 10); })(); })', n)
    async def press(panel, k):
        await until(p, '__OEVR.%s.on && __OEVR.%s.btn.length' % (panel, panel)); q = await ev(BTN, [panel, k]); await ev(AIM, q); await frames(4); await ev("__q.controllers.right.updateButtonValue('trigger', 1)"); await frames(4); await ev("__q.controllers.right.updateButtonValue('trigger', 0)"); await frames(4)
    # 멀미 방지: 발판이 옮겨진 순간의 어둡기와 2D 카메라의 움직임을 적는다
    await ev("""() => { const O = __OEVR, W = window.__w = { place: [], turn: [], flat: [] }, r = O.rig, pl = r.place.bind(r), tu = r.turn.bind(r); r.place = (q, y) => { W.place.push(O.veil.u.fade.value); pl(q, y); }; r.turn = k => { W.turn.push(k * 180 / Math.PI); tu(k); }; }""")
    await p.click('#vr'); await p.wait_for_timeout(300); await p.click('#goVR'); await until(p, "__OEVR.mode === 'xr' && __OEVR.guide.on", 90); await frames(6)
    eye = await ev('__OEVR.rig.eye'); st0 = await ev('__OEVR.amb.state()'); flat = await ev('[...__OEVR.view.flatCam.matrixWorld.elements, ...__OEVR.view.pos.toArray()]'); await press('guide', 'begin'); await frames(10)
    say(abs(eye - 1.68) < .03 and not st0['on'], '들어가기', '안전 안내가 먼저, 눈높이 %.2f m(기기 1.68 m), 환경음은 꺼진 채' % eye)
    await press('menu', 'amb'); await until(p, "__OEVR.amb.state().context === 'running'", 20); on = await ev('__OEVR.amb.on'); await ev(TAP); await p.wait_for_timeout(4000)
    # 30도 Snap Turn: 스틱을 오래 밀어도 한 번만 돈다
    got = []
    for x in (1, -1):
        y0 = await ev('__OEVR.rig.headYaw()'); h0 = await ev('__OEVR.rig.head().toArray()'); vg = await ev("""async x => { let m = 0; const s = setInterval(() => { m = Math.max(m, __OEVR.veil.u.vig.value); }, 4); __q.controllers.right.updateAxes('thumbstick', x, 0); const f = __OEVR.renderer.info.render.frame; await new Promise(ok => (function w() { __OEVR.renderer.info.render.frame - f > 12 ? ok() : setTimeout(w, 5); })()); __q.controllers.right.updateAxes('thumbstick', 0, 0); clearInterval(s); return m; }""", x); await frames(4); y1 = await ev('__OEVR.rig.headYaw()'); h1 = await ev('__OEVR.rig.head().toArray()'); d = (y1 - y0) * 180 / np.pi; d = (d + 180) % 360 - 180; got.append((d, max(abs(u - v) for u, v in zip(h0, h1)), vg))
    say(abs(got[0][0] + 30) < .1 and abs(got[1][0] - 30) < .1 and all(g[1] < .002 and g[2] > .2 for g in got), '30° Snap Turn', '오른쪽 %.1f°, 왼쪽 %.1f°, 도는 동안 눈의 자리 %.1f mm 움직임, 시야 가림 %.2f' % (-got[0][0], got[1][0], max(g[1] for g in got) * 1000, min(g[2] for g in got)))
    # 페이드 텔레포트: 스틱을 앞으로 밀었다 놓는다
    await ev('__w.place.length = 0'); q = await ev("(() => { const p = __OEVR.pads().find(p => p.pad.id === 'rim'), s = p.s.getWorldPosition(p.g.position.clone()); s.y += p.s.scale.y * (.5 - p.s.center.y); return s.toArray(); })()"); h0 = await ev('__OEVR.rig.head().toArray()'); await ev(AIM, q); await frames(3); await ev("__q.controllers.right.updateAxes('thumbstick', 0, -1)"); await frames(6); await ev("__q.controllers.right.updateAxes('thumbstick', 0, 0)"); await p.wait_for_timeout(300); await until(p, '__OEVR.ready && __OEVR.veil.u.fade.value === 0', 30); h1 = await ev('__OEVR.rig.head().toArray()'); pl = await ev('__w.place'); dist = float(np.hypot(h1[0] - h0[0], h1[2] - h0[2]))
    say(pl == [1] and dist > 5, '페이드 텔레포트', '%.0f m 옮김, 옮긴 순간의 어둡기 %s(1 = 완전히 어두움), 미끄러지는 이동 0회' % (dist, pl))
    rows = []
    for s in IDS[1:] + IDS[:1]:
        await ev('__w.place.length = 0'); await p.wait_for_timeout(600); await press('menu', 'scene:' + s); await until(p, "__OEVR.ready && __OEVR.scene === '%s' && __OEVR.veil.u.fade.value === 0" % s, 180); await p.wait_for_timeout(3500); m = await ev('__OEVR.amb.state()'); dark = await ev('__w.place'); await press('menu', 'say'); await p.wait_for_timeout(3000); d = await ev('[__OEVR.amb.mix.state().duckNowDb, __OEVR.narr.on, !!__OEVR.narr.voice, __OEVR.narr.a.currentTime]'); cam = await ev("[__OEVR.view.flatCam.parent === __OEVR.rig.g, __OEVR.rig.vrCam.parent === __OEVR.rig.g]")
        if a.shots: os.makedirs(a.shots, exist_ok=True); await p.screenshot(path=os.path.join(a.shots, 'quest-%s.png' % s))
        rows.append((s, m, dark, d)); await until(p, '!__OEVR.narr.on || !__OEVR.narr.voice', 90)
        if await ev('__OEVR.narr.on'): await press('menu', 'say')
        want = {'colosseum': ({'wind': 1}, False, 0), 'normandy': ({'waves': 1}, True, -10), 'stardust': ({'space': 1}, False, -10)}[s]
        say(m['levels'] == want[0] and m['thunder'] == want[1] and m['on'] and dark == [1] and d[1] and abs(d[0] - want[2]) < .2 and cam == [False, True], 'VR 안에서 ' + KO[s], '환경음 %s%s, 해설 중 %.1f dB%s, 옮긴 순간의 어둡기 %s' % (list(m['levels'])[0], ' + 먼 천둥' if m['thunder'] else '', d[0], '' if d[2] else '(녹음 없음, 자막만)', dark)); await p.wait_for_timeout(3500)
    end = await ev('__OEVR.amb.ctx.currentTime'); r, x, sr, cut = await grab(p); z = cut(r['t0'] + 1.5, end - .2); up, dn = steps(z[:, :2], sr); n, k = clicks(z[:, :2], sr); DATA['quest'] = dict(up=up, down=dn, clicks=n, sec=len(z) / sr); say(up <= 4 and dn >= -4 and not n, 'VR 소리 급변', '%d초 동안 0.1초 변화 최대 %+.1f / %+.1f dB, 딱 소리 %d회' % (len(z) / sr, up, dn, n))
    # 카메라 분리: 헤드셋을 움직여도 2D 카메라는 그대로, vrCam 의 자리는 기기 값 그대로
    await ev("__q.position.set(.3, 1.5, -.2)"); await frames(4); c = await ev('__OEVR.rig.vrCam.position.toArray()'); f2 = await ev('[...__OEVR.view.flatCam.matrixWorld.elements, ...__OEVR.view.pos.toArray()]'); same = max(abs(u - v) for u, v in zip(flat, f2)); off = max(abs(u - v) for u, v in zip(c, (.3, 1.5, -.2)))
    say(same < 1e-6 and off < .04, '카메라 분리', '2D 카메라 움직임 %.0f, VR 카메라와 기기 자리의 차이 %.0f mm(두 눈 사이 간격 안쪽)' % (same, off * 1000)); turns = await ev('__w.turn'); say(all(abs(abs(t) - 30) < .01 for t in turns), '회전', '모두 30°씩 %d번, 부드러운 회전 0번' % len(turns))
    await press('menu', 'exit'); await until(p, "__OEVR.mode === 'flat'", 30); say(await ev('__OEVR.amb.on') and on, '나오기', '일반 화면으로 돌아와도 환경음이 이어짐'); say(not bad, '콘솔 오류·4xx', ' / '.join(bad[:4]) or '0건'); await p.context.close()


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--iwer', default='node_modules/iwer/build/iwer.js'); ap.add_argument('--chrome', default=shutil.which('google-chrome')); ap.add_argument('--only', default=''); ap.add_argument('--shots'); ap.add_argument('--json'); ap.add_argument('--sizes', default='390x844,844x390,1440x900'); a = ap.parse_args()
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Web, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start(); base = 'http://127.0.0.1:%d' % srv.server_port
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path=a.chrome, args=GL)
        for k, f in (('scene', scene), ('sleep', sleep), ('live', live), ('quest', quest), ('page', page), ('away', away)):
            if not a.only or k in a.only.split(','):
                await f(b, base, a)
        await b.close()
    if a.json: json.dump(DATA, open(a.json, 'w'), ensure_ascii=False, indent=1)
    bad = [n for ok, n in V.OUT if not ok]; print('\n%d개 가운데 실패 %d개 %s' % (len(V.OUT), len(bad), bad or '')); shutil.rmtree(V.TMP, ignore_errors=True); sys.exit(1 if bad else 0)

if __name__ == '__main__':
    asyncio.run(main())
