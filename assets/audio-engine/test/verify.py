#!/usr/bin/env python3
"""usn-audio-mixer 실측 검사. 크롬으로 소리를 직접 만들어 ffmpeg(EBU R128)로 잰다.

  python3 assets/audio-engine/test/verify.py               전체 검사(약 5분). 하나라도 어긋나면 종료 코드 1
  python3 assets/audio-engine/test/verify.py --calibrate   음색을 고친 뒤 새 TRIM 값을 잰다
  옵션: --chrome 경로, --wav 폴더(들어 볼 WAV 저장), --shots 폴더(화면 저장), --only loud,duck,…
"""
import argparse, asyncio, functools, http.server, json, math, os, re, shutil, struct, subprocess, sys, tempfile, threading
import numpy as np
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
DEMO = '/assets/audio-engine/demo.html'
SCENES = ['waves', 'storm', 'wind', 'desert', 'rain', 'deepsea', 'space', 'campfire']
SR, SEC = 48000, 150
TMP = tempfile.mkdtemp(prefix='usn-audio-')
OUT = []


def say(ok, name, note=''):
    OUT.append((ok, name))
    print(('  통과  ' if ok else '  실패  ') + name + ('  ' + note if note else ''), flush=True)


class Web(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript'}

    def log_message(self, *a):
        pass

    def do_GET(self):
        if self.path == '/__blank':
            b = b'<!doctype html><meta charset=utf-8><script src="/assets/audio-engine/usn-audio-mixer.js"></script>'
            self.send_response(200); self.send_header('Content-Type', 'text/html'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        else:
            super().do_GET()

    def do_POST(self):
        n = int(self.headers['Content-Length'])
        with open(os.path.join(TMP, os.path.basename(self.path)), 'wb') as f:
            while n:
                b = self.rfile.read(min(n, 1 << 20)); f.write(b); n -= len(b)
        self.send_response(204); self.end_headers()


RENDER = """async ([id, mode, sec, sr, name]) => {
  const c = new OfflineAudioContext(2, sec * sr, sr), m = UsnAudioMixer.create({ context: c }), t0 = performance.now();
  if (mode === 'night') m.night(id); else m.play(id);
  m.gate.to(1, 0.02, 0); for (const k in m.live) m.live[k].r.to(1, 0.02, 0);
  const t1 = performance.now(), b = await c.startRendering(), t2 = performance.now(), L = b.getChannelData(0), R = b.getChannelData(1), x = new Float32Array(L.length * 2);
  for (let i = 0; i < L.length; i++) { x[2 * i] = L[i]; x[2 * i + 1] = R[i]; }
  await fetch('/' + name, { method: 'POST', body: x });
  return { make: t1 - t0, speed: sec * 1000 / (t2 - t1) };
}"""


def load(name):
    return np.fromfile(os.path.join(TMP, name), dtype='<f4').reshape(-1, 2)


def lufs(name, sr=SR, mono=False):
    """(통합 음량, 순간 음량 400ms 목록, 최대 피크 dBTP)"""
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(sr), '-ac', '1' if mono else '2', '-i', os.path.join(TMP, name), '-af', 'ebur128=peak=true:framelog=info', '-f', 'null', '-'], capture_output=True, text=True).stderr
    mom = [float(x) for x in re.findall(r' M:\s*(-?[\d.]+)', r)][5:]
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]), mom, float(re.findall(r'Peak:\s+(-?[\d.]+|-inf) dBFS', r)[-1])


def onset(x, sr=SR, win=0.1):
    """귀의 감도(A 곡선)를 입힌 뒤 0.1초 사이에 커지는 정도의 최댓값(dB). 돌발음이 있으면 크게 나온다"""
    f = np.fft.rfftfreq(len(x), 1 / sr) ** 2; w = 1.2589 * 12194 ** 2 * f ** 2 / ((f + 20.6 ** 2) * np.sqrt((f + 107.7 ** 2) * (f + 737.9 ** 2)) * (f + 12194 ** 2))
    x = np.fft.irfft(np.fft.rfft(x, axis=0) * w[:, None], len(x), axis=0); n = int(sr * win); p = (x[:len(x) // n * n].reshape(-1, n, 2) ** 2).mean((1, 2)) + 1e-12
    return float(np.max(np.diff(10 * np.log10(p))[10:]))


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--calibrate', action='store_true'); ap.add_argument('--chrome', default=shutil.which('google-chrome')); ap.add_argument('--wav'); ap.add_argument('--shots'); ap.add_argument('--only', default='')
    a = ap.parse_args(); want = lambda k: not a.only or k in a.only.split(',')
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Web, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = 'http://127.0.0.1:%d' % srv.server_port
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path=a.chrome, args=['--autoplay-policy=user-gesture-required'])
        if a.calibrate or want('loud'):
            await loud(b, base, a)
        if not a.calibrate:
            import live
            for k in ('sleep', 'duck', 'guard', 'away', 'page'):
                if want(k):
                    await getattr(live, k)(b, base, a, sys.modules[__name__])
        await b.close()
    bad = [n for ok, n in OUT if not ok]
    if OUT:
        print('\n%d개 가운데 실패 %d개' % (len(OUT), len(bad)))
    shutil.rmtree(TMP, ignore_errors=True)
    sys.exit(1 if bad else 0)


async def loud(b, base, a):
    print('음량 · 돌발음 (장면마다 %d초)' % SEC)
    p = await b.new_page(); await p.goto(base + '/__blank'); trim = {}
    old = await p.evaluate('UsnAudioMixer.TRIM')
    for s in SCENES:
        for j, mode in enumerate(('standard', 'night')):
            f = '%s-%s' % (s, mode); r = await p.evaluate(RENDER, [s, mode, SEC, SR, f]); i, m, pk = lufs(f); x = load(f); on = onset(x)
            trim.setdefault(s, []).append(round(old[s][j] - 24 - i, 1)); top = max(m) - i; lo = min(m) - i
            spec = np.abs(np.fft.rfft(x[SR * 5:SR * 65, 0])) ** 2; hz = np.fft.rfftfreq(SR * 60, 1 / SR); hi = 10 * math.log10(spec[hz > 2000].sum() / spec.sum() + 1e-12); ph = 10 * math.log10(spec[hz > 250].sum() / spec.sum())
            info = '%6.1f LUFS  순간 %+.1f/%+.1f  0.1초 변화 %+.1f dB  피크 %.1f dBTP  2kHz 위 %.0f dB  250Hz 위 %.0f dB  만들기 %d ms  %d배속' % (i, top, lo, on, pk, hi, ph, r['make'], r['speed'])
            if a.wav:
                os.makedirs(a.wav, exist_ok=True); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', os.path.join(TMP, f), os.path.join(a.wav, f + '.wav')])
            if a.calibrate:
                print('%-18s %s' % (f, info), flush=True)
            elif mode == 'night':
                say(abs(i + 24) <= .5 and top <= (4.5 if s == 'waves' else 3) and on <= 3 and hi <= (-12 if s == 'waves' else -25), f, info)      # 파도는 천천히 부풀어야 파도로 들린다. 갑자기 커지는지는 0.1초 변화가 본다
            else:
                say(abs(i + 24) <= .5 and pk <= -3, f, info)
            os.remove(os.path.join(TMP, f))
    if a.calibrate:
        print('\n  var TRIM = { ' + ', '.join('%s: [%s, %s]' % (k, *v) for k, v in trim.items()) + ' };')
    await p.close()


if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    asyncio.run(main())
