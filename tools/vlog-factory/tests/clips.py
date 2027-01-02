# -*- coding: utf-8 -*-
"""시험용 합성 클립. 실제 촬영본, 실제 사람 얼굴, 남의 음악은 쓰지 않는다. 얼굴은 도형으로 그린 것이다."""
import subprocess

import cv2
import numpy as np

from engine.color import read_cube, apply_cube
from engine.media import ff, must, tool

RATE = 48000


def face(r):
    """그려 만든 얼굴(BGR)과 오려 낼 모양"""
    n = int(r * 2.6); im = np.full((n, n, 3), 128, np.uint8); m = np.zeros((n, n), np.uint8); cx, cy = n // 2, int(n * .48); e = lambda x, y, a, b, c, s=0, f=360, t=-1: cv2.ellipse(im, (int(x), int(y)), (max(1, int(a)), max(1, int(b))), 0, s, f, c, t)
    e(cx, cy - r * .15, r * .95, r * 1.2, (30, 35, 50)); cv2.ellipse(m, (cx, int(cy - r * .15)), (int(r * .95), int(r * 1.2)), 0, 0, 360, 255, -1); e(cx, cy, r * .78, r * 1.08, (150, 185, 225)); cv2.ellipse(m, (cx, cy), (int(r * .78), int(r * 1.08)), 0, 0, 360, 255, -1); e(cx, cy - r * .85, r * .8, r * .45, (30, 35, 50), 180)
    for s in (-1, 1): x, y = cx + s * r * .32, cy - r * .1; e(x, y, r * .15, r * .08, (245, 245, 245)); cv2.circle(im, (int(x), int(y)), max(1, int(r * .075)), (30, 40, 60), -1); e(x, y - r * .17, r * .2, r * .06, (40, 45, 60), 180, 360, max(1, int(r * .05)))
    cv2.line(im, (cx, cy), (int(cx - r * .08), int(cy + r * .33)), (115, 150, 195), max(1, int(r * .05))); e(cx, cy + r * .34, r * .14, r * .06, (110, 140, 185), 0, 180, max(1, int(r * .04))); e(cx, cy + r * .6, r * .28, r * .09, (95, 95, 190)); return cv2.GaussianBlur(im, (0, 0), max(.6, r * .03)), m


def scene(W, H, seed, food=False):
    """옆으로 미끄러지며 볼 넓은 그림(BGR). 산 능선이나 음식 접시"""
    g = np.random.default_rng(seed); w = W + 900; y = np.linspace(0, 1, H)[:, None, None]
    if food:
        im = (np.array([70, 95, 120]) * (1 - y) + np.array([45, 62, 85]) * y) * np.ones((H, w, 1)); im = im.astype(np.uint8)
        for i in range(0, w, 130): cv2.line(im, (i, 0), (i + 60, H), (52, 74, 100), 3)
        for cx in range(W // 2, w, W): R = int(min(W, H) * .36); cv2.circle(im, (cx, H // 2), R, (225, 228, 230), -1, cv2.LINE_AA); cv2.circle(im, (cx, H // 2), int(R * .8), (70, 165, 215), -1, cv2.LINE_AA); [cv2.circle(im, (int(cx + R * .66 * g.uniform(-1, 1)), int(H / 2 + R * .6 * g.uniform(-1, 1))), int(g.uniform(6, 24)), tuple(int(v) for v in g.choice([[60, 120, 190], [50, 140, 70], [90, 190, 235]])), -1, cv2.LINE_AA) for _ in range(60)]
    else:
        im = ((np.array([215, 175, 130]) * (1 - y) + np.array([225, 215, 205]) * y) * np.ones((H, w, 1))).astype(np.uint8); x = np.arange(w)
        for k, c in enumerate(((170, 145, 120), (125, 110, 85), (70, 85, 55), (40, 62, 42))):
            h = H * (.38 + .15 * k) + sum(H * .06 / (j + 1) * np.sin(x / (170 / (j + 1)) * g.uniform(.6, 1.4) + g.uniform(0, 6)) for j in range(5)); cv2.fillPoly(im, [np.concatenate([np.stack([x, h], 1), [[w, H], [0, H]]]).astype(np.int32)], c)
    n = cv2.GaussianBlur(g.normal(0, 30, (H, w, 1)).astype(np.float32), (0, 0), 2.2); return np.clip(im + (n[..., None] if n.ndim == 2 else n) * (1.6 if not food else 1), 0, 255).astype(np.uint8)


def voice(sec, seed, level=-20, rumble=.02, hiss=.002, gaps=True):
    """말소리를 닮은 소리 + 바람 울림(38Hz) + 쉭쉭거리는 잡음"""
    g = np.random.default_rng(seed); n = int(sec * RATE); t = np.arange(n) / RATE; o = np.zeros(n); p = .15
    while p < sec - .3:
        d = g.uniform(.11, .26); a, b = int(p * RATE), int(min(sec, p + d) * RATE); u = t[a:b] - t[a]; f = g.uniform(115, 210); F = g.uniform(400, 2400, 2); s = sum(np.sin(2 * np.pi * f * k * u + k) * (.02 + sum(np.exp(-((f * k - q) / 260) ** 2) for q in F)) for k in range(1, 22)); o[a:b] += s * np.sin(np.pi * u / d) ** .6; p += d + (g.uniform(.3, .6) if gaps and g.random() < .14 else g.uniform(.02, .09))
    o *= 10 ** (level / 20) * 3.2 / (np.sqrt((o ** 2).mean()) + 1e-9) / 3; return np.stack([o + rumble * np.sin(2 * np.pi * 38 * t) + g.normal(0, hiss, n), o * .94 + rumble * np.sin(2 * np.pi * 38 * t + .4) + g.normal(0, hiss, n)], 1).astype(np.float32)


def stream(sec, seed, level=-26):
    g = np.random.default_rng(seed); n = int(sec * RATE); x = np.stack([np.convolve(g.normal(0, 1, n), np.ones(9) / 9, 'same') * (1 + .5 * np.sin(np.arange(n) / RATE * 2.1 + k)) for k in (0, 1)], 1); return (x / np.sqrt((x ** 2).mean()) * 10 ** (level / 20)).astype(np.float32)


def music(path, sec=18, seed=3):
    n = int(sec * RATE); t = np.arange(n) / RATE; o = np.zeros(n)
    for i in range(int(sec / .45)):
        f = 220 * 2 ** ([0, 4, 7, 11, 12, 7, 4, 2][i % 8] / 12 + (i // 8 % 3 - 1) * 5 / 12); a = int(i * .45 * RATE); u = t[:n - a]; o[a:] += sum(np.sin(2 * np.pi * f * k * u) / k ** 1.6 for k in (1, 2, 3)) * np.exp(-u * 3.2)
    x = (o / np.abs(o).max() * .5).astype(np.float32); must(ff(['-v', 'error', '-f', 'f32le', '-ar', RATE, '-ac', 1, '-i', '-', '-ac', 2, '-b:a', '192k', path], input=x.tobytes()), '시험 음악')


def to_log(cube):
    """변환 LUT 를 거꾸로 따라가 로그 화면값을 만든다(회색 축 기준, 0~255 → 0~1023)"""
    g = np.linspace(0, 1, 2048, dtype=np.float32); y = apply_cube(np.repeat(g[:, None], 3, 1), read_cube(str(cube))).mean(1); return np.interp(np.linspace(0, 1, 256), np.maximum.accumulate(y), g)


def test_cube(path, n=33):
    """공식 LUT 가 없을 때 쓰는 시험용 변환표. 실제 촬영본에는 쓰지 않는다"""
    g = np.linspace(0, 1, n); c = np.clip((g - .1) / .62, 0, 1); c = c ** 1.5 * (1 - .15 * c) / .85; B, G, R = np.meshgrid(c, c, c, indexing='ij'); x = np.stack([R, G, B], -1).reshape(-1, 3); y = x @ [.2126, .7152, .0722]; x = np.clip(y[:, None] + (x - y[:, None]) * 1.35, 0, 1); path.write_text('# test only\nLUT_3D_SIZE %d\n' % n + '\n'.join('%.6f %.6f %.6f' % tuple(v) for v in x) + '\n', 'ascii')


def make(path, sec, W, H, seed, fps=30, food=False, log=None, people=0, audio=None, black=None, flash=False, vfr=False, extra=()):
    """영상 하나. log: 로그로 바꿀 변환표, people: 그려 넣을 얼굴 수, black: 검게 만들 (시작, 끝)초"""
    im = scene(W, H, seed, food); N = int(round(sec * fps)); L = to_log(log) if log else None; A = voice(sec, seed) if audio is None else audio; wav = path.with_suffix('.f32')
    if flash:
        A = np.zeros((int(sec * RATE), 2), np.float32); b = np.sin(2 * np.pi * 1000 * np.arange(RATE // 20) / RATE)[:, None] * .5
        for s in range(1, int(sec)): A[s * RATE:s * RATE + len(b)] = b
    fx = [(face(r), r) for r in [int(min(W, H) * k) for k in (.13, .09, .06)][:people]]; inp = []
    if A is not False: A.tofile(wav); inp = ['-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', str(wav)]
    cod = ['-c:v', 'libx265', '-preset', 'ultrafast', '-crf', '14', '-pix_fmt', 'yuv420p10le', '-x265-params', 'log-level=none', '-tag:v', 'hvc1'] if log else ['-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '14', '-pix_fmt', 'yuv420p']
    p = subprocess.Popen([tool('ffmpeg'), '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr48le' if log else 'bgr24', '-s', f'{W}x{H}', '-r', str(fps), '-i', '-', *inp, '-map', '0:v', *(['-map', '1:a', '-c:a', 'aac', '-b:a', '256k'] if inp else []), '-vf', ("setpts='PTS+if(mod(N,3),0,0.4)/(FR*TB)'," if vfr else '') + 'scale=out_color_matrix=bt709:out_range=tv', *(['-fps_mode', 'vfr'] if vfr else []), *cod, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', *extra, str(path)], stdin=subprocess.PIPE)
    step = 840 / max(N, 1)
    for n in range(N):
        t = n / fps; x = int(n * min(step, 180 / fps)); f = im[:, x:x + W].copy()
        for k, ((pic, m), r) in enumerate(fx): h = pic.shape[0]; cx = int(W * (.3 + .25 * k) + W * .12 * np.sin(t * .9 + k)); cy = int(H * (.35 + .1 * k) + H * .03 * np.sin(t * 1.7 + k)); a, b = max(0, cy - h // 2), max(0, cx - h // 2); q = f[a:a + h, b:b + h]; q[m[:q.shape[0], :q.shape[1]] > 0] = pic[:q.shape[0], :q.shape[1]][m[:q.shape[0], :q.shape[1]] > 0]
        cv2.circle(f, (int(W * (.5 + .38 * np.sin(t * 1.3 + seed))), int(H * (.78 + .1 * np.cos(t * 2.1)))), int(min(W, H) * .035), (70, 120, 240), -1, cv2.LINE_AA)
        if flash: f[:] = 245 if (t + 1e-6) % 1 < .05 and t >= .99 else (f // 3)
        if black and black[0] <= t < black[1]: f[:] = 0
        p.stdin.write((np.round(L[f] * 65535).astype('<u2') if log else f).tobytes())
    p.stdin.close(); p.wait(); wav.unlink(missing_ok=True); assert p.returncode == 0, path; return path
