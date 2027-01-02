#!/usr/bin/env python3
"""USAN VISUAL IDENTITY SYSTEM v1.0 보강 — 색 · 재생 바 · 쇼츠 자리 · 제목 블록

색의 원본은 assets/theme-map.json 하나다. 이 폴더에는 카테고리 색을 적지 않는다.
  짝꿍 포인트 색  color 의 색상(hue)은 그대로 두고 밝기만 올린 저채도 파스텔. 저장하지 않고 쓸 때마다 셈한다
  포인트를 쓰는 곳  위쪽 '카테고리 · EPISODE 번호', 제목 아래 얇은 구분선, 핵심 배지. 본 제목은 아이보리, 자막은 화이트
  재생 바         6색 가운데 지금 작품의 색을 뺀 5색만 쓴다
로딩 화면(assets/usannote-loader.js, 홈 #usanSplash)은 영구 잠금이라 읽지도 고치지도 않는다.

  python3 vi.py tokens                        카테고리마다 색 · 바탕 · 짝꿍 색 · 재생 바 색
  python3 vi.py bar roman-empire-map          그 작품의 재생 바 CSS
  python3 vi.py compose scene.json out.png    지도 그림 한 장을 쇼츠 화면으로 (옆에 out.layout.json)

렌더러에서는 import 해서 backdrop(), window(), head(), badge(), caption(), bar() 를 쓴다."""
import colorsys, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SPEC = json.load(open(os.path.join(HERE, 'spec.json'), encoding='utf-8'))
S = SPEC['shorts']
ROLES = ('kicker', 'rule', 'badge')                 # 포인트 색을 쓸 수 있는 곳은 이 셋뿐


# ── 색 (표준 라이브러리만 쓴다: scripts/usan_qa.py 의 C02 가 부른다) ──
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def hexa(c): return '#%02X%02X%02X' % tuple(int(round(v)) for v in c)


def lum(c):
    v = [x / 255 for x in c[:3]]
    v = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v]
    return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]


def ratio(a, b):
    a, b = lum(a), lum(b)
    return (max(a, b) + .05) / (min(a, b) + .05)


def hue(c): return colorsys.rgb_to_hls(*[v / 255 for v in c[:3]])[0] * 360
def hue_gap(a, b): d = abs(a - b) % 360; return min(d, 360 - d)


def theme_map(root=ROOT): return json.load(open(os.path.join(root, 'assets', 'theme-map.json'), encoding='utf-8'))


def point(color, p=None):
    """짝꿍 포인트 색. 새 HEX 를 적지 않도록 카테고리 색에서 셈한다"""
    p = p or SPEC['point']
    h, _, s = colorsys.rgb_to_hls(*[v / 255 for v in rgb(color)])
    return tuple(round(v * 255) for v in colorsys.hls_to_rgb(h, p['lightness'], min(p['saturation'][1], s * p['saturation'][0])))


def theme(work, tm=None):
    """작품 파일 이름(roman-empire-map)이나 카테고리 이름(war) → 색 한 벌"""
    for k, c in (tm or theme_map())['categories'].items():
        if work == k or work in c['works']:
            return dict(key=k, name=c.get('name', k), clip=c['clip'], color=rgb(c['color']), band=rgb(c['band']), point=point(c['color']))
    raise KeyError('assets/theme-map.json 에 없는 작품입니다: %s' % work)


def six(tm=None):
    """6색. 경제사와 3D 명작관은 같은 골드라 하나로 센다"""
    out = []
    for c in (tm or theme_map())['categories'].values():
        if rgb(c['color']) not in out: out.append(rgb(c['color']))
    return out


def bar_colors(work, tm=None, chapters=None):
    """재생 바 구간의 색. 지금 작품의 카테고리 색은 뺀다. 구간이 5개보다 많으면 되풀이하고 이웃끼리는 늘 다른 색이다"""
    tm = tm or theme_map(); own = theme(work, tm)['color']
    c = [v for v in six(tm) if v != own]; n = chapters or len(c)
    out = [c[i % len(c)] for i in range(n)]
    return out


def bar_css(work, tm=None, chapters=None):
    c = bar_colors(work, tm, chapters); n = len(c)
    return 'linear-gradient(90deg,' + ','.join('%s %.4g%% %.4g%%' % (hexa(v), 100 * i / n, 100 * (i + 1) / n) for i, v in enumerate(c)) + ')'


def static_problems(root=ROOT, folder=None):
    """브라우저도 그림도 없이 보는 것. 규격 C02"""
    bad, folder = [], folder or os.path.join(root, 'tools', 'visual-identity')
    try: sp = json.load(open(os.path.join(folder, 'spec.json'), encoding='utf-8')); tm = theme_map(root)
    except (OSError, ValueError) as e: return ['읽을 수 없음: %s' % e]
    allow = {'title': '#F7F1E3', 'caption': '#FFFFFF'}
    if sp.get('text') != allow: bad.append('본 제목은 아이보리, 자막은 화이트 고정: %s' % sp.get('text'))
    for f in sorted(os.listdir(folder)):
        if f.endswith(('.py', '.json', '.js', '.css', '.html')):
            t = open(os.path.join(folder, f), encoding='utf-8').read()
            extra = sorted({h.upper() for h in re.findall(r'#[0-9a-fA-F]{6}\b', t)} - set(allow.values()))
            if extra: bad.append('%s: 임의 HEX %s' % (f, ', '.join(extra)))
    for k, c in tm.get('categories', {}).items():
        col, band, pt = rgb(c['color']), rgb(c['band']), point(c['color'], sp.get('point'))
        sat = colorsys.rgb_to_hls(*[v / 255 for v in pt])[2]
        if hue_gap(hue(pt), hue(col)) > 4: bad.append('%s: 짝꿍 색의 색상이 카테고리 색과 다름' % k)
        if sat > .5: bad.append('%s: 짝꿍 색의 채도 %.2f > 0.50' % (k, sat))
        if ratio(pt, band) < 4.5: bad.append('%s: 짝꿍 색과 바탕의 대비 %.1f:1' % (k, ratio(pt, band)))
        if col in bar_colors(k, tm): bad.append('%s: 재생 바에 지금 작품의 색이 있음' % k)
        if len(sp.get('labels', {}).get(k, {})) != 5 and root == ROOT: bad.append('%s: 카테고리 이름이 5개 언어가 아님' % k)
    s = sp['shorts']; x0, y0, x1, y1 = s['safe']; m = s['map']; b = s['map_before']
    if m[0] != b[0] or m[1] > y1: bad.append('지도 칸 %s 이 위쪽 자리(%d)나 아래 안전 영역(%d)을 벗어남' % (m, b[0], y1))
    if not 1.03 <= (m[1] - m[0]) / (b[1] - b[0]) <= 1.15: bad.append('지도 확대가 살짝(1.03~1.15배)이 아님')
    if s['caption']['bottom'] > y1: bad.append('자막이 아래 안전 영역을 벗어남')
    return bad


# ── 그리기 ──
def _pil():
    from PIL import Image, ImageDraw, ImageFont
    return Image, ImageDraw, ImageFont


CJK = {'ko': 1, 'ja': 0, 'zh-CN': 2, 'zh-TW': 3}


def font(role, size, lang='en'):
    """영어는 확정 쇼츠의 글꼴. 그 밖의 언어는 기기의 Noto CJK (본 제목은 명조, 자막과 작은 글은 고딕)"""
    F = _pil()[2]
    if lang == 'en': return F.truetype(os.path.join(HERE, 'fonts', SPEC['fonts'][role]), size)
    f = {'title': 'NotoSerifCJK-Bold.ttc', 'caption': 'NotoSansCJK-Black.ttc', 'label': 'NotoSansCJK-Bold.ttc'}[role]
    for d in ('/usr/share/fonts/opentype/noto', '/usr/share/fonts/noto-cjk', '/usr/share/fonts/truetype/noto'):
        if os.path.exists(os.path.join(d, f)): return F.truetype(os.path.join(d, f), size, index=CJK[lang])
    raise SystemExit('글꼴이 없습니다: %s (fonts-noto-cjk 를 설치하세요)' % f)


def spaced(d, text, f, track):
    return sum(d.textlength(c, font=f) for c in text) + track * (len(text) - 1)


def put(im, layout, role, text, f, cx, cy, fill, track=0, shadow=0, left=None):
    """글 한 줄을 놓고, 화면보다 넓은 판에서 잰 실제 잉크 상자를 layout 에 적는다(잘린 글자는 여기서 드러난다)"""
    I, D, _ = _pil(); from PIL import ImageFilter
    P = 400; W, H = im.size; m = I.new('L', (W + 2 * P, H + 2 * P), 0); d = D.Draw(m)
    w = spaced(d, text, f, track) if track else d.textlength(text, font=f)
    x = (left if left is not None else cx - w / 2) + P; y = cy + P
    if track:
        for c in text: d.text((x, y), c, font=f, fill=255, anchor='ls'); x += d.textlength(c, font=f) + track
    else: d.text((x, y), text, font=f, fill=255, anchor='ls')
    b = m.getbbox(); cut = m.crop((P, P, P + W, P + H))
    if shadow:
        s = cut.filter(ImageFilter.GaussianBlur(shadow)).point(lambda v: min(255, int(v * 1.5)))
        im.paste((0, 0, 0), (0, max(2, shadow // 3)), s.point(lambda v: int(v * .8)))
    im.paste(fill, (0, 0), cut)
    layout['items'].append(dict(role=role, text=text, box=[b[0] - P, b[1] - P, b[2] - P, b[3] - P], color=hexa(fill), size=f.size))


def backdrop(th, size=None):
    """위아래 여백의 딥 틴트: band 에 color 를 은은하게. 확정 쇼츠와 같은 결이고 장식은 없다"""
    import numpy as np
    I = _pil()[0]; W, H = size or S['size']; m0, m1 = S['map']; y = np.arange(H)[:, None].astype(float)
    k = np.where(y < m0, (y / m0) ** 1.5, np.clip((H - y) / (H - m1), 0, 1) ** 1.5) * .26
    a = np.array(th['band'], float) * (.86 + .14 * (k / .26)) * (1 - k) + np.array(th['color'], float) * k
    a = np.repeat(a[:, None, :], W, 1) + np.random.default_rng(1).uniform(-.5, .5, (H, W, 1))       # 띠가 지지 않게 하는 반 단계 잔 점
    return I.fromarray(np.clip(a + .5, 0, 255).astype('uint8'))


def window(left, width=None, keep=None, src=(1920, 1080)):
    """예전 크롭 창 [left, left + width] → 새 창과 지도 칸의 높이. 창을 1/1.105 로 좁혀 지도가 커진다.
    keep = 꼭 보여야 하는 원본 x 범위(배, 도시 이름). 좁힌 창이 이 범위를 자르면 그만큼 비켜 선다"""
    width = width or S['window_before']; z = (S['map'][1] - S['map'][0]) / (S['map_before'][1] - S['map_before'][0])
    w = width / z; x = left + (width - w) / 2
    if keep:
        if keep[1] - keep[0] > w: w = min(width, keep[1] - keep[0]); x = keep[0]
        x = min(max(x, keep[1] - w), keep[0])
    x = min(max(0, x), src[0] - w)
    return x, w, min(S['map'][1] - S['map'][0], round(src[1] * S['size'][0] / w))


def place_map(im, plate, left, width=None, keep=None):
    I = _pil()[0]; x, w, h = window(left, width, keep, plate.size); W = im.width
    vis = min(plate.height, h * w / W)
    p = plate.convert('RGB').resize((W, h), I.LANCZOS, box=(x, 0, x + w, vis))
    f = I.linear_gradient('L').resize((W, 20)); m = I.new('L', (W, h), 255); m.paste(f, (0, 0)); im.paste(p, (0, S['map'][0]), m)
    return dict(window=[round(x, 1), round(w, 1)], map=[0, S['map'][0], W, S['map'][0] + h], zoom=round((width or S['window_before']) / w, 3))


def head(im, layout, th, episode, title, lang='en', label=None):
    """위쪽 '카테고리 · EPISODE 번호'(짝꿍 색) → 본 제목(아이보리) → 얇은 구분선(짝꿍 색)"""
    D = _pil()[1]; d = D.Draw(im); cx = S['center']; k, t, r = S['kicker'], S['title'], S['rule']
    f = font('label', k['size'], lang); put(im, layout, 'kicker', '%s · EPISODE %02d' % (label or SPEC['labels'][th['key']][lang], episode), f, cx, k['y'] + k['size'] * .36, th['point'], k['tracking'] if lang == 'en' else 2)
    z = t['size']
    while z > t['min'] and d.textlength(title, font=font('title', z, lang)) > t['max_width']: z -= 1
    put(im, layout, 'title', title, font('title', z, lang), cx, t['y'] + z * .34, rgb(SPEC['text']['title']), shadow=5)
    b = [cx - r['width'] // 2, r['y'], cx + r['width'] // 2, r['y'] + r['weight']]; d.rectangle([b[0], b[1], b[2] - 1, b[3] - 1], fill=th['point'])
    layout['items'].append(dict(role='rule', text='', box=b, color=hexa(th['point'])))


def badge(im, layout, th, text, lang='en', at=None):
    """핵심 배지. 한 장면에 하나만. 바탕은 band, 글과 테두리는 짝꿍 색"""
    I, D, _ = _pil(); b = S['badge']; f = font('label', b['size'], lang); x, y = at or (b['x'], b['y']); d = D.Draw(im)
    i = f.getbbox(text, anchor='ls'); w = i[2] - i[0] + 2 * b['pad'][0]; h = round(b['size'] * .74) + 2 * b['pad'][1]
    o = I.new('L', im.size, 0); D.Draw(o).rounded_rectangle([x, y, x + w, y + h], b['radius'], fill=224); im.paste(th['band'], (0, 0), o)
    d.rounded_rectangle([x, y, x + w, y + h], b['radius'], outline=th['point'], width=b['weight'])
    put(im, layout, 'badge', text, f, 0, y + h - b['pad'][1], th['point'], left=x + b['pad'][0] - i[0])
    layout['items'][-1]['frame'] = [x, y, x + w + 1, y + h + 1]


def wrap(text, f, width, d):
    out = []
    for part in text.split('\n'):
        line = ''
        for w in part.split(' '):
            t = (line + ' ' + w).strip()
            if line and d.textlength(t, font=f) > width: out.append(line); line = w
            else: line = t
        out.append(line)
    return out


def caption(im, layout, th, text, lang='en', strength=None):
    """자막. 54px 에서 시작해 적힌 줄 나눔 그대로 폭에 드는 가장 큰 크기를 쓰고, 40px 에서도 넘칠 때만 줄을 더 나눈다.
    글 뒤의 어둠은 대비 5.5:1 이 될 때까지 짙어진다(0.68~0.94). 영상에서는 한 자막이 떠 있는 동안 깜박이지 않게, 그 구간에서 가장 큰 layout['scrim'] 을 strength 로 넘긴다"""
    I, D, _ = _pil(); import numpy as np
    d = D.Draw(im); c = S['caption']; n = text.count('\n') + 1; z = c['size'][0]
    while z > c['size'][1] and len(wrap(text, font('caption', z, lang), c['max_width'], d)) > n: z -= 1
    f = font('caption', z, lang); L = wrap(text, f, c['max_width'], d); lead = round(z * c['leading'])
    top = c['bottom'] - lead * (len(L) - 1) - z; m0, m1 = layout['map'][1], layout['map'][3]
    # 글 뒤의 어둠: 지도 칸 아래쪽만 band 쪽으로 가라앉힌다
    a = np.asarray(im).astype(float); y = np.arange(im.height); k = np.clip((y - (top - c['scrim'] * .85)) / c['scrim'], 0, 1); k = k * k * (3 - 2 * k) * ((y >= m0) & (y < max(m1, S['map'][1])))
    deep = np.array(th['band'], float) * .45; half = c['max_width'] // 2; area = np.s_[max(0, top - 10):c['bottom'] + 10, S['center'] - half:S['center'] + half]
    for q in ([strength] if strength else [.68, .74, .8, .86, .9, .94]):
        o = a * (1 - q * k[:, None, None]) + deep * q * k[:, None, None]; v = o[area]
        if ratio((255, 255, 255), np.percentile(v.reshape(-1, 3), 97, axis=0)) >= 5.5: break
    layout['scrim'] = q; im.paste(I.fromarray(o.astype('uint8')))
    for i, t in enumerate(L): put(im, layout, 'caption', t, f, S['center'], c['bottom'] - round(z * .22) - lead * (len(L) - 1 - i), rgb(SPEC['text']['caption']), shadow=9)


def bar(im, layout, work, progress, box, chapters=None):
    """재생 바. 지난 구간은 또렷하게, 남은 구간은 옅게"""
    D = _pil()[1]; d = D.Draw(im); c = bar_colors(work, chapters=chapters); x0, y0, x1, y1 = box; n = len(c); w = (x1 - x0) / n; at = x0 + (x1 - x0) * progress; g = 2
    for i, v in enumerate(c):
        a, b = x0 + w * i, x0 + w * (i + 1) - (g if i < n - 1 else 0)
        under = im.getpixel((int((a + b) / 2), y0)); dim = tuple(round(p * .38 + q * .62) for p, q in zip(v, under))
        d.rectangle([a, y0, b - 1, y1 - 1], fill=dim)
        if at > a: d.rectangle([a, y0, min(b, at) - 1, y1 - 1], fill=v)
    r = (y1 - y0) * .95; cy = (y0 + y1) / 2; d.ellipse([at - r, cy - r, at + r, cy + r], fill=rgb(SPEC['text']['title']))
    layout['bar'] = list(box)


def compose(cfg, base='.'):
    I = _pil()[0]; th = theme(cfg['work']); im = backdrop(th); lg = cfg.get('lang', 'en')
    L = dict(work=cfg['work'], size=list(im.size), items=[]); L.update(place_map(im, I.open(os.path.join(base, cfg['plate'])), cfg['left'], cfg.get('width'), cfg.get('keep')))
    caption(im, L, th, cfg['caption'], lg); head(im, L, th, cfg['episode'], cfg['title'], lg, cfg.get('label'))
    if cfg.get('badge'): badge(im, L, th, cfg['badge'], lg, cfg.get('badge_at'))
    if cfg.get('bar'): bar(im, L, cfg['work'], cfg['bar']['progress'], cfg['bar']['box'])
    return im, L


def main(a):
    if a[:1] == ['tokens']:
        for k in theme_map()['categories']:
            t = theme(k); print('%-14s %-9s color %s  band %s  point %s (바탕과 %.1f:1)  재생 바 %s' % (k, t['clip'], hexa(t['color']), hexa(t['band']), hexa(t['point']), ratio(t['point'], t['band']), ' '.join(map(hexa, bar_colors(k)))))
    elif a[:1] == ['bar'] and len(a) > 1: print(bar_css(a[1]))
    elif a[:1] == ['compose'] and len(a) == 3:
        im, L = compose(json.load(open(a[1], encoding='utf-8')), os.path.dirname(os.path.abspath(a[1]))); im.save(a[2])
        json.dump(L, open(os.path.splitext(a[2])[0] + '.layout.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    else: raise SystemExit(__doc__)


if __name__ == '__main__': main(sys.argv[1:])
