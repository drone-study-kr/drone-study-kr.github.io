# -*- coding: utf-8 -*-
"""화면 글자. 글꼴·크기·색·자리는 brand.json 에 고정돼 있고 edit.json 에서는 못 바꾼다"""
import functools, os, sys
from pathlib import Path

import numpy as np

from .media import Factory
from .rules import BRAND, HERE, burn_langs


@functools.lru_cache(None)
def _fonts():
    D = [HERE / 'bin/fonts', Path(os.environ.get('WINDIR', 'C:/Windows')) / 'Fonts', Path(os.environ.get('LOCALAPPDATA', '/nonexistent')) / 'Microsoft/Windows/Fonts', Path('/usr/share/fonts'), Path('/Library/Fonts'), Path.home() / '.fonts']
    o = {}
    for d in D:
        if d.is_dir():
            for p in d.rglob('*'):
                if p.suffix.lower() in ('.ttf', '.otf', '.ttc'): o.setdefault(p.name.lower(), p)
    return o


def font_file(l):
    for n in BRAND['fonts'][l]:
        f, _, i = n.partition('#')
        if f.lower() in _fonts(): return _fonts()[f.lower()], int(i or 0)
    raise Factory(f'{l} 글꼴이 없습니다. 이 가운데 하나를 설치하세요: ' + ' · '.join(n.split('#')[0] for n in BRAND['fonts'][l][-3:]))


@functools.lru_cache(64)
def _load(l, size):
    from PIL import ImageFont
    p, i = font_file(l); return ImageFont.truetype(str(p), size, index=i)


def missing(l, s):
    """글꼴에 없어 네모로 나올 글자"""
    f = _load(l, 40); no = bytes(f.getmask('\U0010fffe')); return [c for c in dict.fromkeys(s) if not c.isspace() and bytes(f.getmask(c)) == no]


def fit(l, s, size, width):
    for z in range(size, int(size * .72), -2):
        if _load(l, z).getlength(s) + 2 * z * BRAND['strokeRatio'] <= width: return z
    return 0


def lines_image(rows, W, box=False):
    """rows: [(언어, 글, 크기, 색)] → (RGBA 배열, 높이). 가운데 맞춤 한두 줄"""
    from PIL import Image, ImageDraw
    F = [_load(l, z) for l, _, z, _ in rows]; hs = [round(z * 1.32) for _, _, z, _ in rows]; pad = 26 if box else 8; H = sum(hs) + pad * 2
    im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im)
    if box: w = max(f.getlength(s) for f, (_, s, _, _) in zip(F, rows)) + 76; d.rounded_rectangle(((W - w) / 2, 0, (W + w) / 2, H - 1), 26, fill=(14, 18, 22, 150))
    y = pad
    for f, (l, s, z, c), h in zip(F, rows, hs): d.text((W / 2, y + h / 2), s, font=f, fill=c, anchor='mm', stroke_width=max(2, round(z * BRAND['strokeRatio'] * (.5 if box else 1))), stroke_fill=(0, 0, 0, 255)); y += h
    return np.array(im), H


def plan(kind, film, R=None):
    """자막과 제목 그림을 미리 만든다. 글꼴에 없는 글자나 넘치는 줄이 있으면 R 에 적는다"""
    L = burn_langs(film)
    if not L: return None
    S = BRAND[kind]; W = S['size'][0]; col = BRAND['captionColors']; o = dict(caps=[], badge=None)
    def rows(T, spec, path, nm):
        r = []
        for k, l in enumerate(L):
            s = T[l].strip(); x = missing(l, s); z = fit(l, s, spec['size'][k], spec['maxWidth'])
            if x and R: R.add(path + (l,), f'{nm}: 화면 글꼴에 없는 글자가 있습니다: {" ".join(x[:6])}', '다른 글자로 바꾸세요', 'font')
            if not z and R: R.add(path + (l,), f'{nm}: 한 줄이 화면 폭을 넘습니다', '글을 줄이세요', 'long')
            r.append((l, s, z or int(spec['size'][k] * .72), col[k]))
        return r
    for i, e in enumerate(film['captions']): o['caps'].append((e['start'], e['end'], *lines_image(rows(e['text'], S['caption'], (kind, 'captions', i, 'text'), f'{i + 1}번째 자막'), W)))
    H = max(c[3] for c in o['caps']); H += H % 2; o['h'], o['y'] = H, (S['caption']['centerY'] - H // 2) // 2 * 2
    if kind == 'shorts': a, h = lines_image(rows(film['title'], S['badge'], (kind, 'title'), '위쪽 제목'), W, True); o['badge'] = (a, (S['badge']['centerY'] - h // 2) // 2 * 2, h)
    return o


def strip(P, W, total, fps):
    """자막 띠를 한 장씩 내놓는다. 장 번호로 정하므로 밀리지 않는다"""
    H = P['h']; empty = bytes(W * H * 4); C = []
    for a, b, im, h in P['caps']: f = np.zeros((H, W, 4), np.uint8); y = (H - h) // 2; f[y:y + h] = im; C.append((round(a * fps), round(b * fps), f.tobytes()))
    k = 0
    for n in range(total):
        while k < len(C) and n >= C[k][1]: k += 1
        yield C[k][2] if k < len(C) and n >= C[k][0] else empty


def diagonal(im, text):
    """사진 컷의 옅은 대각선 표시. im: PIL RGB"""
    from PIL import Image, ImageDraw
    M = BRAND['photoMark']; W, H = im.size; n = int((W ** 2 + H ** 2) ** .5); t = Image.new('L', (n, n)); d = ImageDraw.Draw(t); f = _load('ko', M['size']); w = f.getlength(text) + 190
    for r, y in enumerate(range(0, n, 250)):
        for x in range(-int(w), n, int(w)): d.text((x + (r % 2) * w / 2, y), text, font=f, fill=round(255 * M['opacity']))
    t = t.rotate(M['angle'], Image.BICUBIC).crop(((n - W) // 2, (n - H) // 2, (n - W) // 2 + W, (n - H) // 2 + H)); return Image.composite(Image.new('RGB', (W, H), (255, 255, 255)), im, t)
