#!/usr/bin/env python3
"""map-units 데모 지형 굽기: 실제 해안선(Natural Earth 1:10m, 퍼블릭 도메인)에서 '해안까지의 거리' 격자를 만든다.
   python3 tools/bake-regions.py <land10.geojson> <earth-topology.png> > data/regions.js
   land10.geojson = npm world-atlas 의 land-10m.json 을 topojson-client 로 푼 것
   earth-topology.png = npm three-globe 의 예제 그림(NASA 계열 저해상 고도). 큰 기복의 높낮이에만 쓰고, 잔주름은 surface.js 가 절차로 더한다.
   sd: 241×161 칸, 1바이트. 땅 +, 바다 -. |d| = (v/127)^2 × 16 칸단위(지도 폭 = 120)"""
import json, sys, math, base64
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
GX, GZ, W, D = 241, 161, 120.0, 80.0
R = {  # 서, 남, 동, 북
 'carthage': (9.50, 36.45, 11.20, 37.35),
 'arsuf':    (34.30, 31.98, 36.00, 32.94),
 'normandy': (-2.10, 48.75, 0.90, 50.05),
 'lisbon':   (-9.42, 38.55, -8.80, 38.87),
}
land = json.load(open(sys.argv[1])); topo = Image.open(sys.argv[2]).convert('L')
polys = []
for f in (land['features'] if land['type'] == 'FeatureCollection' else [land]):
    G = f['geometry']; polys += G['coordinates'] if G['type'] == 'MultiPolygon' else [G['coordinates']]
out = {}
for name, (w, s, e, n) in R.items():
    # 가장자리 왜곡이 없도록 사방 25% 넓게, 격자보다 8배 촘촘하게 칠한 뒤 거리장을 구한다
    SS, pad = 8, 0.25
    gw, gh = int((GX-1)*SS*(1+2*pad)), int((GZ-1)*SS*(1+2*pad))
    im = Image.new('L', (gw, gh), 0); dr = ImageDraw.Draw(im)
    X = lambda lo: ((lo-w)/(e-w)+pad)*(GX-1)*SS
    Y = lambda la: ((n-la)/(n-s)+pad)*(GZ-1)*SS
    for p in polys:
        o = np.array(p[0])
        if o[:,0].max() < w-1.5 or o[:,0].min() > e+1.5 or o[:,1].max() < s-1.5 or o[:,1].min() > n+1.5: continue
        for i, ring in enumerate(p): dr.polygon([(X(a), Y(b)) for a, b in ring], fill=0 if i else 255)
    m = np.array(im) > 127
    unit = W/((GX-1)*SS)
    sd = (ndimage.distance_transform_edt(m) - ndimage.distance_transform_edt(~m))*unit
    ox, oy = int(pad*(GX-1)*SS), int(pad*(GZ-1)*SS)
    g = sd[oy:oy+(GZ-1)*SS+1:SS, ox:ox+(GX-1)*SS+1:SS]
    if g.shape != (GZ, GX): raise SystemExit(f'{name} {g.shape}')
    v = np.clip(np.round(np.sign(g)*np.sqrt(np.minimum(np.abs(g), 16)/16)*127), -127, 127).astype(np.int8)
    box = ((w+180)/360*topo.width, (90-n)/180*topo.height, (e+180)/360*topo.width, (90-s)/180*topo.height)
    t = np.array(topo.resize((16, 11), Image.BICUBIC, box=box))
    out[name] = {'bbox': [w, s, e, n], 'sd': base64.b64encode(v.tobytes()).decode(), 'topo': base64.b64encode(t.tobytes()).decode(), 'tmax': int(t.max())}
print('/* map-units 데모 지형 자료. tools/bake-regions.py 가 만든다(손으로 고치지 않는다). 해안선: Natural Earth 1:10m(퍼블릭 도메인) */')
print('window.MAPU_REGIONS=' + json.dumps(out, separators=(',', ':')) + ';')
