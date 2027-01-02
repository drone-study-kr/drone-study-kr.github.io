#!/usr/bin/env python3
"""지구 타임머신의 근접 타일을 굽는다: assets/earth-tiles/<열>-<행>.webp (16열 × 8행, 한 칸 22.5도)

한 장은 512×1536 이고 위에서부터 세 칸이다.
  1. 위성 그림   명작관 쪽에 들어 있는 8192×4096 그림(a-paint)을 잘라 가볍게 선명화
  2. 능선 음영   assets/discovery-3d-embed/relief-8k.webp (회색 128 = 평지)
  3. 강과 호수   Natural Earth 10m rivers · 50m lakes (퍼블릭 도메인). 흰색 = 물

쓰기: python3 scripts/bake_earth_tiles.py <rivers.geojson> <lakes.geojson>
  https://github.com/nvkelso/natural-earth-vector 의 geojson/ne_10m_rivers_lake_centerlines_scale_rank.geojson, ne_50m_lakes.geojson
"""
import base64, io, json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, S, COL, ROW = 8192, 4096, 512, 16, 8


def paint():
    s = open(os.path.join(ROOT, 'museum/earth-time-machine-3d.html'), encoding='utf8').read()
    b = re.search(r'id="a-paint">([^<]*)<', s).group(1)
    im = Image.open(io.BytesIO(base64.b64decode(b))).convert('RGB')
    # 넓은 대비는 그대로 두고 1~2px 결만 세운다. 압축 얼룩이 커지지 않게 작은 차이는 건드리지 않는다
    return im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=85, threshold=2))


def relief():
    im = Image.open(os.path.join(ROOT, 'assets/discovery-3d-embed/relief-8k.webp')).convert('L')   # 북위 84도 ~ 남위 60도 (고도 자료와 상관을 재어 확인)
    out = Image.new('L', (W, H), 128)
    a = np.asarray(im, np.float32); flat = float(np.median(a))
    a = np.clip(128 + (a - flat), 0, 255)
    n = a.shape[0]; k = np.ones(n, np.float32); e = 90
    k[:e] = np.linspace(0, 1, e); k[-e:] = np.linspace(1, 0, e)                                   # 위아래 끝은 평지로 잇는다
    a = 128 + (a - 128) * k[:, None]
    out.paste(Image.fromarray(a.astype(np.uint8)), (0, round(6 / 180 * H)))
    return out


def water(rivers, lakes):
    K = 2; im = Image.new('L', (W * K, H * K)); d = ImageDraw.Draw(im)
    xy = lambda p: ((p[0] + 180) / 360 * W * K, (90 - p[1]) / 180 * H * K)
    for f in json.load(open(rivers))['features']:
        p, g = f['properties'], f['geometry']
        if not g or (p.get('scalerank') or 99) > 7 or 'Canal' in p['featurecla']: continue
        names = ' '.join(str(p.get(k)) for k in ('name', 'name_en'))
        w = 1.15 + 1.35 * min(1, max(0, (7 - p['scalerank']) / 6)) ** 1.2                         # 8K 화소로 잰 폭: 큰 강 2.5, 작은 지류 1.2
        v = int(150 + 105 * min(1, (8 - p['scalerank']) / 5))
        for L in ([g['coordinates']] if g['type'] == 'LineString' else g['coordinates']):
            # 황하 하류(정저우 동쪽)는 물길이 여러 번 바뀌었고 지금 물길은 1855년부터다. 옛 연도 화면에 나오므로 그리지 않는다
            if 'Huang' in names or 'Yellow River' in names:
                L = [q for q in L if not (q[0] > 113.4 and q[1] > 34)]
                if len(L) < 2: continue
            d.line([xy(q) for q in L], fill=v, width=max(2, round(w * K)), joint='curve')
    for f in json.load(open(lakes))['features']:
        g = f['geometry']
        if f['properties'].get('featurecla') == 'Reservoir': continue                              # 댐으로 생긴 호수는 옛 시대에 없었다
        for P in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']):
            d.polygon([xy(q) for q in P[0]], fill=255)
            for h in P[1:]: d.polygon([xy(q) for q in h], fill=0)
    return im.resize((W, H), Image.LANCZOS)


def main():
    out = os.path.join(ROOT, 'assets/earth-tiles'); os.makedirs(out, exist_ok=True)
    A, B, C = paint(), relief(), water(*sys.argv[1:3]); total = 0
    for y in range(ROW):
        for x in range(COL):
            box = (x * S, y * S, x * S + S, y * S + S); t = Image.new('RGB', (S, S * 3))
            for i, im in enumerate((A, B, C)): t.paste(im.crop(box).convert('RGB'), (0, S * i))
            f = os.path.join(out, '%d-%d.webp' % (x, y)); t.save(f, quality=80, method=6); total += os.path.getsize(f)
    print('%d장 %.2f MB' % (COL * ROW, total / 1e6))


if __name__ == '__main__':
    main()
