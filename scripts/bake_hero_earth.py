#!/usr/bin/env python3
"""홈 히어로의 One Earth 지구 그림 assets/hero-one-earth-map.webp 를 굽는다.

One Earth 박물관(커밋 da008c8c)의 지구본 색 '세계사'(one-earth/globe.js 의 uAtlas)와 같은 재료, 같은 식이다:
갈색 대륙 + 산맥 음영 + 나라마다 옅은 영토색 + 대륙붕이 보이는 남색 바다 + 상아색 해안선.
빛, 대기, 별은 굽지 않고 index.html 의 usan-hero-show-js 셰이더가 그린다.

  mkdir -p /tmp/oe && for f in tex/earth-4k.webp tex/masks.webp tex/country-id.png data/world.json; do git show da008c8c:one-earth/$f > /tmp/oe/$(basename $f); done
  python3 scripts/bake_hero_earth.py /tmp/oe

그림의 값 = (선형 반사율 / SCALE) ^ (1/2.2). SCALE 을 바꾸면 셰이더의 .42 도 함께 바꾼다.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS = None
SRC, OUT, SCALE = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/hero-one-earth-map.webp'), .42
W, H = 4096, 2048
im = lambda f: Image.open(os.path.join(SRC, f))
mix = lambda a, b, k: a + (b - a) * k
def smooth(a, b, v): v = np.clip((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v)
V = lambda *c: np.array(c, np.float32)

al = (np.asarray(im('earth-4k.webp').convert('RGB'), np.float32) / 255) ** 2.2
g = np.sqrt(al @ V(.3, .59, .11))[..., None]
m = im('masks.webp').convert('RGB').getchannel(0); h3 = m.height // 3
re, wa, la = [np.asarray(m.crop((0, h3 * i, m.width, h3 * (i + 1))).resize((W, H), Image.BICUBIC), np.float32)[..., None] / 255 for i in range(3)]
re = (re - .5) * 2
ids = np.asarray(im('country-id.png').convert('L'))

# 나라마다의 영토색: globe.js 와 같은 차례로 일곱 색을 나눈다(이웃한 나라는 서로 다른 색)
wd = json.load(open(os.path.join(SRC, 'world.json'))); IDS = [c[0] for c in wd['c']]; NUM = {c: i + 1 for i, c in enumerate(IDS)}
own = [[] for _ in wd['arcs']]
for n, c in enumerate(wd['c']):
    for p in c[1]:
        for r in p:
            for i in r:
                o = own[~i if i < 0 else i]
                if n not in o: o.append(n)
near = {}
for o in own:
    for a in o:
        for b in o:
            if a != b: near.setdefault(IDS[a], {})[IDS[b]] = 1
lin = lambda h: [(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))]
C7 = [lin(h) for h in ('#8a5f1c', '#7a3a22', '#35506e', '#5b4375', '#2f6360', '#4d6338', '#77382f')]
got, lut = {}, np.zeros((256, 4), np.float32)
for cid in sorted(IDS, key=lambda c: (-len(near.get(c, {})), c)):
    if cid not in got:
        bad = {got[q] for q in near.get(cid, {}) if q in got}; k = (ord(cid[0]) * 7 + ord(cid[1]) * 3) % 7; t = 0
        while k in bad and t < 7: k = (k + 1) % 7; t += 1
        got[cid] = k
    if cid != 'AQ': lut[NUM[cid]] = C7[got[cid]] + [1]
te = lut[ids]; ta, tc = te[..., 3:], te[..., :3]

land = V(.0330, .0285, .0215) * (.72 + 1.05 * g)
land = mix(land, land * .42 + mix((tc @ V(.3, .59, .11))[..., None], tc, .86) * (.17 + .27 * g), ta * .84)
land = land * np.clip(1 + re * 2.5, .30, 2.3)
land = mix(land, V(.030, .085, .135), wa * .85)
sea = mix(V(.0042, .0092, .0190), V(.0080, .0270, .0460), smooth(.02, .26, g))
alb = mix(sea, land, la)

# 국경은 옅게, 해안선은 상아색으로 또렷하게. 극 가까이에서 굵어지지 않게 남북 84도까지만 긋는다
def draw(pick, width):
    a = Image.new('L', (W, H)); d = ImageDraw.Draw(a); s, t = wd['transform']['scale'], wd['transform']['translate']
    for arc, o in zip(wd['arcs'], own):
        if not pick(len(o)): continue
        x = y = 0; P = []
        for p in arc: x += p[0]; y += p[1]; P.append(((x * s[0] + t[0] + 180) / 360 * W, (90 - y * s[1] - t[1]) / 180 * H))
        for p, q in zip(P, P[1:]):
            if abs(p[0] - q[0]) < W / 2 and min(p[1], q[1]) > H / 30 and max(p[1], q[1]) < H * 29 / 30 and not (min(p[0], q[0]) < 1 and abs(p[0] - q[0]) < .5 or max(p[0], q[0]) > W - 1 and abs(p[0] - q[0]) < .5): d.line((p, q), fill=255, width=width)
    return np.asarray(a, np.float32)[..., None] / 255
alb = mix(alb, V(.30, .245, .155), draw(lambda n: n > 1, 2) * .26)
alb = mix(alb, V(.36, .315, .225), draw(lambda n: n == 1, 3) * .62)

alb = alb.reshape(H // 2, 2, W // 2, 2, 3).mean((1, 3))      # 선형에서 절반으로 줄인다
Image.fromarray((np.clip(alb / SCALE, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)).save(OUT, quality=84, method=6)
print(os.path.relpath(OUT), os.path.getsize(OUT))
