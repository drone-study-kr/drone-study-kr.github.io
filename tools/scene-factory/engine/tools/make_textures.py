#!/usr/bin/env python3
"""무늬 모으기 (개발자용 · 한 번만): 저장소의 PBR 무늬를 읽어 공장 전용 크기로 다시 저장한다. 원본은 고치지 않는다.
   python3 tools/scene-factory/engine/tools/make_textures.py
   c0~c15 = 색(가운데 밝기 0.5 로 맞춤) · n0~n15 = 법선 x · y + 거칠기 · sky-* = 하늘 파노라마 · ripple/foam = 바다 · sand = 모래 결 · earth-* = 지구"""
import base64, io, re
from pathlib import Path
import numpy as np
from PIL import Image
F = Path(__file__).resolve().parents[2]; R = F.parents[1]; O = F / 'assets/tex'; O.mkdir(parents=True, exist_ok=True)
def save(im, n, q=78): im.save(O / (n + '.webp'), quality=q, method=6); print(n, im.size, (O / (n + '.webp')).stat().st_size // 1024, 'KB')
for i in range(8):
    save(Image.open(R / f'assets/war-engine/tex/c{i}.webp').convert('RGB'), f'c{i}'); save(Image.open(R / f'assets/war-engine/tex/n{i}.webp').convert('RGB'), f'n{i}', 72)
C, N = Image.open(R / 'museum/silkroad/mat-c.webp').convert('RGB'), Image.open(R / 'museum/silkroad/mat-n.webp').convert('RGB')
for k, s in enumerate([0, 1, 2, 3, 5, 6, 7, 8]):       # 다듬은 돌 · 벽돌 · 회벽 · 기와 · 청금석 타일 · 납판 · 비단 · 털
    c = np.asarray(C.crop((0, s * 1024, 1024, s * 1024 + 1024)), np.float32) / 255
    c = c * .5 if s == 5 else c / c.mean() * .5
    save(Image.fromarray((np.clip(c, 0, 1) * 255).astype('uint8')), f'c{8 + k}'); save(N.crop((0, s * 1024, 1024, s * 1024 + 1024)), f'n{8 + k}', 72)
for n, p in {'sky-day': 'war-engine/tex/sky-day', 'sky-dawn': 'war-engine/tex/sky-dawn', 'sky-winter': 'war-engine/tex/sky-winter', 'sky-overcast': 'war-engine/tex/sky-channel', 'sky-dusk': 'usan-world/packs/ocean/sky-dusk', 'sky-storm': 'usan-world/packs/ocean/sky-storm'}.items():
    (O / (n + '.webp')).write_bytes((R / 'assets' / (p + '.webp')).read_bytes())
save(Image.open(R / 'assets/usan-world/packs/ocean/ripple.webp').convert('RGB'), 'ripple', 84); save(Image.open(R / 'assets/usan-world/packs/ocean/foam.webp').convert('RGB'), 'foam', 80)
save(Image.open(R / 'museum/silkroad/sand-nr-2048.webp').convert('RGB').resize((1024, 1024), Image.LANCZOS), 'sand', 84)
S = (R / 'museum/impact-to-humans-3d.html').read_text('utf8'); I = [Image.open(io.BytesIO(base64.b64decode(m + '==='))) for m in re.findall(r'data:image/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)', S)]
for n, k, w in (('earth-c', 3, 2048), ('earth-night', 4, 2048), ('earth-cloud', 5, 2048)): save(I[k].convert('RGB').resize((w, w // 2), Image.LANCZOS), n, 82)
