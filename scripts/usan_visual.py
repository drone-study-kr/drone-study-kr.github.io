#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""우산노트 비주얼 아이덴티티 v1.0 보강 · 색과 쇼츠 판형을 읽고 그리는 한 곳

색 값은 assets/theme-map.json 의 6색뿐이다. 이 파일에는 카테고리 색을 적지 않는다.
  point  짝꿍 포인트 색(파스텔) = 그 색에 흰색을 pointMix 만큼 섞은 값. 쓰는 곳은 셋뿐이다
         ① 위쪽 '카테고리 · EPISODE 번호'  ② 제목 아래 얇은 구분선  ③ 핵심 포인트 배지
  bar    재생 바의 네 색. 그 작품의 카테고리 색은 들어 있지 않다. 그 색에 흰색을 barMix(30%) 섞은 연한 톤이다
  제목·자막은 아이보리/화이트로 고정한다

영상 렌더러(Pillow)에서 쓰는 법
  import usan_visual as V
  layout  = V.title_block(img, 'exploration-map', 3, 'Around the World', lang='en')
  layout += V.caption(img, 'About 270 men, sailing west toward the Spice Islands.', lang='en')
  V.map_band(img, source_frame, cx=960)          # 1920×1080 원본을 쇼츠 지도 칸에 맞춰 깐다
돌려받은 layout 은 scripts/visual_qa.py 가 읽는 모양이다(글자마다 kind · box · color).

  python3 scripts/usan_visual.py                 카테고리마다 포인트 색과 재생 바 색을 보여 준다
"""
import glob, json, math, os, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
IVORY, WHITE = (247, 241, 227), (250, 250, 250)      # 이미 낸 쇼츠의 제목 · 자막 색 그대로
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']

# 쇼츠 1080×1920. 안전 영역과 글 칸은 v1.0 그대로이고 지도와 자막만 8% 키웠다. assets/core-v3.js 의 clean 과 한 쌍이다(V03)
SHORTS = dict(size=(1080, 1920), safe=(110, 270, 800, 1248), cx=455, width=690,
              title=(270, 447), caption=(1080, 1248),
              kicker=25, title_fs=(60, 44), rule=(124, 2),
              band=(448, 985),                        # 지도 칸 [위, 높이]. v1.0 은 높이 912
              crop=1184,                              # 1920 폭 원본에서 잘라 쓰는 폭. v1.0 은 1278
              cap_fs=(52, 39), cap_keep=46, cap_line=(59, 54),     # 자막 [최대, 최소], 줄 간격 [1~2줄, 3줄]. v1.0 은 48~36, 55·50
              zoom=.92, place_vw=6.5, quote_vw=4.45)  # ?clean=1 촬영 화면: 카메라 거리 배율, 지명 · 명대사 크기


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


class Theme:
    def __init__(self, root=ROOT):
        self.raw = json.load(open(os.path.join(root, 'assets/theme-map.json'), encoding='utf-8'))
        self.cats = self.raw['categories']
        self.token = {c['clip']: c['color'] for c in self.cats.values()}

    def cat(self, key):
        """작품 파일 이름, 카테고리 이름, 색 이름(navy …) 가운데 무엇이든 받는다"""
        for k, c in self.cats.items():
            if key == k or key in c['works']:
                return c
        for c in self.cats.values():
            if c['clip'] == key:
                return c
        raise KeyError('theme-map.json 에 없는 작품: %s' % key)

    def point(self, key):
        t = self.raw.get('pointMix', .5)
        return tuple(round(v * (1 - t) + 255 * t) for v in rgb(self.token[self.cat(key)['point']]))

    def tone(self, name):
        """연한 톤: 색 이름(navy …)의 색에 흰색을 barMix 만큼 섞는다. 웹 쪽 짝은 assets/shell/usn-shell.js 의 tone"""
        t = self.raw.get('barMix', .3)
        return tuple(math.floor(v * (1 - t) + 255 * t + .5) for v in rgb(self.token[name]))

    def bar(self, key):
        c = self.cat(key)
        return [self.tone(n) for n in c['bar'] if n != c['clip']]

    def kicker(self, key, no, lang='en'):
        return '%s · EPISODE %02d' % (self.cat(key)['label'][lang].upper(), no)


_T = None


def theme():
    global _T
    _T = _T or Theme()
    return _T


# ───────── 글꼴 ─────────
FONT = {'title': ['SourceSerif4*-Bold.ttf', 'Hahmlet*.ttf', 'NotoSerif-Bold.ttf', 'LiberationSerif-Bold.ttf', 'DejaVuSerif-Bold.ttf', 'NotoSerifCJK-Bold.ttc', 'NotoSansCJK-Bold.ttc'],
        'caption': ['Poppins-ExtraBold.ttf', 'Poppins-Bold.ttf', 'DejaVuSans-Bold.ttf', 'LiberationSans-Bold.ttf', 'NotoSansCJK-Bold.ttc'], 'kicker': ['Pretendard-SemiBold.*', 'Inter*-SemiBold.ttf', 'Poppins-SemiBold.ttf', 'Poppins-Bold.ttf', 'DejaVuSans-Bold.ttf', 'LiberationSans-Bold.ttf', 'NotoSansCJK-Bold.ttc'],
        'cjk_serif': ['NotoSerifCJK-Bold.ttc'], 'cjk_sans': ['NotoSansCJK-Black.ttc', 'NotoSansCJK-Bold.ttc']}
FACE = {'ja': 0, 'ko': 1, 'zh-CN': 2, 'zh-TW': 3}
FONT_DIRS = ['/usr/share/fonts', os.path.expanduser('~/.fonts'), 'C:/Windows/Fonts', '/Library/Fonts']
_fc = {}


def font(role, size, lang='en', path=None):
    from PIL import ImageFont
    if lang != 'en':
        role = 'cjk_serif' if role == 'title' else 'cjk_sans'
    if path is None:
        if role not in _fc:
            hit = [f for n in FONT[role] for d in FONT_DIRS for f in sorted(glob.glob(os.path.join(d, '**', n), recursive=True))]
            if not hit:
                raise FileNotFoundError('글꼴이 없음(%s): %s' % (role, ', '.join(FONT[role])))
            _fc[role] = hit[0]
        path = _fc[role]
    return ImageFont.truetype(path, size, index=FACE.get(lang, 0) if path.endswith('.ttc') else 0)


# ───────── 그리기 ─────────
def _line(img, text, cx, y, fnt, color, kind, track=0, shadow=3):
    """가운데 맞춘 한 줄. 잉크가 실제로 놓인 상자를 돌려준다"""
    from PIL import ImageDraw, Image, ImageFilter
    w = fnt.getlength(text) + track * max(0, len(text) - 1)
    x, pen, ink = cx - w / 2, Image.new('L', img.size, 0), None
    g = ImageDraw.Draw(pen)
    if track:
        for ch in text:
            g.text((x, y), ch, font=fnt, fill=255)
            x += fnt.getlength(ch) + track
    else:
        g.text((x, y), text, font=fnt, fill=255)
    if shadow:
        sh = Image.new('L', img.size, 0)
        sh.paste(pen, (0, 2))
        sh = sh.filter(ImageFilter.GaussianBlur(shadow * 2)).point(lambda v: min(255, int(v * 1.6)))
        img.paste((0, 0, 0), (0, 0), sh)
    img.paste(tuple(color), (0, 0), pen)
    b = pen.getbbox() or (0, 0, 0, 0)
    return dict(kind=kind, text=text, box=[b[0], b[1], b[2] - b[0], b[3] - b[1]], color=list(color), need=round(w), size=fnt.size)


def title_block(img, work, no, title, lang='en', fonts=None, badge=None, T=None):
    """위쪽 글 묶음: 카테고리 · EPISODE 번호(포인트 색) → 제목(아이보리) → 얇은 구분선(포인트 색). badge=(글, x, y) 는 연도처럼 꼭 짚을 사실 하나에만 쓴다"""
    from PIL import ImageDraw
    T, S, f = T or theme(), SHORTS, fonts or {}
    p, out = T.point(work), []
    k, size = T.kicker(work, no, lang), S['kicker']
    track = round(size * .16)
    while font('kicker', size, lang, f.get('kicker')).getlength(k) + track * (len(k) - 1) > S['width'] and size > 20:
        size -= 1
        track = round(size * .12)
    out.append(_line(img, k, S['cx'], S['title'][0] + 2, font('kicker', size, lang, f.get('kicker')), p, 'kicker', track, 2))
    fs = S['title_fs'][0]
    while font('title', fs, lang, f.get('title')).getlength(title) > S['width'] and fs > S['title_fs'][1]:
        fs -= 1
    fnt = font('title', fs, lang, f.get('title'))
    a, d = fnt.getmetrics()
    out.append(_line(img, title, S['cx'], 366 - (a + d) / 2, fnt, IVORY, 'title'))
    w, h = S['rule']
    x, y = S['cx'] - w // 2, S['title'][1] - 24
    ImageDraw.Draw(img).rectangle([x, y, x + w - 1, y + h - 1], fill=p)
    out.append(dict(kind='rule', text='', box=[x, y, w, h], color=list(p)))
    if badge:
        out.append(badge_pill(img, work, badge[0], badge[1], badge[2], lang, f, T))
    return out


def badge_pill(img, work, text, x, y, lang='en', fonts=None, T=None):
    """핵심 포인트 배지: 어두운 바탕(카테고리 딥 틴트)에 포인트 색 글과 테두리"""
    from PIL import ImageDraw
    T = T or theme()
    p, fnt = T.point(work), font('kicker', 30, lang, (fonts or {}).get('kicker'))
    w, h = fnt.getlength(text) + 36, 50
    ImageDraw.Draw(img).rounded_rectangle([x, y, x + w, y + h], h / 2, fill=rgb(T.cat(work)['band']), outline=p, width=2)
    a, d = fnt.getmetrics()
    return _line(img, text, x + w / 2, y + (h - a - d) / 2, fnt, p, 'badge', 0, 0)


def wrap(text, n, cjk=False):
    """n 줄로 가장 고르게 나누는 법"""
    import itertools
    w = list(text) if cjk and ' ' not in text else text.split(' ')
    j = '' if cjk and ' ' not in text else ' '
    if len(w) < n:
        return None
    cuts = itertools.combinations(range(1, len(w)), n - 1)
    best = min(cuts, key=lambda c: max(len(j.join(w[a:b])) for a, b in zip((0,) + c, c + (len(w),))))
    return [j.join(w[a:b]) for a, b in zip((0,) + best, best + (len(w),))]


def caption(img, text, lang='en', fonts=None):
    """자막. 안전 영역 안에서 가장 크게 놓는다. 최소 크기로도 3줄에 들어가지 않으면 ValueError(글자를 더 줄이지 않는다)"""
    from PIL import Image, ImageDraw, ImageFilter
    S, f = SHORTS, (fonts or {}).get('caption')
    fit = {}
    for n in (1, 2, 3):
        rows = wrap(text, n, lang != 'en')
        big = S['cap_fs'][0] if n < 3 else S['cap_line'][1] - 6
        fs = next((s for s in range(big, S['cap_fs'][1] - 1, -1) if max(font('caption', s, lang, f).getlength(r) for r in rows) <= S['width']), 0) if rows else 0
        if fs:
            fit[n] = (fs, rows)
    if not fit:
        raise ValueError('자막이 너무 깁니다. 문장을 나누세요: %s' % text)
    # 줄 수는 적은 쪽이 먼저다. 다만 글자가 46px 아래로 작아지면 한 줄을 더 쓴다(v1.0 은 2줄을 지키려고 36px 까지 줄였다)
    n = next((k for k in sorted(fit) if fit[k][0] >= S['cap_keep']), max(fit, key=lambda k: fit[k][0]))
    fs, rows = fit[n]
    fnt, lh = font('caption', fs, lang, f), S['cap_line'][0 if n < 3 else 1]
    a, d = fnt.getmetrics()
    top = (S['caption'][0] + S['caption'][1]) / 2 - lh * n / 2
    sc = Image.new('L', img.size, 0)
    ImageDraw.Draw(sc).rounded_rectangle([S['cx'] - S['width'] / 2 - 10, top - 14, S['cx'] + S['width'] / 2 + 10, top + lh * n + 14], 40, fill=132)
    img.paste((0, 0, 0), (0, 0), sc.filter(ImageFilter.GaussianBlur(26)))
    return [_line(img, r, S['cx'], top + lh * i + (lh - a - d) / 2, fnt, WHITE, 'caption') for i, r in enumerate(rows)]


def map_band(img, src, cx=960):
    """가로 원본(1920×1080)에서 가운데 cx 둘레를 잘라 지도 칸에 깐다. v1.0 보다 지도가 1.08배 크다"""
    from PIL import Image
    S = SHORTS
    k = src.width / 1920
    L = max(0, min(src.width - S['crop'] * k, cx * k - S['crop'] * k / 2))
    img.paste(src.crop((round(L), 0, round(L + S['crop'] * k), src.height)).resize((1080, S['band'][1]), Image.LANCZOS), (0, S['band'][0]))


if __name__ == '__main__':
    T = theme()
    hx = lambda c: '#%02X%02X%02X' % tuple(c)
    for k, c in T.cats.items():
        print('%-14s %-9s %s  포인트 %s(%s + 흰색 %d%%)  재생 바 %s' % (k, c['clip'], c['color'], hx(T.point(k)), c['point'], T.raw.get('pointMix', .5) * 100, ' · '.join('%s %s' % (n, hx(v)) for n, v in zip(c['bar'], T.bar(k)))))
