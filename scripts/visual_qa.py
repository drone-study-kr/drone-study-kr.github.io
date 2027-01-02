#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""썸네일 · 영상 · 쇼츠 자동 검수 (V03, 색 이름은 C02)

  Q1 카테고리 색   썸네일과 영상의 바탕 색조가 서로 같고, 그 작품의 theme-map.json 색과 같은가(파일 이름에 든 색 이름도 본다)
  Q2 자막 대비     글자와 바로 둘레 바탕의 명암비 4.5:1 이상. 바탕은 가장 불리한 10% 로 잰다
  Q3 UI 가림       글자가 쇼츠 안전 영역(X 110~800 · Y 270~1,248)이나 썸네일의 재생 시간 자리(아래 140px)를 침범하지 않고, 글끼리 겹치지 않는가
  Q4 글자 잘림     글자가 화면 끝에 닿거나 제 칸보다 넓지 않은가
  Q5 포인트 색     제목은 아이보리/화이트, 포인트 색은 카테고리 · 회차, 구분선, 배지에만

  python3 scripts/visual_qa.py 꾸러미.json [...]      영상 꾸러미 검사. 🔴 이 있으면 종료 코드 1
  python3 scripts/visual_qa.py --clean ww1-map,roman-empire-map    세로 촬영 화면(?clean=1)을 1080×1920 으로 열어 검사
  python3 scripts/visual_qa.py --selftest             일부러 어긋난 예를 모두 잡는지 확인

꾸러미 모양(그림과 영상의 주소는 이 파일이 있는 곳에서 센다)
  {"work": "exploration-map", "kind": "shorts",            kind: shorts(1080×1920) · wide(1920×1080)
   "thumb": "cover.png", "video": "short.mp4",              둘 중 하나만 있어도 되지만 Q1 의 서로 견주기는 빠진다
   "brand": [0, 60, 1080, 200], "brand_at": 2.0,            (선택) 카테고리 색을 재는 자리와 시각
   "thumb_texts": [글 …],
   "frames": [{"at": 1.8, "texts": [글 …]}]}                 at 은 초. 그림 파일이면 "image": "frame.png"
  글 = {"kind": "title|kicker|rule|badge|caption", "box": [x, y, 너비, 높이], "color": [r, g, b], "need": 글이 차지할 너비}
  scripts/usan_visual.py 의 title_block · caption 이 돌려주는 값을 그대로 넣으면 된다

재지 못한 것은 통과로 적지 않고 🟡 로 남긴다.
"""
import argparse, io, json, math, os, re, subprocess, sys, tempfile

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import usan_visual as V

RED, YEL, GRN = 'red', 'yellow', 'green'
MARK = {RED: '🔴', YEL: '🟡', GRN: '🟢'}
CONTRAST, HUE, THUMB_CLEAR = 4.5, 28, 140 / 720
NAME = {'kicker': '카테고리 · 회차', 'title': '제목', 'rule': '구분선', 'badge': '배지', 'caption': '자막'}


# ───────── 색 계산 ─────────
def lin(c):
    c = np.asarray(c, float) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def lum(c):
    return lin(c) @ np.array([.2126, .7152, .0722])


def ratio(a, b):
    a, b = max(a, b), min(a, b)
    return (a + .05) / (b + .05)


def lab(c):
    x = lin(c) @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]]) / np.array([.95047, 1, 1.08883])
    f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def hue(c):
    _, a, b = lab(np.array(c, float))
    return math.degrees(math.atan2(b, a)) % 360


def gap(a, b):
    return abs((a - b + 180) % 360 - 180)


def brand_of(im, box=None):
    """그림 바탕의 카테고리 색 이름과 색조. 어두운 바탕의 평균 색조를 6색의 딥 틴트와 견준다. 색이 거의 없으면 (None, None)"""
    a = np.asarray(im.convert('RGB').resize((max(1, im.width // 4), max(1, im.height // 4)), Image.BILINEAR))
    if box:
        x, y, w, h = [round(v / 4) for v in box]
        a = a[y:y + h, x:x + w]
    L = lab(a.reshape(-1, 3))
    L = L[(L[:, 0] > 3) & (L[:, 0] < 45)]
    if len(L) < 50:
        return None, None
    m = L.mean(0)
    if math.hypot(m[1], m[2]) < 4:
        return None, None
    h = math.degrees(math.atan2(m[2], m[1])) % 360
    T = V.theme()
    return min(T.token, key=lambda n: gap(h, hue(V.rgb(T.cat(n)['band'])))), h


# ───────── 글자 재기 ─────────
def grow(m, r):
    o = m.copy()
    for _ in range(r):
        p = np.pad(o, 1)
        o = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return o


def measure(a, t):
    """글 상자 둘레에서 글자 화소를 찾아 명암비와 실제 색을 잰다. 글자를 찾지 못하면 None"""
    x, y, w, h = [int(round(v)) for v in t['box']]
    H, W = a.shape[:2]
    p = 12
    x0, y0, x1, y1 = max(0, x - p), max(0, y - p), min(W, x + w + p), min(H, y + h + p)
    if x1 - x0 < 4 or y1 - y0 < 4:
        return None
    c = a[y0:y1, x0:x1].astype(float)
    if t.get('color'):
        ink = np.abs(c - np.array(t['color'][:3], float)).max(-1) <= 34
        near = np.abs(c - np.array(t['color'][:3], float)).max(-1) <= 80
    else:
        l = lum(c)
        cut = (np.percentile(l, 2) + np.percentile(l, 98)) / 2
        ink, near = l > cut, l > cut * .7
    inner = np.zeros_like(ink)
    inner[y - y0:y - y0 + h, x - x0:x - x0 + w] = True
    ink &= inner
    if ink.sum() < 30:
        return None
    ring = grow(ink, max(4, min(10, round(h * .14)))) & ~grow(ink, 2) & ~(near & inner)
    if ring.sum() < 30:
        return None
    col = np.median(c[ink], 0)
    li, lb = float(lum(col)), lum(c[ring])
    worst = float(np.percentile(lb, 90 if li > np.median(lb) else 10))
    return dict(ratio=ratio(li, worst), color=col, ink=ink, at=(x0, y0))


def check_texts(a, texts, kind, work, add, where):
    """Q2~Q5. a 는 그림 배열, kind 는 shorts · wide · cover(쇼츠 커버) · thumb"""
    H, W = a.shape[:2]
    pt = np.array(V.theme().point(work), float)
    ux, uy = W / 1080, H / 1920
    if kind == 'shorts':
        s = V.SHORTS['safe']
        safe, why = (s[0] * ux, s[1] * uy, s[2] * ux, s[3] * uy), '쇼츠 안전 영역'
    elif kind == 'cover':
        safe, why = (W * .04, H * .06, W * .96, H * .85), '커버 가장자리'
    elif kind == 'thumb':
        safe, why = (0, 0, W, H * (1 - THUMB_CLEAR)), '재생 시간 자리'
    else:
        safe, why = (W * .05, H * .05, W * .95, H * .93), '영상 안전 영역'
    for t in texts:
        x, y, w, h = t['box']
        n = '%s %s%s' % (where, NAME.get(t['kind'], t['kind']), ' "%s"' % t['text'][:28] if t.get('text') else '')
        out = [v for v in ('왼쪽 %d' % (safe[0] - x) if x < safe[0] - 1 else '', '위 %d' % (safe[1] - y) if y < safe[1] - 1 else '',
                           '오른쪽 %d' % (x + w - safe[2]) if x + w > safe[2] + 1 else '', '아래 %d' % (y + h - safe[3]) if y + h > safe[3] + 1 else '') if v]
        add('Q3', RED if out else GRN, n, '%s 밖으로 %spx' % (why, ' · '.join(out)) if out else '가림 0px')
        room = (safe[2] - safe[0]) if kind != 'thumb' else W
        cut = x <= 1 or y <= 1 or x + w >= W - 1 or y + h >= H - 1
        over = t.get('need', 0) > room + 1 or t.get('clip', 0) > 1
        add('Q4', RED if cut or over else GRN, n, '화면 끝에서 잘림' if cut else '글이 칸보다 %dpx 넘침' % max(t.get('need', 0) - room, t.get('clip', 0)) if over else '잘림 0')
        if t['kind'] == 'rule':
            x, y, w, h = [int(round(v)) for v in t['box']]
            c = np.median(a[y:y + max(1, h), x:x + w].reshape(-1, 3), 0)
            d = float(np.linalg.norm(lab(c) - lab(pt)))
            add('Q5', RED if d > 14 else GRN, n, '포인트 색이 아님(rgb %s)' % ','.join('%d' % v for v in c) if d > 14 else '포인트 색')
            continue
        m = measure(a, t)
        if not m:
            add('Q2', YEL, n, '글자 화소를 찾지 못해 재지 못함')
            continue
        add('Q2', RED if m['ratio'] < CONTRAST else GRN, n, '명암비 %.1f:1' % m['ratio'] + (' (4.5 미만)' if m['ratio'] < CONTRAST else ''))
        L = lab(m['color'])
        chroma, d = math.hypot(L[1], L[2]), float(np.linalg.norm(L - lab(pt)))
        if t['kind'] in ('kicker', 'badge'):
            add('Q5', RED if d > 14 else GRN, n, '포인트 색이 아님(rgb %s)' % ','.join('%d' % v for v in m['color']) if d > 14 else '포인트 색')
        else:
            bad = chroma > 16 or L[0] < 80
            add('Q5', RED if bad else GRN, n, '아이보리/화이트가 아님(rgb %s)' % ','.join('%d' % v for v in m['color']) if bad else '아이보리/화이트')
    for i, p in enumerate(texts):
        for q in texts[i + 1:]:
            a_, b_ = p['box'], q['box']
            ox, oy = min(a_[0] + a_[2], b_[0] + b_[2]) - max(a_[0], b_[0]), min(a_[1] + a_[3], b_[1] + b_[3]) - max(a_[1], b_[1])
            if ox > 1 and oy > 1:
                add('Q3', RED, where, '%s 와 %s 가 %d×%dpx 겹침' % (NAME.get(p['kind'], p['kind']), NAME.get(q['kind'], q['kind']), ox, oy))


# ───────── 꾸러미 ─────────
def grab(video, at):
    with tempfile.TemporaryDirectory() as d:
        f = os.path.join(d, 'f.png')
        r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(at), '-i', video, '-frames:v', '1', '-y', f], capture_output=True, text=True)
        if not os.path.exists(f):
            raise RuntimeError('%s 초 화면을 꺼내지 못함 %s' % (at, r.stderr[-200:]))
        return Image.open(f).convert('RGB').copy()


def check_pack(pack, base='.'):
    rows = []
    add = lambda q, sev, where, msg: rows.append(dict(q=q, sev=sev, where=where, msg=msg))
    work, kind, P = pack['work'], pack.get('kind', 'shorts'), lambda f: os.path.join(base, f)
    own = V.theme().cat(work)['clip']
    for f in (pack.get('thumb'), pack.get('video')):
        m = re.findall(r'(?<![a-z])(%s)(?![a-z])' % '|'.join(V.theme().token), os.path.basename(f or '').lower())
        if m and set(m) != {own}:
            add('Q1', RED, os.path.basename(f), '파일 이름의 색 %s ≠ 작품 색 %s' % ('·'.join(sorted(set(m))), own))
    area = pack.get('brand') or ([0, 60, 1080, 200] if kind == 'shorts' else None)
    seen = {}
    shots = {}
    if pack.get('thumb'):
        shots['썸네일'] = Image.open(P(pack['thumb'])).convert('RGB')
    frames = []
    for fr in pack.get('frames', []):
        im = Image.open(P(fr['image'])).convert('RGB') if fr.get('image') else grab(P(pack['video']), fr['at'])
        frames.append(('%s초' % fr['at'] if 'at' in fr else fr['image'], im, fr.get('texts', [])))
    if pack.get('video'):
        shots['영상'] = grab(P(pack['video']), pack.get('brand_at', 1.2 if kind == 'wide' else 2.0))
    elif frames:
        shots['영상'] = frames[0][1]
    size = {'shorts': (1080, 1920), 'wide': (1920, 1080)}[kind]
    for n, im in list(shots.items()) + [(w, i) for w, i, _ in frames]:
        if n != '썸네일' and im.size != size:
            add('Q4', RED, n, '크기 %d×%d ≠ %d×%d' % (im.size + size))
    for n, im in shots.items():
        box = area if area and im.size == size else None
        got, h = brand_of(im, box)
        seen[n] = got
        add('Q1', YEL if got is None else GRN if got == own and gap(h, hue(V.rgb(V.theme().cat(own)['band']))) <= HUE else RED, n,
            '바탕에 색이 거의 없어 재지 못함' if got is None else '바탕 색 %s, 작품 색 %s' % (got, own))
    if len(seen) == 2 and None not in seen.values():
        same = len(set(seen.values())) == 1
        add('Q1', GRN if same else RED, '썸네일 ↔ 영상', '같은 카테고리 색(%s)' % own if same else '썸네일 %s ≠ 영상 %s' % (seen['썸네일'], seen['영상']))
    elif len(seen) < 2:
        add('Q1', YEL, '썸네일 ↔ 영상', '한쪽이 없어 서로 견주지 못함')
    if pack.get('thumb_texts'):
        im = shots['썸네일']
        check_texts(np.asarray(im), pack['thumb_texts'], 'cover' if im.size == (1080, 1920) else 'thumb', work, add, '썸네일')
    for w, im, tx in frames:
        if tx:
            check_texts(np.asarray(im), tx, kind, work, add, w)
    if not pack.get('thumb_texts') and not any(t for _, _, t in frames):
        add('Q2', YEL, work, '글 자리(texts)가 없어 Q2~Q5 를 재지 못함')
    return rows


# ───────── 세로 촬영 화면 ─────────
DOM = """()=>{const K={ucPlace:'caption',ucQuote:'caption',ucHook:'title'},out=[];
 const put=(e,kind,clip)=>{const r=document.createRange();r.selectNodeContents(e);const b=r.getBoundingClientRect();if(b.width<1)return;
   const m=(getComputedStyle(e).color.match(/[\\d.]+/g)||[]).map(Number),f=/srgb/.test(getComputedStyle(e).color)?255:1;
   out.push({kind,text:e.textContent,box:[b.x,b.y,b.width,b.height],color:m.slice(0,3).map(v=>v*f),clip,size:parseFloat(getComputedStyle(e).fontSize)});};
 for(const id in K){const d=document.getElementById(id);if(!d||!d.classList.contains('on'))continue;const clip=Math.max(0,d.scrollHeight-d.clientHeight-1,d.scrollWidth-d.clientWidth);
   if(d.classList.contains('ep')){put(d.children[0],'kicker',clip);put(d.children[1],'title',clip);const u=d.children[2].getBoundingClientRect();out.push({kind:'rule',text:'',box:[u.x,u.y,u.width,u.height]});continue;}
   const s=d.querySelector('small');if(!s){put(d,K[id],clip);continue;}
   const t=d.firstChild,r=document.createRange();r.selectNode(t);const b=r.getBoundingClientRect();out.push({kind:K[id],text:t.textContent,box:[b.x,b.y,b.width,b.height],color:[255,255,255],clip,size:parseFloat(getComputedStyle(d).fontSize)});
   if(id==='ucPlace')put(s,'badge',clip);}
 return {texts:out,z:window.USHELL?USHELL.z:0,hook:!!document.querySelector('#ucHook.on')}}"""
# 첫 제목은 3초뿐이라 느린 기계에서는 재는 사이에 사라진다. 제목이나 지명이 뜬 바로 그 장에서 그리기를 멈추고, 재고 나면 이어 간다
HOLD = """(()=>{const f=window.requestAnimationFrame.bind(window),q=[],H=window.__hold={on:false,seen:{},go(){H.on=false;q.splice(0).forEach(c=>f(c));}};
 window.requestAnimationFrame=c=>f(t=>{if(H.on){q.push(c);return;}c(t);for(const id of ['ucHook','ucPlace']){const e=document.getElementById(id);if(e&&!H.seen[id]&&e.classList.contains('on')){H.seen[id]=1;H.on=id;}}});
 document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#usnClean>div,#usnClean::before{transition:none!important}';document.head.appendChild(s);});})()"""


def check_clean(base, pages, scene=2, shots=''):
    """지도의 ?clean=1 을 1080×1920 으로 열어 첫 제목과 지명을 잰다"""
    from playwright.sync_api import sync_playwright
    res = {}
    with sync_playwright() as p:
        kw = {} if os.path.exists(p.chromium.executable_path) else dict(channel='chrome')
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'], **kw)
        for w in pages:
            rows = []
            add = lambda q, sev, where, msg: rows.append(dict(q=q, sev=sev, where=where, msg=msg))
            pg = b.new_page(viewport=dict(width=1080, height=1920))
            pg.add_init_script(HOLD)
            try:
                pg.goto('%s/%s.html?clean=1&scene=%d' % (base.rstrip('/'), w, scene), wait_until='domcontentloaded')
                for id_, n in (('ucHook', '첫 제목'), ('ucPlace', '지명')):
                    try:
                        pg.wait_for_function('id=>window.__hold.on===id', arg=id_, timeout=180000, polling=100)
                        pg.wait_for_timeout(400)
                        d, im = pg.evaluate(DOM), Image.open(io.BytesIO(pg.screenshot(timeout=120000))).convert('RGB')
                    except Exception as e:
                        add('Q2', YEL, n, '글이 뜨지 않아 재지 못함(%s)' % type(e).__name__)
                        break
                    if abs(d['z'] - V.SHORTS['zoom']) > .001:
                        add('Q3', RED, n, '지도 카메라 배율 %s ≠ %s' % (d['z'], V.SHORTS['zoom']))
                    check_texts(np.asarray(im), d['texts'], 'shorts', w, add, n)
                    if shots:
                        im.save(os.path.join(shots, '%s_%s.png' % (w, id_)))
                    pg.evaluate('()=>window.__hold.go()')
            except Exception as e:
                add('Q2', YEL, w, '화면을 열지 못해 재지 못함(%s)' % type(e).__name__)
            res[w] = rows
            pg.close()
        b.close()
    return res


# ───────── C02 · 파일만 보고 아는 것 ─────────
def static_bad(root):
    """포인트 색과 재생 바가 6색의 이름만 쓰는지, 그 작품의 색이 재생 바에 없는지, 쇼츠 판형의 두 벌이 같은지"""
    bad = []
    rd = lambda f: open(os.path.join(root, f), encoding='utf-8').read() if os.path.isfile(os.path.join(root, f)) else ''
    T = V.Theme(root)
    for k, c in T.cats.items():
        if c.get('point') not in T.token:
            bad.append('theme-map %s: point 가 6색 이름이 아님(%s)' % (k, c.get('point')))
        elif ratio(float(lum(T.point(k))), float(lum(V.rgb(c['band'])))) < CONTRAST:
            bad.append('theme-map %s: 포인트 색이 band 위에서 4.5:1 미만' % k)
        b = c.get('bar') or []
        if len(b) != 4 or len(set(b)) != 4 or any(n not in T.token for n in b):
            bad.append('theme-map %s: bar 는 6색 이름 네 개여야 함(%s)' % (k, b))
        if c['clip'] in b:
            bad.append('theme-map %s: 재생 바에 그 작품의 색 %s 이 있음' % (k, c['clip']))
        if set((c.get('label') or {})) != set(V.LANGS) or not all(c['label'].values()):
            bad.append('theme-map %s: label 5개국어가 빠짐' % k)
    for f in ('assets/core-v3.js', 'assets/map-ux.js'):
        m = re.search(r'USAN_ERA_COLORS = (.*)', rd(f))
        if not m or '--usn-bar-' not in m.group(1) or '#' in m.group(1):
            bad.append('%s: 재생 바 색이 --usn-bar-* 가 아님' % f)
    m = re.search(r"var sg = d\.segs\[i\], col = (.*)", rd('index.html'))
    if not m or '--usn-bar-' not in m.group(1):
        bad.append('index.html: 홈 미리보기 막대 색이 --usn-bar-* 가 아님')
    sh, mixv = rd('assets/shell/usn-shell.js'), T.raw.get('barMix')
    if not isinstance(mixv, (int, float)) or not .2 <= mixv <= .4 or 'map.barMix||%s)' % str(mixv).lstrip('0') not in sh:
        bad.append('연한 톤 barMix %s: 20~40%% 이고 usn-shell.js 의 기본값과 같아야 함' % mixv)
    if not re.search(r'slice\(0,4\)\.map\(tone\)', sh):
        bad.append('usn-shell.js: 재생 바 색이 tone() 을 거치지 않음')
    if "USN_VIS.tone(r.getAttribute('data-bm'))" not in rd('index.html'):
        bad.append('index.html: 통합 연표 이름표의 색이 USN_VIS.tone 이 아님')
    for k, c in T.cats.items():                              # 남은 구간은 같은 색 24% + 어두운 바탕(core-v3.js 의 .ux-pg-seg)
        if any(n not in T.token for n in c.get('bar') or ['']):   # 이름이 틀린 것은 위에서 이미 알렸다
            continue
        for v in T.bar(k):
            rest = [v[i] * .24 + (12, 26, 44)[i] * .76 for i in range(3)]
            if ratio(float(lum(v)), float(lum(rest))) < 3:
                bad.append('theme-map %s: 재생 바의 지나간 구간과 남은 구간이 3:1 미만' % k)
    c, S = rd('assets/core-v3.js'), V.SHORTS
    for name, rx, want in (('ZOOM', r'ZOOM=([.\d]+)', S['zoom']), ('지명 크기', r'#ucPlace\{font-size:([.\d]+)vw', S['place_vw']), ('명대사 크기', r'#ucQuote\{font-size:([.\d]+)vw', S['quote_vw'])):
        m = re.search(rx, c)
        if not m or abs(float(m.group(1)) - want) > 1e-6:
            bad.append('쇼츠 %s: core-v3.js %s ≠ usan_visual.py %s' % (name, m and m.group(1), want))
    return bad


# ───────── 자가 점검 ─────────
def selftest():
    T, ok = V.theme(), True

    def frame(work='exploration-map', tint=None, cap=True, **k):
        im = Image.new('RGB', (1080, 1920), V.rgb(T.cat(tint or work)['band']))
        im.paste((20, 30, 44), (0, 448, 1080, 1433))
        tx = V.title_block(im, work, 3, 'Around the World', **k)
        return im, tx + (V.caption(im, 'About 270 men, sailing west toward the Spice Islands.') if cap else [])

    def run(im, tx, th=None, work='exploration-map', name='cover.png'):
        with tempfile.TemporaryDirectory() as d:
            im.save(os.path.join(d, 'f.png'))
            (th or im).save(os.path.join(d, name))
            return check_pack(dict(work=work, thumb=name, frames=[dict(image='f.png', texts=tx)]), d)

    def case(name, want, rows):
        nonlocal ok
        hit = sorted({r['q'] for r in rows if r['sev'] == RED})
        good = not hit if want is None else want in hit
        ok &= good
        print('%s %-34s 기대 %-4s 결과 %s' % ('✓' if good else '✗', name, want or '통과', ', '.join(hit) or '통과'))

    for c in T.token:                                        # 여섯 색 모두 정상이어야 한다
        w = T.cat(c)['works'][0]
        im, tx = frame(w)
        case('정상 · ' + c, None, run(im, tx, work=w))
    im, tx = frame()
    for c in [x for x in T.token if x != 'navy']:
        case('썸네일만 ' + c, 'Q1', run(im, tx, th=frame(tint=c)[0]))
    case('파일 이름의 색이 다름', 'Q1', run(im, tx, name='cover-burgundy-v1.png'))
    b = im.copy()
    c0 = [t for t in tx if t['kind'] == 'caption']
    x, y, w, h = c0[0]['box']
    b.paste((205, 205, 200), (x - 30, y - 30, x + w + 30, y + h + 90))
    V._line(b, c0[0]['text'], 455, y - 8, V.font('caption', c0[0]['size']), V.WHITE, 'caption', shadow=0)
    case('밝은 바탕의 흰 자막', 'Q2', run(b, tx))
    b, t2 = frame(cap=False)
    t2.append(V._line(b, 'Spice Islands', 840, 1150, V.font('caption', 52), V.WHITE, 'caption'))
    case('자막이 오른쪽 단추 자리에', 'Q3', run(b, t2))
    b, t2 = frame()
    t2.append(V._line(b, 'overlap', 455, t2[-1]['box'][1], V.font('caption', 40), V.WHITE, 'caption'))
    case('글끼리 겹침', 'Q3', run(b, t2))
    b, t2 = frame(cap=False)
    t2.append(V._line(b, 'Thirty-eight days later, three ships emerged', 455, 1130, V.font('caption', 52), V.WHITE, 'caption'))
    case('자막이 화면 끝에서 잘림', 'Q4', run(b, t2))
    b, t2 = frame(cap=False)
    t2[1] = V._line(b, 'Around the World', 455, 326, V.font('title', 60), T.point('economy'), 'title')
    case('제목에 금색', 'Q5', run(b, t2))
    b, t2 = frame(cap=False)
    t2[0] = V._line(b, 'WORLD HISTORY · EPISODE 03', 455, 272, V.font('kicker', 30), (244, 201, 93), 'kicker')
    case('회차 글이 포인트 색이 아님', 'Q5', run(b, t2))
    bad = static_bad(V.ROOT)
    ok &= not bad
    print('✓ C02 파일 검사 0건' if not bad else '✗ C02 ' + ' / '.join(bad))
    print('자가 점검 통과' if ok else '자가 점검 실패')
    return ok


def show(title, rows, brief=False):
    n = {s: sum(r['sev'] == s for r in rows) for s in MARK}
    print('%s %s · 🔴 %d · 🟡 %d · 🟢 %d' % (MARK[RED if n[RED] else YEL if n[YEL] else GRN], title, n[RED], n[YEL], n[GRN]))
    for r in rows:
        if not brief or r['sev'] != GRN:
            print('   %s %s %s: %s' % (MARK[r['sev']], r['q'], r['where'], r['msg']))
    return n[RED]


def main():
    ap = argparse.ArgumentParser(description='썸네일 · 영상 · 쇼츠 자동 검수')
    ap.add_argument('packs', nargs='*')
    ap.add_argument('--clean', help='세로 촬영 화면을 볼 지도 이름(쉼표로 여러 개)')
    ap.add_argument('--base', help='--clean 이 여는 주소. 없으면 저장소 파일')
    ap.add_argument('--shots', default='', help='--clean 에서 잰 화면을 남길 폴더')
    ap.add_argument('--selftest', action='store_true')
    ap.add_argument('--json', help='결과를 적을 파일')
    a = ap.parse_args()
    if a.selftest:
        sys.exit(0 if selftest() else 1)
    red, out = 0, {}
    for f in a.packs:
        out[f] = check_pack(json.load(open(f, encoding='utf-8')), os.path.dirname(os.path.abspath(f)))
    if a.clean:
        srv, base = None, a.base
        if not base:
            import usan_qa
            srv, base = usan_qa.serve(V.ROOT)
        out.update(check_clean(base, a.clean.split(','), shots=a.shots))
        if srv:
            srv.shutdown()
    bad = static_bad(V.ROOT)
    red += show('C02 포인트 색과 재생 바', [dict(q='C02', sev=RED, where='', msg=b) for b in bad] or [dict(q='C02', sev=GRN, where='사이트', msg='6색 이름만 사용, 재생 바에 작품 색 0')])
    for k, rows in out.items():
        red += show(k, rows)
    if a.json:
        json.dump(out, open(a.json, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if not out and not a.packs and not a.clean:
        ap.print_usage()
    sys.exit(1 if red else 0)


if __name__ == '__main__':
    main()
