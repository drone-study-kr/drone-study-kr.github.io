#!/usr/bin/env python3
"""One Earth 박물관의 지구본 그림을 굽는다. 저장소 맨 위에서: python3 one-earth/tools/bake_globe.py
입력은 assets/earth-tiles/(근접 타일 128장, scripts/bake_earth_tiles.py 가 만든 것) 하나다.
  one-earth/tex/earth-4k.webp · earth-2k.webp   위성 그림
  one-earth/tex/masks.webp                      위에서부터 능선 음영(회색 128 = 평지) · 강과 호수(흰색 = 물) · 땅(흰색, country-id.png 에서 만든다. 먼저 bake_country_id.py 를 돌린다)
가까이 가면 화면이 같은 타일을 그때 받아 8K 로 덧그린다(globe.js 의 patch)."""
import os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = os.path.join(ROOT, 'one-earth/tex'); S = 512
A = Image.new('RGB', (8192, 4096)); B = Image.new('L', (8192, 4096)); C = Image.new('L', (8192, 4096))
for x in range(16):
    for y in range(8):
        t = Image.open(os.path.join(ROOT, 'assets/earth-tiles/%d-%d.webp' % (x, y))).convert('RGB')
        for im, i in ((A, 0), (B, 1), (C, 2)):
            im.paste(t.crop((0, S * i, S, S * i + S)).convert(im.mode), (x * S, y * S))
A.resize((4096, 2048), Image.LANCZOS).save(OUT + '/earth-4k.webp', quality=84, method=6)
A.resize((2048, 1024), Image.LANCZOS).save(OUT + '/earth-2k.webp', quality=84, method=6)
D = Image.open(OUT + '/country-id.png').point(lambda v: 255 if v else 0)
G = Image.new('L', (2048, 3072))
for n, im in enumerate((B, C, D)): G.paste(im.resize((2048, 1024), Image.LANCZOS), (0, 1024 * n))
G.save(OUT + '/masks.webp', quality=84, method=6)
for f in sorted(os.listdir(OUT)): print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
