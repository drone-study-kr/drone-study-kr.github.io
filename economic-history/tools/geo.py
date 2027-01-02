"""경로 계산과 검사가 함께 쓰는 것: 나라 그림(땅 = 0 이 아님), 대권, 운하와 좁은 물길"""
import math, os
import numpy as np
from PIL import Image
W, HH = 4096, 2048
# 그림의 한 칸(약 10km)보다 좁아 뭍과 나뉘지 않는 물길. 운하는 canal 에 적은 길만 지난다
# 차례로 싱가포르 해협, 지브롤터 해협, 말라카 해협의 가장 좁은 곳, 호르무즈 해협의 무산담곶 앞, 수에즈만의 북쪽 끝
NARROW = [(103.25, 1.05, 104.4, 1.35), (-5.75, 35.85, -5.25, 36.05), (100.9, 2.3, 101.6, 2.9), (56.2, 26.3, 56.5, 26.65), (32.5, 29.4, 32.75, 29.7)]
CANAL = {'suez': (32.2, 29.7, 32.75, 31.42), 'panama': (-80.1, 8.75, -79.4, 9.5)}
def load_land(root):
    return np.array(Image.open(os.path.join(root, 'one-earth/tex/country-id.png')).convert('RGB'))[:, :, 0]
def open_box(canal): return NARROW + [CANAL[c] for c in canal]
def vec(p): a, b = math.radians(p[0]), math.radians(p[1]); return math.cos(b) * math.cos(a), math.cos(b) * math.sin(a), math.sin(b)
def ll(v): n = math.sqrt(sum(x * x for x in v)); return math.degrees(math.atan2(v[1], v[0])), math.degrees(math.asin(v[2] / n))
def km(a, b): return 6371 * math.acos(max(-1, min(1, sum(x * y for x, y in zip(vec(a), vec(b))))))
def gc(a, b, step=5):
    """화면과 똑같이 두 점을 공 위의 가장 짧은 길로 잇는다. step = km"""
    u, v = vec(a), vec(b); n = max(1, math.ceil(km(a, b) / step)); return [ll([x + (y - x) * i / n for x, y in zip(u, v)]) for i in range(n + 1)]
def inside(p, b): return b[0] <= p[0] <= b[2] and b[1] <= p[1] <= b[3]
def land_at(land, p, canal=()):
    if any(inside(p, b) for b in open_box(canal)): return False
    return bool(land[min(HH - 1, max(0, int((90 - p[1]) / 180 * HH))), int((p[0] + 180) / 360 * W) % W])
def length(P): return sum(km(a, b) for a, b in zip(P, P[1:]))
