#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""유물 도해 전수 점검과 전후 비교 시트

  python3 assets/heritage/tools/audit.py --before origin/main --masks <폴더> --log <render 기록.json> --out docs/heritage-upgrade

  --masks 는 build_heritage.render(masks=…) 가 남긴 '모형만 흰색' 그림, --log 는 render 가 돌려준 값이다.
  재는 것: 크기, 팝업에서 필요한 크기(폭 440px 창, 화소비 3)와의 비, 배경(투명·불투명), 액자 밖으로 잘림,
          무늬 없는 면(모형 안 8×8 칸 가운데 밝기 표준편차 1.2 미만의 비율. 두 그림 모두 가로 640 으로 맞춰 잰다), 모형 밝기, 삼각형 수
"""
import argparse, csv, io, json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
sys.path.insert(0, os.path.join(ROOT, 'scripts'))
import build_heritage as B
IMG = 'assets/heritage/img'
POP = (440, 275)                                                  # 팝업 그림 칸(css px)
F = lambda s, b=False: ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-%s.ttc' % ('Bold' if b else 'Regular'), s, index=1)


def measure(im, mask):
    """im RGB, mask 0~255 (같은 크기) → 무늬 없는 면 %, 모형 밝기, 잘림"""
    w = 640
    h = round(im.height * w / im.width)
    a, m = np.asarray(im.convert('L').resize((w, h), Image.LANCZOS), float), np.asarray(mask.resize((w, h), Image.LANCZOS)) > 200
    flat = n = 0
    for y in range(0, h - 7, 8):
        for x in range(0, w - 7, 8):
            if m[y:y + 8, x:x + 8].all():
                n += 1
                flat += a[y:y + 8, x:x + 8].std() < 1.2
    return (100 * flat / n if n else 0), (a[m].mean() if m.any() else 0), n


def main():
    ap = argparse.ArgumentParser()
    for k in ('before', 'masks', 'log', 'out'):
        ap.add_argument('--' + k, required=True)
    a = ap.parse_args()
    items, log = B.build()['items'], json.load(open(a.log))
    rel, line = {m['id'] for m in B.MORE if 'relic' in m}, {m['id'] for m in B.MORE if 'svg' in m}
    name = {}
    for e in items.values():
        name.setdefault(e['img'], e['n'][0])
    rows, pics = [], {}
    for k in sorted(name):
        raw = subprocess.run(['git', '-C', ROOT, 'show', '%s:%s/%s.webp' % (a.before, IMG, k)], capture_output=True).stdout
        old, new = Image.open(io.BytesIO(raw)), Image.open(os.path.join(ROOT, IMG, k + '.webp')).convert('RGB')
        rgba = old.convert('RGBA')
        al = rgba.getchannel('A')
        opaque = al.getextrema()[0] > 250
        bg = Image.new('RGBA', old.size, (13, 24, 43, 255))
        bg.alpha_composite(rgba)
        mk = Image.open(os.path.join(a.masks, k + '.png')).convert('L')
        f0, l0, _ = measure(bg.convert('RGB'), al) if not opaque else (None, None, 0)
        f1, l1, _ = measure(new, mk)
        M = np.asarray(mk) > 128
        cut = bool(M[:14].any() or M[-14:].any() or M[:, :14].any() or M[:, -14:].any())
        need = lambda im: min(POP[0] / im.width, POP[1] / im.height) * im.width * 3
        why = []
        if k in line:
            why.append('3D 모형 없음(평면 그림)')
        if opaque:
            why.append('배경 불투명(남색 사각형)')
        if k in ('bipa-dagger', 'gwanggaeto-stele', 'turtle-ship'):
            why.append('위·아래 잘림')
        if k not in rel and k not in line:
            why.append('무늬 없는 단색 면')
        rows.append(dict(id=k, name=name[k], src0='선 그림' if k in line else '유물 팩' if k in rel else '저폴리', src1={'svg-3d': '새 입체', 'relic': '유물 팩', 'aaa': '유적 팩', 'kit-v2': '저폴리 재구성'}[log[k]['src']],
                         size0='%dx%d' % old.size, size1='%dx%d' % new.size, cover0=round(100 * old.width / need(old)), cover1=round(100 * new.width / need(new)), flat0=None if f0 is None else round(f0, 1), flat1=round(f1, 1),
                         lum0=None if l0 is None else round(l0), lum1=round(l1), tris0=log[k]['before'] or None, tris1=log[k]['tris'], kb0=round(len(raw) / 1024), kb1=round(os.path.getsize(os.path.join(ROOT, IMG, k + '.webp')) / 1024), cut1=cut, why=' · '.join(why)))
        pics[k] = (bg.convert('RGB'), new)
    os.makedirs(a.out, exist_ok=True)
    with open(os.path.join(a.out, 'audit.csv'), 'w', newline='', encoding='utf-8-sig') as f:
        w = csv.DictWriter(f, rows[0].keys())
        w.writeheader()
        w.writerows(rows)
    # 비교 시트: 한 칸 = 전 | 후
    cw, ch, gap, per = 480, 300, 10, 30
    cell, cols = cw * 2 + gap, 3
    for s in range(0, len(rows), per):
        part = rows[s:s + per]
        W, H = cols * (cell + 30) + 30, 120 + -(-len(part) // cols) * (ch + 62) + 20
        S = Image.new('RGB', (W, H), (8, 15, 28))
        D = ImageDraw.Draw(S)
        D.text((30, 26), '유물 도해 전후 비교 %d / %d' % (s // per + 1, -(-len(rows) // per)), font=F(38, True), fill=(236, 214, 164))
        D.text((30, 78), '왼쪽 전(main) · 오른쪽 후(feat/heritage-assets-upgrade)', font=F(22), fill=(166, 173, 185))
        for i, r in enumerate(part):
            x, y = 30 + i % cols * (cell + 30), 120 + i // cols * (ch + 62)
            o, n = pics[r['id']]
            D.rectangle((x, y, x + cw - 1, y + ch - 1), fill=(13, 24, 43))
            q = o.resize((ch * 4 // 3, ch), Image.LANCZOS)
            S.paste(q, (x + (cw - q.width) // 2, y))
            S.paste(n.resize((cw, ch), Image.LANCZOS), (x + cw + gap, y))
            D.text((x, y + ch + 8), r['name'], font=F(22, True), fill=(243, 237, 221))
            D.text((x + cw + gap, y + ch + 10), '%s · %s' % (r['id'], r['src1']), font=F(19), fill=(166, 173, 185))
        S.save(os.path.join(a.out, 'before-after-%d.jpg' % (s // per + 1)), quality=86, optimize=True, progressive=True)
    return rows


if __name__ == '__main__':
    main()
