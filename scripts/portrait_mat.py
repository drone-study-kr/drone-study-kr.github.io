#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""위인 초상화 151장의 마감을 하나로 맞춘다: 박물관 매트 톤 · 미세 비네팅 · 분야 색 매트 띠 · 샴페인 골드 액자

  python3 scripts/portrait_mat.py            _backup/portraits_v2-before-mat/ 의 원본에서 assets/portraits/512/ 를 다시 만든다
  python3 scripts/portrait_mat.py --check    얼굴을 건드리지 않았는지 잰다(윤곽 상관, 밝기 차이). 어긋나면 1로 끝난다
  python3 scripts/portrait_mat.py --sheet 전후.jpg      전후 비교 시트
  python3 scripts/portrait_mat.py --report 목록.csv     해상도와 품질 편차를 잰 표

얼굴과 차림은 고치지 않는다. 화소마다 밝기와 색만 같은 곡선으로 옮기고(자리를 옮기거나, 새로 그리거나, 흐리거나, 날을 세우지 않는다),
바깥의 금테 자리(반지름 208 밖)에만 띠와 액자를 얹는다. 언제나 원본에서 만들므로 여러 번 돌려도 겹쳐 입혀지지 않는다.
분야 색은 assets/theme-map.json 에서 읽는다. 두 편에 나오는 사람(fdr, macarthur)은 전쟁사 색을 쓴다.
"""
import argparse, csv, glob, json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = os.path.join(ROOT, '_backup/portraits_v2-before-mat'), os.path.join(ROOT, 'assets/portraits/512')
SMALL = os.path.join(ROOT, 'assets/portraits/160')
PAGE = {'history': 'history-map', 'exploration': 'exploration-map', 'world-civ': 'world-civ-map', 'bible': 'bible-map', 'crusades': 'crusades-map', 'roman-empire': 'roman-empire-map', 'ww1': 'ww1-map', 'ww2': 'ww2-map', 'money-power': 'money-power-map', 'mongol-empire': 'mongol-empire-map'}
ORDER = ['ww2', 'ww1', 'roman-empire', 'crusades', 'bible', 'history', 'exploration', 'world-civ', 'money-power', 'mongol-empire']   # 앞의 편이 이긴다
S, C = 512, 255.5
IN, RIM, EDGE = 208., 219.5, 249.                                             # 그림 | 매트 띠 | 액자 | 바탕
yy, xx = np.mgrid[:S, :S]
R = np.hypot(xx - C, yy - C)


def load(p): return json.load(open(os.path.join(ROOT, p), encoding='utf-8'))
def names(): return sorted(os.path.basename(p)[:-5] for p in glob.glob(SRC + '/*.webp'))
def pic(d, k):
    with Image.open(os.path.join(d, k + '.webp')) as im: return np.asarray(im.convert('RGB')).astype(np.float64) / 255
def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
def luma(a): return a @ np.array([.2126, .7152, .0722])


def themes():
    """이름 → (분야, 이름표, 색)"""
    cat = {w: (k, c['name'], c['color']) for k, c in load('assets/theme-map.json')['categories'].items() for w in c['works']}
    out = {}
    for e in reversed(ORDER):
        for k, f in (load('episodes/%s/episode.json' % e).get('figures') or {}).items():
            out[os.path.basename(f['img'].split('?')[0])[:-5]] = cat[PAGE[e]]
    return out


def tone(a):
    """매트 톤: 검은 곳을 살짝 들고 번쩍임을 누르고 채도를 조금 낮춘다. 모든 그림에 같은 곡선"""
    y = luma(a)[..., None]
    c = y + (a - y) * .88                                                     # 채도 -12%
    c = .018 + c * .965                                                       # 바닥을 들어 먹을 부드럽게
    c = np.where(c > .72, .72 + (c - .72) * .74, c)                           # 번쩍임
    c = c * np.array([1.006, 1., .982])                                       # 조명의 온기
    return c


def finish(a, color):
    c = tone(a)
    c = c * (1 - .2 * step(118, IN, R) ** 1.3)[..., None]                     # 미세 비네팅: 얼굴이 있는 가운데는 0
    # 매트 띠: 분야 색을 어둡게. 안쪽 모서리는 비스듬히 자른 종이처럼 밝은 선 하나
    lit = ((C - xx) + (C - yy)) / (np.maximum(R, 1) * 2 ** .5)                 # 왼쪽 위의 빛 -1~1
    m = rgb(color)
    mat = m * (.80 + .10 * lit)[..., None]
    mat = mat * (1 - .42 * step(RIM - 4.5, RIM, R))[..., None]                 # 액자가 드리운 그늘
    c = c * (1 - .38 * step(IN - 9, IN, R) * (.6 + .4 * lit))[..., None]       # 띠가 그림에 드리운 그늘
    k = step(IN - .8, IN + .8, R)[..., None]
    c = c * (1 - k) + mat * k
    bev = np.exp(-((R - IN - .9) / 1.) ** 2)[..., None] * (.62 + .2 * lit)[..., None]
    c = c * (1 - bev) + np.array([.90, .85, .73]) * bev
    # 액자: 원본 금테의 새김은 그대로 두고 색만 샴페인 골드로
    y = np.clip(luma(a) / .74, 0, 1)
    ramp = np.array([[.085, .068, .045], [.400, .322, .200], [.715, .602, .395], [.920, .828, .620], [.988, .945, .825]])
    gold = np.stack([np.interp(y, [0, .3, .58, .84, 1], ramp[:, i]) for i in range(3)], -1)
    k = step(RIM - .7, RIM + .7, R)[..., None]
    c = c * (1 - k) + gold * k
    # 액자 바깥: 모두 같은 바탕
    bg = np.array([11, 21, 37]) / 255
    k = step(EDGE - 1., EDGE + 1., R)[..., None]
    sh = (.45 * np.exp(-np.maximum(R - EDGE, 0) / 6))[..., None]
    return np.clip(c * (1 - k) + bg * (1 - sh) * k, 0, 1)


def make():
    T = themes()
    for k in names():
        a = finish(pic(SRC, k), T[k][2])
        rng = np.random.default_rng(7)                                        # 띠 모양 계단을 막는 반 단계 잡음
        Image.fromarray(np.uint8(np.clip(a * 255 + rng.random(a.shape[:2])[..., None], 0, 255))).save(os.path.join(OUT, k + '.webp'), 'WEBP', quality=88, method=6)
    os.makedirs(SMALL, exist_ok=True)
    for k in names():                                                         # 목록·네임택용 작은 그림
        with Image.open(os.path.join(OUT, k + '.webp')) as im: im.convert('RGB').resize((160, 160), Image.LANCZOS).save(os.path.join(SMALL, k + '.webp'), 'WEBP', quality=86, method=6)
    print('만듦 %d장 · %d KB' % (len(names()), sum(os.path.getsize(p) for p in glob.glob(OUT + '/*.webp')) // 1024))


def grad(y): return np.hypot(np.gradient(y, axis=0), np.gradient(y, axis=1))


def check():
    bad, low = [], 1
    face = R < 150
    for k in names():
        p = os.path.join(OUT, k + '.webp')
        if not os.path.exists(p): bad.append(k + ' 없음'); continue
        a, b = luma(pic(SRC, k)), luma(pic(OUT, k))
        if b.shape != (S, S): bad.append(k + ' 크기'); continue
        e = np.corrcoef(grad(a)[face], grad(b)[face])[0, 1]; t = np.corrcoef(a[face], b[face])[0, 1]; d = abs(a - b)[face].mean()
        low = min(low, e, t)
        if e < .97 or t < .99 or d > .05: bad.append('%s 윤곽 %.3f 명암 %.3f 밝기 차 %.3f' % (k, e, t, d))
    print('초상 %d장 · 얼굴 자리의 윤곽·명암 상관 최저 %.4f · 어긋남 %d' % (len(names()), low, len(bad)), *bad, sep='\n  ' if bad else ' ')
    return bool(bad)


def font(z):
    for p in ('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', '/usr/share/fonts/truetype/nanum/NanumGothic.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        if os.path.exists(p): return ImageFont.truetype(p, z)
    return ImageFont.load_default(z)


def sheet(path, s=150, cols=8):
    """한 칸 = [전 | 후]. 분야별로 묶고 이름을 적는다"""
    T, N = themes(), {}
    for e in reversed(ORDER):
        for k, f in (load('episodes/%s/episode.json' % e).get('figures') or {}).items(): N[os.path.basename(f['img'].split('?')[0])[:-5]] = f['n'][0]
    groups = {}
    for k in names(): groups.setdefault(T[k][1:], []).append(k)
    W, cell, hh, pad = cols * (2 * s + 20) + 20, s + 34, 52, 20
    H = 92 + sum(hh + -(-len(v) // cols) * cell for v in groups.values()) + pad
    im = Image.new('RGB', (W, H), '#10161F'); d = ImageDraw.Draw(im)
    d.text((pad, 20), '위인 초상화 %d장 · 전후 비교' % len(names()), font=font(32), fill='#F1E7CF'); d.text((pad, 62), '칸마다 왼쪽이 전, 오른쪽이 후', font=font(18), fill='#A9B3C2')
    y = 92
    for (n, col), v in sorted(groups.items(), key=lambda g: -len(g[1])):
        d.rectangle((pad, y + 16, pad + 8, y + 42), fill=col); d.text((pad + 18, y + 14), '%s · %d장' % (n, len(v)), font=font(22), fill='#E8DFC8'); y += hh
        for i, k in enumerate(v):
            x, q = pad + i % cols * (2 * s + 20), y + i // cols * cell
            for j, o in enumerate((SRC, OUT)):
                with Image.open(os.path.join(o, k + '.webp')) as p: im.paste(p.convert('RGB').resize((s, s), Image.LANCZOS), (x + j * (s + 2), q))
            d.text((x + 4, q + s + 4), N.get(k, k), font=font(16), fill='#C9D0DB')
        y += -(-len(v) // cols) * cell
    im.save(path, quality=88, subsampling=0); print('시트', path, im.size)


def report(path):
    """표: 원화 크기, 얼굴 자리의 선명도·밝기·채도, 전체 중앙값에서 벗어난 정도"""
    src, rows = load('assets/portraits/512/sources.json')['portraits'], []
    f = (np.hypot(xx - C, yy - C) < 150)
    for k in names():
        a = pic(SRC, k); y = luma(a); lap = (4 * y - np.roll(y, 1, 0) - np.roll(y, -1, 0) - np.roll(y, 1, 1) - np.roll(y, -1, 1))[f]
        m = src[k].get('made', ''); big = m.split('.webp, ')[-1].rstrip(')') if '원본 _backup' in m else ''
        rows.append([k, src[k]['kind'], big, lap.std() * 100, np.percentile(y[f], 95) - np.percentile(y[f], 5), y[f].mean(), (a.max(2) - a.min(2))[f].mean()])
    v = np.array([r[3:] for r in rows]); med = np.median(v, 0); mad = np.median(abs(v - med), 0) * 1.4826
    with open(path, 'w', encoding='utf-8-sig', newline='') as h:
        w = csv.writer(h); w.writerow(['이름', '종류', '원화 크기', '선명도', '명암 폭', '밝기', '채도', '편차(최대 z)'])
        for r, q in sorted(zip(rows, abs((v - med) / mad).max(1)), key=lambda x: -x[1]): w.writerow(r[:3] + ['%.3f' % x for x in r[3:]] + ['%.1f' % q])
    print('표', path)


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--check', action='store_true'); ap.add_argument('--sheet'); ap.add_argument('--report'); a = ap.parse_args()
    if a.check: sys.exit(check())
    if a.sheet: sheet(a.sheet)
    if a.report: report(a.report)
    if not (a.sheet or a.report): make()
