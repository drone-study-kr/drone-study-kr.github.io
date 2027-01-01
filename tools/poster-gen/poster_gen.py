#!/usr/bin/env python3
"""우산노트 포스터 생성기 · v5.3 브랜드 문법
JSON 설정 하나로 유튜브 썸네일 1280×720, 쇼츠 0.2초 커버 1080×1920, A3 포스터 4961×3508 을 5개국어로 한꺼번에 만들고 검사한다.

  python3 poster_gen.py configs/samples.json                         전부
  python3 poster_gen.py configs/samples.json --only rome --format thumb --lang ko,en
  python3 poster_gen.py --selftest                                   일부러 어긴 예를 검사기가 잡는지 확인

결과: out/<편>/<편>_<규격>_<언어>.png, out/<편>/<편>_cover_<언어>_0.2s.mp4, out/report.json, out/REPORT.md, out/sheet_*.jpg
저장소의 다른 파일은 읽기만 한다: assets/theme-map.json(색), assets/usannote-logo-live.js · usannote-watermark.js(서명)."""
import argparse, base64, copy, glob, hashlib, io, json, os, shutil, struct, subprocess, sys, tempfile, time, zlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
from playwright.sync_api import sync_playwright
from scipy import ndimage

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
QA = {'QA-01': '규격(크기 · DPI)', 'QA-02': '제목 잘림 0', 'QA-03': '영문 1줄', 'QA-04': '없는 글자 0', 'QA-05': '배지 회피 여백', 'QA-06': '비 26방울 · 수직 · 꼬리', 'QA-07': '카테고리 색',
      'QA-08': '서명 0.85× · 자리 · 색', 'QA-09': '글자 대비 4.5:1', 'QA-10': '제목과 오브젝트 겹침', 'QA-11': '쇼츠 앱 단추 자리',
      'QA-12': '제목과 실루엣·폭발의 거리', 'QA-13': '인쇄 선명도'}


# v5.3 확정 수치. 검사는 spec.json 이 아니라 이 값과 견준다 — 설정을 느슨하게 고쳐도 검사가 함께 느슨해지지 않는다
V53 = {'size': {'thumb': (1280, 720, None), 'cover': (1080, 1920, None), 'a3': (4961, 3508, 300)}, 'rain': 26, 'tail': (34, 62), 'clear': 140, 'mark': .85, 'contrast': 4.5, 'apart': 12, 'zoom': 1.0, 'detail': .95, 'edge': 3.0}


def read(p): return json.load(open(p, encoding='utf-8'))
def uri(p, mime): return f'data:{mime};base64,' + base64.b64encode(open(p, 'rb').read()).decode()
def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def theme_of(ep, tm):
    cats = tm['categories']
    for key, c in cats.items():
        if key == ep.get('category') or ep.get('work') in c['works']: return dict(key=key, name=c['name'], clip=c['clip'], color=c['color'], band=c['band'])
    raise SystemExit(f"[{ep['id']}] theme-map.json 에서 작품을 찾지 못했습니다: {ep.get('work') or ep.get('category')}")


def check_config(cfg):
    er = []
    for ep in cfg['episodes']:
        t = ep.get('impact', '')
        if not t or '\n' in t or not t.isascii(): er.append(f"[{ep.get('id')}] impact 는 영문 1줄이어야 합니다: {t!r}")
        for l in cfg['langs']:
            if not ep.get('sub', {}).get(l, '').strip(): er.append(f"[{ep.get('id')}] sub.{l} 이 비었습니다")
        for f in ([ep['scene'][k].replace('{f}', fk) for k in ('plate', 'mask') for fk in cfg['formats']] if 'scene' in ep else [ep.get('object', '?')]):
            if not os.path.exists(os.path.join(HERE, f)): er.append(f"[{ep.get('id')}] 그림 파일이 없습니다: {f}")
    return er


class Cover:
    """글꼴에 글자가 실제로 들어 있는가"""
    def __init__(s, spec): s.spec, s.c = spec, {}
    def missing(s, text, font):
        if font not in s.c: s.c[font] = set(TTFont(os.path.join(HERE, 'fonts', font)).getBestCmap())
        return [ch for ch in text if ord(ch) not in s.c[font]]


class Stage:
    def __init__(s, spec, chrome=None):
        s.spec = spec; s.pw = sync_playwright().start()
        kw = dict(args=['--force-color-profile=srgb', '--disable-lcd-text', '--font-render-hinting=none'])
        if chrome: kw['executable_path'] = chrome
        s.br = s.pw.chromium.launch(**kw); s.pg = s.br.new_page(); s.err = []; s.pg.on('pageerror', lambda e: s.err.append(str(e)))
        s.pg.set_default_timeout(0)
        for f in ('assets/usannote-logo-live.js', 'assets/usannote-watermark.js'): s.pg.add_script_tag(path=os.path.join(ROOT, f))
        s.pg.add_script_tag(path=os.path.join(HERE, 'scene.js')); F = spec['fonts']; u = lambda n: uri(os.path.join(HERE, 'fonts', n), 'font/woff2')
        # 서명 안의 작은 0·1 도 기기 글꼴에 따라 달라지지 않게 같은 고정폭 글꼴을 물린다
        fl = [['PG Title', u(F['title']), '700'], ['PG Mark', u(F['watermark']), '700'], ['PG Rain', u(F['rain']), '800'], ['SFMono-Regular', u(F['rain']), '100 900']]
        s.pg.evaluate('([a,b]) => PG.init(a,b)', [spec, fl + [['PG Sub ' + l, u(n), '700'] for l, n in F['sub'].items()]])
    def base(s, fk, ep, th, langs):
        def src(n): p = os.path.join(HERE, n.replace('{f}', fk)); return uri(p, {'.png': 'image/png', '.webp': 'image/webp'}[os.path.splitext(p)[1].lower()])
        sc = ep.get('scene'); return s.pg.evaluate('([f,e,t,u,l,p]) => PG.base(f,e,t,u,l,p)', [dict(s.spec['formats'][fk], key=fk), ep, th, src(sc['mask'] if sc else ep['object']), langs, src(sc['plate']) if sc else None])
    def png(s, what): return base64.b64decode(s.pg.evaluate('w => PG.png(w)', what))
    def close(s): s.br.close(); s.pw.stop()


def arr(b): return np.asarray(Image.open(io.BytesIO(b)).convert('RGBA'))


def with_dpi(b, dpi):
    """화소를 다시 압축하지 않고 PNG 에 pHYs(인쇄 해상도) 만 끼워 넣는다"""
    d = b'pHYs' + struct.pack('>IIB', *[round(dpi / .0254)] * 2, 1); return b[:33] + struct.pack('>I', 9) + d + struct.pack('>I', zlib.crc32(d)) + b[33:]


def lum(c):
    c = c / 255.; c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); return c @ np.array([.2126, .7152, .0722])


def bbox(m):
    y, x = np.where(m.any(1))[0], np.where(m.any(0))[0]; return None if not len(y) else [int(x[0]), int(y[0]), int(x[-1]) + 1, int(y[-1]) + 1]


def badge_sim(ink, B, W, H):
    """실제 표시 폭마다 배지가 덮는 자리에 글이나 서명 화소가 몇 개 있는가"""
    def hit(w):
        z = W / w; s = B['sim']; x1, y1 = W - s['margin'] * z, H - s['margin'] * z; x0, y0 = x1 - s['w'] * z, y1 - s['h'] * z
        return int(ink[int(max(0, y0)):int(np.ceil(y1)), int(max(0, x0)):int(np.ceil(x1))].sum())
    need = next((w + 1 for w in range(1280, 139, -1) if hit(w)), 140)          # 이 폭부터는 어느 크기에서도 겹침 0
    return {'overlap_px': {str(w): hit(w) for w in B['widths']}, 'clear_from_width': need}


def qa_base(spec, F, th, base, final_bg, obj, rain, wm):
    """언어와 상관없는 겹의 검사. 그리는 쪽이 알려 준 값이 아니라 나온 화소를 잰다"""
    k, W, H, R = base['k'], F['w'], F['h'], {}
    # 비: 겹 그림에서 덩어리를 세고 폭과 높이를 잰다
    raw = rain[..., 3] > 3; d = 2 * round(k) + 1; lab, n = ndimage.label(ndimage.maximum_filter(raw, size=d) if k > 2 else raw, structure=np.ones((3, 3))); lab = lab * raw      # 숫자 0 속의 점이 따로 세어지지 않게 가까운 것은 한 덩어리로 본다
    ob = ndimage.find_objects(lab); tails, skew = [], 0
    for s in ob:
        on = rain[s][..., 3] > 3; c = on.sum(1); wide = c > c[len(c) // 4:len(c) // 2].max() + .5 * k; tails.append((np.argmax(wide) if wide.any() else len(c)) / k)          # 꼬리 = 숫자가 시작되기 전까지의 가는 부분
        t = on[:max(1, int(tails[-1] * k) - 2)]; c = [np.where(r)[0].mean() for r in t if r.any()]; skew = max(skew, max(c) - min(c)) if c else 9e9
    t0, t1 = V53['tail']; good = n == V53['rain'] and all(t0 - 2 <= t <= t1 + 2 for t in tails) and skew <= 1
    R['QA-06'] = (good, f"{n}방울, 꼬리 {min(tails, default=0):.0f}~{max(tails, default=0):.0f}u, 기울어짐 {skew:.0f}px")
    # 색: 오브젝트와 글이 없는 자리의 색조 = band, 정해진 6색 안의 값
    free = (obj[..., 3] == 0) & (rain[..., 3] == 0) & (wm[..., 3] == 0); gx = np.linspace(.03, .42, 5) if F['axis'][0] else np.linspace(.05, .9, 5); gy = np.linspace(.06, .9, 5) if F['axis'][0] else np.linspace(.02, .1, 3)
    band = rgb(th['band']); best = 9
    for x in gx:
        for y in gy:
            s = np.s_[int(y * H) - int(6 * k):int(y * H) + int(6 * k), int(x * W) - int(6 * k):int(x * W) + int(6 * k)]; p = final_bg[s][free[s]][:, :3]
            if len(p) < 30: continue
            m = p.mean(0); best = min(best, float(np.abs(m / m.max() - band / band.max()).max()))
    R['QA-07'] = (best < .05, f"{th['clip']} {th['color']} / {th['band']}, 색조 차이 {best:.3f}")
    # 서명
    a = wm[..., 3]; b = bbox(a > 20); ratio = base['wmRatio']; r, d = W - b[2], H - b[3]; tx = a[:, int(b[0] + (b[2] - b[0]) * .45):b[2]]; op = np.percentile(tx[tx > 90], 70) / 255 if (tx > 90).any() else 0
    c = wm[:, int(b[0] + (b[2] - b[0]) * .45):b[2]][tx > 110][:, :3].mean(0) if (tx > 110).any() else np.zeros(3); left = int((a[:, :W // 2] > 0).sum()) if F['axis'][0] else int((a[H // 2:, :W // 4] > 0).sum())
    ok = abs(ratio - V53['mark']) < .02 and abs(r - F['wm']['right'] * k) <= 1 and abs(d - F['wm']['bottom'] * k) <= 1 and left == 0 and .45 <= op <= .55 and np.abs(c - rgb('#D3D7DE')).max() <= 6
    R['QA-08'] = (ok, f"{ratio:.3f}×, 오른쪽 {r}px · 아래 {d}px, 글씨 {op * 100:.0f}%")
    return R


def qa_lang(spec, fk, F, base, obj, wm, bg, text, info, png, cover, lang, scene=False):
    k, W, H, P, R = base['k'], F['w'], F['h'], info['pad'], {}; im = Image.open(io.BytesIO(png)); dpi = im.info.get('dpi', (0, 0))[0]
    z = V53['size'][fk]; R['QA-01'] = (im.size == z[:2] and im.format == 'PNG' and (not z[2] or abs(dpi - z[2]) < 1), f"{im.size[0]}×{im.size[1]}" + (f" @{dpi:.0f}dpi" if 'dpi' in F else ''))
    on = text[..., 3] > 20; inside = on[P:P + H, P:P + W]; out = int(on.sum() - inside.sum()); T = F['text']; b = bbox(inside) or [0, 0, 0, 0]
    lim = [T['x'] * k - 2, 0, (T['x'] + T['w']) * k + 2, H]; fits = info['title']['fits'] and info['sub']['fits']
    good = out == 0 and fits and b[0] >= lim[0] and b[2] <= lim[2] and b[1] > 8 * k and b[3] < H - 8 * k
    R['QA-02'] = (good, f"화면 밖 {out}px, 글 상자 x {b[0]}~{b[2]}(한계 {lim[2]:.0f}), 제목 {info['title']['fs']:.0f}u · 아랫줄 {info['sub']['fs']:.0f}u" + ('' if fits else ' · 최소 크기로도 넘침'))
    tb, sb = info['title']['box'], info['sub']['box']; row = inside[:int((tb[3] + sb[1]) / 2)].any(1); bands = int((np.diff(np.r_[0, row.astype(int), 0]) == 1).sum())
    R['QA-03'] = (bands == 1 and info['title']['text'].isascii(), f"{info['title']['text']} · {bands}줄")
    ms = cover.missing(info['title']['text'], spec['fonts']['title']) + cover.missing(info['sub']['text'], spec['fonts']['sub'][lang]); R['QA-04'] = (not ms, '없음' if not ms else '빠진 글자 ' + ' '.join(ms))
    ink = inside | (wm[..., 3] > 20)
    if F.get('badge'):
        B = spec['badge']; n = int(ink[H - round(V53['clear'] * k):, W // 2:].sum()); cl = H - bbox(ink[:, W // 2:])[3]
        R['QA-05'] = (n == 0, f"아래 {V53['clear']}px 안의 글·서명 {n}px, 실제 여백 {cl}px"); sim = badge_sim(ink, B, W, H)
    else: sim = None
    # 글자 대비: 글 화소마다 바로 뒤 배경과 견준다. 아래 5% 값
    s = np.s_[b[1]:b[3], b[0]:b[2]]; core = text[P:P + H, P:P + W][s][..., 3] > 230; f, g = lum(text[P:P + H, P:P + W][s][core][:, :3].astype(float)), lum(bg[s][core][:, :3].astype(float)); cr = (np.maximum(f, g) + .05) / (np.minimum(f, g) + .05); v = float(np.percentile(cr, 5)) if len(cr) else 0
    R['QA-09'] = (v >= V53['contrast'], f"{v:.1f}:1")
    o = int((inside & (obj[..., 3] > 64)).sum()); R['QA-10'] = (o == 0, f"{o}px")
    if 'safe' in F:
        q = [v * k for v in F['safe']]; m = ink.copy(); m[int(q[1]):int(q[3]), int(q[0]):int(q[2])] = False; R['QA-11'] = (not m.any(), f"밖으로 나간 글·서명 {int(m.sum())}px")
    if scene:
        f, h = gap(inside, obj, k); R['QA-12'] = (min(f, h) >= V53['apart'], f"실루엣까지 {f:.0f}u, 폭발·해까지 {h:.0f}u(하한 {V53['apart']}u)")
        if 'dpi' in F: d, e = sharp(bg, text, [int(v) for v in b], obj, P); R['QA-13'] = (base['zoom'] <= V53['zoom'] and d >= V53['detail'] and e <= V53['edge'], f"장면 원본 {base['source'][0]}×{base['source'][1]}(실효 {F['dpi'] / base['zoom']:.0f}dpi), 잔 무늬 {d:.2f}(하한 {V53['detail']}), 글자 가장자리 {e:.0f}px")
    return R, sim


def gap(inside, obj, k):
    """글 화소에서 가장 가까운 병사·상륙정(R)과 폭발·해(G)까지의 거리(u)"""
    n = max(1, int(k)); t = ndimage.maximum_filter(inside, n)[::n, ::n]; o = []
    for c in (0, 1):
        m = (obj[..., 3] > 64) & (obj[..., c] > 127); m = ndimage.maximum_filter(m, n)[::n, ::n]; o.append(float(ndimage.distance_transform_edt(~m)[t].min()) * n / k if m.any() and t.any() else 9e9)
    return o


def sharp(bg, text, box, obj, P):
    """인쇄 선명도. 늘린 그림은 가장 잔 무늬가 비어 있으므로, 잔 무늬와 그 두 배 크기 무늬의 세기를 견준다(실측: 그대로 그린 장면 1.2, 1.25배 늘리면 0.8, 2배 0.4). 글자는 가장자리가 10%에서 90%로 바뀌는 데 걸리는 화소 수"""
    y = Image.fromarray((bg[..., :3].astype('f4') @ np.array([.299, .587, .114], 'f4')).astype('f4')); W, H = y.size
    half, quart = y.resize((W // 2, H // 2), Image.BOX), y.resize((W // 4, H // 4), Image.BOX); a = np.abs(np.asarray(y) - np.asarray(half.resize((W, H), Image.BICUBIC))); b = np.abs(np.asarray(half) - np.asarray(quart.resize(half.size, Image.BICUBIC)))
    fig = (obj[..., 0] > 127) & (obj[..., 3] > 64); m = ndimage.maximum_filter(fig[::4, ::4], 9) & ~ndimage.minimum_filter(fig[::4, ::4], 9); m = np.repeat(np.repeat(m, 4, 0), 4, 1); m = np.pad(m, ((0, max(0, H - m.shape[0])), (0, max(0, W - m.shape[1]))))[:H, :W]; h = m[::2, ::2][:b.shape[0], :b.shape[1]]
    d = float(np.percentile(a[m], 99) / max(1e-3, np.percentile(b[:h.shape[0], :h.shape[1]][h], 99)))
    t = text[P + box[1]:P + box[3], P + box[0]:P + box[2], 3].astype(float) / 255; w = []
    for r in t[:: max(1, len(t) // 60)]:
        for i in np.where((r[:-1] < .1) & (r[1:] >= .1))[0]:
            j = np.where(r[i + 1:i + 40] >= .9)[0]; w += [int(j[0]) + 1] if len(j) else []
    return d, float(np.median(w)) if w else 99.


def clip(png, F, path):
    """쇼츠 맨 앞에 붙이는 0.2초 영상(소리 없는 트랙 포함). 확정 쇼츠와 같은 30fps · H.264 · 48kHz 스테레오"""
    c = F['clip']; d = c['frames'] / c['fps']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-loop', '1', '-framerate', str(c['fps']), '-i', png, '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-frames:v', str(c['frames']), '-t', f'{d:.4f}', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
                    '-c:v', 'libx264', '-crf', '11', '-preset', 'veryfast', '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', path], check=True)
    n = subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=nb_read_frames,width,height', '-of', 'csv=p=0', path], capture_output=True, text=True).stdout.strip(); return n


def run(spec, cfg, out, only=None, fmts=None, langs=None, chrome=None, quiet=False, save=True):
    tm = read(os.path.join(ROOT, 'assets', 'theme-map.json')); er = check_config(cfg)
    if er: raise SystemExit('설정 오류\n  ' + '\n  '.join(er))
    cover, st, rep = Cover(spec), Stage(spec, chrome), []
    try:
        for ep in cfg['episodes']:
            if only and ep['id'] not in only: continue
            th = theme_of(ep, tm); d = os.path.join(out, ep['id']); os.makedirs(d, exist_ok=True) if save else None
            for fk in cfg['formats']:
                if fmts and fk not in fmts: continue
                F, t0 = spec['formats'][fk], time.time(); base = st.base(fk, ep, th, cfg['langs']); obj, rain, wm, bg = (arr(st.png(w)) for w in ('obj', 'rain', 'wm', 'c'))
                common = qa_base(spec, F, th, base, bg, obj, rain, wm)
                for l in cfg['langs']:
                    if langs and l not in langs: continue
                    info = st.pg.evaluate('l => PG.lang(l)', l); png = st.png('final'); png = with_dpi(png, F['dpi']) if 'dpi' in F else png; text = arr(st.png('text'))
                    q, sim = qa_lang(spec, fk, F, base, obj, wm, bg, text, info, png, cover, l, 'scene' in ep); q.update(common); name = f"{ep['id']}_{fk}_{l}"; row = dict(file=name + '.png', episode=ep['id'], format=fk, lang=l, theme=th['key'], bytes=len(png), sha256=hashlib.sha256(png).hexdigest(), upscale=round(base['zoom'], 2), qa={a: dict(ok=bool(q[a][0]), note=q[a][1]) for a in sorted(q)}, badge_sim=sim)
                    if save:
                        p = os.path.join(d, name + '.png'); open(p, 'wb').write(png)
                        if 'clip' in F and shutil.which('ffmpeg'): row['clip'] = clip(p, F, p[:-4] + '_0.2s.mp4'); assert row['clip'].startswith('1080,1920,6'), row['clip']
                    rep.append(row)
                    if not quiet: bad = [a for a in row['qa'] if not row['qa'][a]['ok']]; print(('✗ ' + ','.join(bad)) if bad else '✓', name, f'{len(png) / 1e6:.1f}MB', flush=True)
                if not quiet: print(f'   {ep["id"]} {fk} {time.time() - t0:.0f}초', flush=True)
        if st.err: raise SystemExit('화면 오류: ' + ' / '.join(st.err))
    finally: st.close()
    return rep


def sheets(rep, out, spec):
    """한눈에 보는 모음. 썸네일은 휴대폰에서 보이는 320px 폭 모음도 만든다"""
    f = ImageFont.truetype(sorted(glob.glob('/usr/share/fonts/**/DejaVuSans.ttf', recursive=True))[0], 15) if glob.glob('/usr/share/fonts/**/DejaVuSans.ttf', recursive=True) else ImageFont.load_default()
    for fk, cw in (('thumb', 426), ('cover', 250), ('a3', 426)):
        rows = [r for r in rep if r['format'] == fk]
        if not rows: continue
        eps, ls = list(dict.fromkeys(r['episode'] for r in rows)), [l for l in LANGS if any(r['lang'] == l for r in rows)]; F = spec['formats'][fk]; ch = round(cw * F['h'] / F['w']); im = Image.new('RGB', (len(ls) * (cw + 12) + 12, len(eps) * (ch + 34) + 12), '#15161a'); g = ImageDraw.Draw(im)
        for r in rows:
            x, y = 12 + ls.index(r['lang']) * (cw + 12), 12 + eps.index(r['episode']) * (ch + 34); im.paste(Image.open(os.path.join(out, r['episode'], r['file'])).convert('RGB').resize((cw, ch), Image.LANCZOS), (x, y)); g.text((x, y + ch + 6), f"{r['episode']} · {r['lang']}", fill='#aab', font=f)
        im.save(os.path.join(out, f'sheet_{fk}.jpg'), quality=90)


def compare(rep, out, spec):
    """썸네일을 언어끼리 견주는 JPG: 640px 다섯 장과, 휴대폰·추천 목록에서 보이는 크기에 시간 배지를 얹은 줄"""
    def face(z): p = sorted(glob.glob('/usr/share/fonts/**/NotoSansCJK-Medium.ttc', recursive=True) + glob.glob('/usr/share/fonts/**/NotoSansCJK-Regular.ttc', recursive=True) + glob.glob('/usr/share/fonts/**/DejaVuSans.ttf', recursive=True)); return ImageFont.truetype(p[0], z, index=1 if p[0].endswith('ttc') else 0) if p else ImageFont.load_default()
    f, s, name = face(20), face(15), {'ko': '한국어', 'en': 'English', 'ja': '日本語', 'zh-TW': '繁體中文', 'zh-CN': '简体中文'}; B = spec['badge']['sim']
    for e in dict.fromkeys(r['episode'] for r in rep):
        rows = [r for r in rep if r['episode'] == e and r['format'] == 'thumb']
        if not rows: continue
        im = Image.new('RGB', (2 * 640 + 60, 3 * 408 + 210), '#15161a'); g = ImageDraw.Draw(im)
        for i, r in enumerate(rows):
            p = Image.open(os.path.join(out, e, r['file'])).convert('RGB'); x, y = 20 + i % 2 * 660, 20 + i // 2 * 408; bad = [a for a in r['qa'] if not r['qa'][a]['ok']]; im.paste(p.resize((640, 360), Image.LANCZOS), (x, y)); g.text((x, y + 364), f"{name[r['lang']]} · {r['lang']}", fill='#dfe3ea', font=f); g.text((x + 640, y + 368), ('불합격 ' + ', '.join(bad)) if bad else f"검사 {len(r['qa'])}건 합격", fill='#e0867a' if bad else '#8fbf9a', font=s, anchor='ra')
            w = 246; x, y = 20 + i * 264, 3 * 408 + 50; im.paste(p.resize((w, round(w * 9 / 16)), Image.LANCZOS), (x, y)); q = [x + w - B['margin'] - B['w'], y + round(w * 9 / 16) - B['margin'] - B['h'], x + w - B['margin'], y + round(w * 9 / 16) - B['margin']]; g.rounded_rectangle(q, 4, fill='#0c0c0c'); g.text(((q[0] + q[2]) / 2, (q[1] + q[3]) / 2), spec['badge']['text'], fill='#fff', font=face(12), anchor='mm')
        g.text((20, 3 * 408 + 20), '폭 246px 로 줄이고 재생 시간 배지를 얹은 모습(배지는 모의)', fill='#9aa3b2', font=s); im.save(os.path.join(out, f'compare_{e}_thumb.jpg'), quality=93)


def report(rep, out, spec):
    bad = [(r['file'], a, q['note']) for r in rep for a, q in r['qa'].items() if not q['ok']]; n = sum(len(r['qa']) for r in rep); L = ['# 생성 · 검사 보고', '', f"v{spec['version']} · {len(rep)}장 · 검사 {n}건 · 불합격 {len(bad)}건", '', '| 검사 | 합격 | 재어 본 값(예) |', '|---|---|---|']
    for a, t in QA.items():
        q = [r['qa'][a] for r in rep if a in r['qa']]
        if q: L.append(f"| {a} {t} | {sum(v['ok'] for v in q)}/{len(q)} | {q[0]['note']} |")
    if bad: L += ['', '## 불합격', ''] + [f'- {f} · {a} · {m}' for f, a, m in bad]
    s = [r for r in rep if r['badge_sim']]
    if s:
        L += ['', f"## `{spec['badge']['text']}` 배지 시뮬레이션(참고 · 합격 여부에 넣지 않음)", '', '유튜브 데스크톱 웹에서 잰 배지 크기를 표시 폭마다 얹어, 글이나 서명 화소가 가려지는지 센다.', '', '| 표시 폭 | 가려진 화소(가장 나쁜 장) |', '|---|---|']
        L += [f"| {w}px | {max(r['badge_sim']['overlap_px'][str(w)] for r in s)} |" for w in spec['badge']['widths']] + ['', f"겹침이 0이 되는 표시 폭: {max(r['badge_sim']['clear_from_width'] for r in s)}px 이상"]
    open(os.path.join(out, 'REPORT.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n'); json.dump(rep, open(os.path.join(out, 'report.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); return bad, n


def selftest(spec, cfg, chrome):
    """일부러 어긴 예: 검사마다 하나씩. 걸려야 하는 검사가 걸리지 않으면 실패"""
    one = lambda **k: dict(cfg, episodes=[dict(copy.deepcopy(cfg['episodes'][1]), **k)], langs=['ko'], formats=['thumb']); ok = True
    def s(f): x = copy.deepcopy(spec); f(x); return x
    def put(p, v):
        def f(x):
            for a in p[:-1]: x = x[a]
            x[p[-1]] = v
        return f
    T = ['formats', 'thumb']
    cases = [('정상', None, spec, one()), ('긴 제목이 칸을 넘침', 'QA-02', spec, one(impact='THE ENTIRE HISTORY OF THE ROMAN EMPIRE')), ('제목이 화면 밖으로', 'QA-02', s(put(T + ['text', 'x'], -40)), one()),
             ('규격과 다른 크기', 'QA-01', s(put(T + ['w'], 1278)), one()), ('글꼴에 없는 글자', 'QA-04', spec, one(sub={'ko': '로마 제국 𰻞'})), ('서명이 배지 자리에', 'QA-05', s(put(T + ['wm', 'bottom'], 30)), one()), ('비 25방울', 'QA-06', s(put(['rain', 'count'], 25)), one()),
             ('꼬리가 짧음', 'QA-06', s(put(['rain', 'tail'], [20, 30])), one()), ('서명 1.0×', 'QA-08', s(put(['watermark', 'scale'], 1)), one()), ('어두운 제목', 'QA-09', s(put(['title', 'ivory'], ['#40302C', '#40302C'])), one()), ('오브젝트가 제목을 덮음', 'QA-10', s(put(T + ['object'], [200, 22, 656, 676])), one()),
             ('커버 글이 단추 자리에', 'QA-11', s(put(['formats', 'cover', 'wm', 'right'], 20)), dict(one(), formats=['cover']))]
    for t, want, sp, c in cases:
        r = run(sp, c, '', chrome=chrome, quiet=True, save=False)[0]['qa']; hit = [a for a in r if not r[a]['ok']]; good = (not hit) if want is None else want in hit; ok &= good; print('✓' if good else '✗', t, '→', ', '.join(hit) or '불합격 0')
    # 장면을 까는 편: 제목이 실루엣 쪽으로 밀림 · 불꽃 바로 옆 · 작은 그림을 늘려 쓴 A3
    sc = read(os.path.join(HERE, 'configs', 'normandy.json'))['episodes'][0]; big = dict(one(), episodes=[sc]); low = dict(big, episodes=[dict(sc, scene=dict(sc['scene'], plate='objects/normandy-thumb.webp'))], formats=['a3'])
    tmp = tempfile.mkdtemp(); p = Image.open(os.path.join(HERE, 'objects', 'normandy-a3.webp')); p.resize((p.width * 2 // 3, p.height * 2 // 3), Image.LANCZOS).resize(p.size, Image.LANCZOS).save(tmp + '/up.webp', quality=93, method=0); fake = dict(big, episodes=[dict(sc, scene=dict(sc['scene'], plate=tmp + '/up.webp'))], formats=['a3'])
    for t, want, sp, c in [('장면 정상', None, spec, big), ('제목이 병사를 덮음', 'QA-10', s(put(T + ['text', 'x'], 330)), big), ('제목이 불꽃에 붙음', 'QA-12', s(put(T + ['text', 'x'], 112)), big), ('장면 A3 정상', None, spec, dict(big, formats=['a3'])), ('작은 그림을 늘려 쓴 A3', 'QA-13', spec, low), ('미리 1.5배 늘려 저장한 그림', 'QA-13', spec, fake)]:
        r = run(sp, c, '', chrome=chrome, quiet=True, save=False)[0]['qa']; hit = [a for a in r if not r[a]['ok']]; good = (not hit) if want is None else want in hit; ok &= good; print('✓' if good else '✗', t, '→', ', '.join(hit) or '불합격 0', '·', r.get('QA-13', r['QA-12'])['note'])
    # 색: 검사기가 다른 카테고리의 색을 알아보는가
    tm = read(os.path.join(ROOT, 'assets', 'theme-map.json')); seen = {}
    for key, c in tm['categories'].items():
        r = run(spec, one(work=None, category=key), '', chrome=chrome, quiet=True, save=False)[0]['qa']['QA-07']; seen[c['clip']] = r['ok']; ok &= r['ok']
    print('✓' if all(seen.values()) and len(seen) == 6 else '✗', '카테고리 색 6종 →', ', '.join(seen)); ok &= len(seen) == 6
    for t, c in (('두 줄 제목', one(impact='THE ROMAN\nEMPIRE')), ('한글 제목', one(impact='로마')), ('빈 언어', one(sub={'ko': ''}))): e = bool(check_config(c)); ok &= e; print('✓' if e else '✗', t, '→ 설정 단계에서 멈춤')
    print('자가 점검', '통과' if ok else '실패'); return ok


def main():
    p = argparse.ArgumentParser(); p.add_argument('config', nargs='?', default=os.path.join(HERE, 'configs', 'samples.json')); p.add_argument('--out', default=os.path.join(HERE, 'out')); p.add_argument('--selftest', action='store_true')
    for a in ('only', 'format', 'lang'): p.add_argument('--' + a, type=lambda s: s.split(','))
    p.add_argument('--badge-clear', type=int, help='배지 회피 여백(px)을 바꿔 본다. 기본은 spec.json 의 140'); p.add_argument('--chrome', help='크롬 실행 파일(playwright install 을 하지 않은 기기)'); a = p.parse_args(); spec, cfg = read(os.path.join(HERE, 'spec.json')), read(a.config)
    if a.badge_clear: spec['badge']['clear'] = spec['formats']['thumb']['wm']['bottom'] = a.badge_clear
    if a.selftest: sys.exit(0 if selftest(spec, cfg, a.chrome) else 1)
    os.makedirs(a.out, exist_ok=True); rep = run(spec, cfg, a.out, a.only, a.format, a.lang, a.chrome); sheets(rep, a.out, spec); compare(rep, a.out, spec); bad, n = report(rep, a.out, spec); print(f'{len(rep)}장 · 검사 {n}건 · 불합격 {len(bad)}건 → {a.out}/REPORT.md'); sys.exit(1 if bad else 0)


if __name__ == '__main__': main()
