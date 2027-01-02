#!/usr/bin/env python3
"""USAN VISUAL IDENTITY 자동 검수 — 나온 화소를 재서 본다

  python3 vi_qa.py --work roman-empire-map --thumb thumb.jpg --video shorts.mp4
  python3 vi_qa.py --work roman-empire-map --thumb thumb.jpg --frames a.png b.png [--layout a.layout.json b.layout.json] [--plates a_16x9.png ...]
  python3 vi_qa.py --selftest

🔴 는 불합격(종료 코드 1), 🟡 는 사람이 볼 것. --out 폴더에 vi_report.json 과 vi_report.md 를 적는다.
layout 은 vi.py 가 그림 옆에 적는 글 상자 목록이다. 없으면 글자 인식(tesseract)으로 자막과 제목을 찾는다."""
import argparse, colorsys, json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageFilter
import vi

NAMES = {'VI-01': '썸네일 ↔ 영상 카테고리 색', 'VI-02': '자막 대비', 'VI-03': 'UI 가림', 'VI-04': '글자 잘림', 'VI-05': '본 제목 아이보리 · 포인트 색 자리', 'VI-06': '재생 바 색 충돌', 'VI-07': '색 원본 · 규격 값'}
RED, YEL, GRN = '🔴', '🟡', '🟢'
CONTRAST, EDGE, CHROMA = 4.5, 6, 5              # 대비 하한, 화면 끝에서 이 안쪽이면 잘린 글자로 본다(px), 색이 있다고 볼 채도(밝은 채널 - 어두운 채널)


def load(p): return Image.open(p).convert('RGB')


def grab(video, n=14):
    """고르게 n장 + 앞머리 1.2초(16:9 본편의 인트로)"""
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video], capture_output=True, text=True, check=True).stdout)
    out = []
    for t in [min(1.2, d * .5)] + [d * (i + .5) / n for i in range(n)]:
        r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', '%.3f' % t, '-i', video, '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], capture_output=True)
        if r.stdout:
            import io
            out.append((t, Image.open(io.BytesIO(r.stdout)).convert('RGB')))
    return out


# ── 색 ──
def tint(im, kind):
    """바탕의 카테고리 색. 어두운 화소만 모아 평균 내고 6색 가운데 색상이 가장 가까운 것을 고른다"""
    a = np.asarray(im).astype(float); H, W = a.shape[:2]
    if kind == 'thumb': p = a[int(H * .04):int(H * .96), int(W * .02):int(W * .46)]
    elif H > W: p = np.concatenate([a[int(H * .02):int(H * .12)], a[int(H * .82):int(H * .93)]])
    else: p = np.concatenate([a[:int(H * .25), :int(W * .25)], a[-int(H * .25):, -int(W * .25):]])
    p = p.reshape(-1, 3); y = p @ np.array([.3, .59, .11]); p = p[y < 90]
    if len(p) < 500: return None, 0., None
    m = p.mean(0); c = float(m.max() - m.min())
    if c < CHROMA: return None, c, m
    names = {v['clip']: vi.hue(vi.rgb(v['color'])) for v in vi.theme_map()['categories'].values()}
    return min(names, key=lambda k: vi.hue_gap(names[k], vi.hue(m))), c, m


# ── 글 ──
def ocr(im, psm=11, conf=55):
    import pytesseract
    z = 2 if max(im.size) < 2400 else 1
    d = pytesseract.image_to_data(im.resize((im.width * z, im.height * z), Image.LANCZOS), lang='eng', config='--psm %d' % psm, output_type=pytesseract.Output.DICT); out = []
    for i, t in enumerate(d['text']):
        t = t.strip(); b = [d['left'][i] / z, d['top'][i] / z, (d['left'][i] + d['width'][i]) / z, (d['top'][i] + d['height'][i]) / z]
        if float(d['conf'][i]) >= conf and sum(c.isalnum() for c in t) >= 2 and b[3] - b[1] >= 11: out.append(dict(text=t, box=b, conf=float(d['conf'][i]), line=(d['block_num'][i], d['par_num'][i], d['line_num'][i])))
    return out


def map_names(im):
    """지도에 적힌 지명. 지형의 무늬를 덜어 내려고 둘레보다 밝은 획만 남겨 읽고, 대문자로 적힌 낱말과 연도 숫자만 고른다"""
    import re
    g = im.convert('L'); t = np.asarray(g).astype(int) - np.asarray(g.resize((g.width // 4, g.height // 4)).filter(ImageFilter.MedianFilter(11)).resize(g.size)).astype(int)
    bw = Image.fromarray((255 - np.clip(t * 3, 0, 255)).astype('uint8')); out = []
    for o in ocr(bw, 11, 40) + ocr(bw, 12, 40):
        if (re.fullmatch(r"[A-Z][A-Z'’.]{3,}", o['text']) or re.fullmatch(r'\d{3,4}', o['text']) and o['box'][3] - o['box'][1] > 30) and not any(hits(o['box'], p['box']) for p in out): out.append(o)
    return out


def white_lines(im, y0, y1, sat=.12):
    """[y0, y1) 안의 희고 굵은 글(자막)을 줄 상자로"""
    a = np.asarray(im.crop((0, y0, im.width, y1))).astype(int); m = (a.min(2) > 225) & (a.max(2) - a.min(2) < 255 * sat)
    bw = Image.fromarray((~m * 255).astype('uint8')); L = {}
    for w in ocr(bw, 11, 40): L.setdefault(round((w['box'][1] + w['box'][3]) / 2 / 26), []).append(w)
    out = []
    for g in L.values():
        b = [min(w['box'][0] for w in g), min(w['box'][1] for w in g) + y0, max(w['box'][2] for w in g), max(w['box'][3] for w in g) + y0]
        if b[3] - b[1] >= 24: out.append(dict(role='caption', text=' '.join(w['text'] for w in sorted(g, key=lambda w: w['box'][0])), box=[int(v) for v in b], color='?'))
    return out


def contrast(im, box, fill=None):
    """글 화소와 바로 둘레의 대비. 둘레에서 가장 밝은(불리한) 5% 자리의 값"""
    W, H = im.size; b = [max(0, int(box[0]) - 14), max(0, int(box[1]) - 14), min(W, int(box[2]) + 14), min(H, int(box[3]) + 14)]
    if b[2] - b[0] < 4 or b[3] - b[1] < 4: return None
    c = im.crop(b); a = np.asarray(c).astype(float); f = np.array(fill if fill else (255, 255, 255), float)
    m = np.abs(a - f).max(2) < 34
    if m.sum() < 30: return 1.0                  # 적힌 색의 글자가 보이지 않음
    M = Image.fromarray((m * 255).astype('uint8')); ring = (np.asarray(M.filter(ImageFilter.MaxFilter(19))) > 0) & ~(np.asarray(M.filter(ImageFilter.MaxFilter(7))) > 0)
    if ring.sum() < 30: return None
    def L(p): v = p / 255; v = np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4); return v @ np.array([.2126, .7152, .0722])
    t, r = L(a[m]).mean(), L(a[ring]); q = (np.maximum(t, r) + .05) / (np.minimum(t, r) + .05); return float(np.percentile(q, 5))


def hits(a, b): return min(a[2], b[2]) - max(a[0], b[0]) > 1 and min(a[3], b[3]) - max(a[1], b[1]) > 1


def check(work, thumb=None, frames=(), layouts=(), plates=(), names=None):
    """frames: 그림 목록. layouts · plates 는 같은 차례(없으면 None)"""
    rows, th = [], vi.theme(work); own = th['clip']; names = names or ['#%d' % (i + 1) for i in range(len(frames))]
    add = lambda k, s, where, note: rows.append(dict(id=k, sev=s, where=where, note=note))
    b = vi.static_problems(); add('VI-07', RED if b else GRN, '규격', '; '.join(b) or 'theme-map.json 6색만 사용, 임의 HEX 0건')
    # 1. 썸네일 ↔ 영상
    T = tint(thumb, 'thumb') if thumb else None; V = [tint(f, 'video') for f in frames]; got = [v[0] for v in V if v[0]]
    film = max(set(got), key=got.count) if got else None
    if thumb: add('VI-01', GRN if T[0] == own else RED, '썸네일', '%s (작품 색 %s)' % (T[0] or '무채색: 카테고리 색이 보이지 않음', own))
    if frames:
        s = GRN if film == own and len(got) >= len(V) * .6 else RED
        add('VI-01', s, '영상', '%s, %d장 가운데 %d장에서 확인 (작품 색 %s)' % (film or '무채색: 카테고리 색이 보이지 않음', len(V), got.count(film) if film else 0, own))
        if thumb and T[0] != film: add('VI-01', RED, '썸네일 ↔ 영상', '%s ≠ %s' % (T[0] or '무채색', film or '무채색'))
    for i, im in enumerate(frames):
        n, W, H = names[i], *im.size; Y = layouts[i] if i < len(layouts) else None; tall = H > W
        if not tall: continue                     # 아래 검사는 쇼츠 화면의 자리를 본다
        x0, y0, x1, y1 = vi.S['safe']; items = Y['items'] if Y else white_lines(im, 430, 1560); caps = [o for o in items if o['role'] == 'caption']
        # 2. 대비
        v = [(contrast(im, o['box'], vi.rgb(o['color']) if o['color'] != '?' else None), o) for o in items if o['role'] != 'rule']; v = [(c, o) for c, o in v if c]
        for c, o in v:
            if c < CONTRAST: add('VI-02', RED, n, '%s “%s” %.1f:1 (하한 %.1f)' % (o['role'], o['text'][:28], c, CONTRAST))
        if v and min(v, key=lambda q: q[0])[0] >= CONTRAST: add('VI-02', GRN, n, '가장 낮은 값 %.1f:1' % min(v, key=lambda q: q[0])[0])
        # 3. 가림: 앱 단추 자리, 글끼리, 재생 바
        k = len(rows); fr = [(o.get('frame') or o['box'], o) for o in items]
        for q, o in fr:
            out = [w for w, z in (('왼쪽', x0 - q[0]), ('위쪽 막대', y0 - q[1]), ('오른쪽 단추', q[2] - x1), ('아래 제목 칸', q[3] - y1)) if z > 0]
            if out and not (q[0] < 0 or q[2] > W): add('VI-03', RED, n, '%s “%s” 이 쇼츠 앱의 %s 자리를 침범' % (o['role'], o['text'][:28], ' · '.join(out)))
        for a in range(len(fr)):
            for c in range(a + 1, len(fr)):
                if hits(fr[a][0], fr[c][0]) and {fr[a][1]['role'], fr[c][1]['role']} != {'caption'}: add('VI-03', RED, n, '%s 와 %s 이 겹침' % (fr[a][1]['role'], fr[c][1]['role']))
            if Y and Y.get('bar') and hits(fr[a][0], Y['bar']): add('VI-03', RED, n, '재생 바가 %s 을 가림' % fr[a][1]['role'])
        if items and len(rows) == k: add('VI-03', GRN, n, '글 %d개 모두 안전 영역 안, 겹침 0' % len(items))
        # 4. 잘림: 우리가 쓴 글은 화면 밖 잉크, 지도 이름은 크롭 경계
        k = len(rows)
        for o in items:
            q = o['box']
            if q[0] < EDGE or q[2] > W - EDGE or q[1] < 0 or q[3] > H: add('VI-04', RED, n, '%s “%s” 이 화면 끝에서 잘림 (x %d~%d)' % (o['role'], o['text'][:28], q[0], q[2]))
        pl = plates[i] if i < len(plates) else None
        if pl is not None and Y:
            l, w = Y['window']; r = l + w
            for o in map_names(pl):
                q = o['box']
                if q[3] > pl.height * .93: continue      # 본편 오른쪽 아래 서명 줄
                if q[0] < l - 2 < q[2] - 4 or q[0] + 4 < r + 2 < q[2]: add('VI-04', RED if o['conf'] >= 70 else YEL, n, '지도 글자 “%s” 이 크롭 경계에서 잘림' % o['text'])
        else:
            m0, m1 = (Y['map'][1], Y['map'][3]) if Y else (vi.S['map_before'][0], vi.S['map_before'][1])
            for o in map_names(im.crop((0, m0, W, m1))):
                if o['box'][0] <= 2 or o['box'][2] >= W - 2: add('VI-04', YEL, n, '“%s” 이 화면 끝에 닿음: 지도 이름이 잘렸는지 확인' % o['text'])
        if len(rows) == k: add('VI-04', GRN, n, '잘린 글자 0')
        # 5. 제목 색과 포인트 색 자리
        if Y:
            k = len(rows); iv = vi.rgb(vi.SPEC['text']['title'])
            for o in items:
                if o['role'] == 'title' and vi.rgb(o['color']) not in (iv, (255, 255, 255)): add('VI-05', RED, n, '본 제목이 아이보리 · 화이트가 아님: %s' % o['color'])
                if o['role'] in ('kicker', 'rule', 'badge') and vi.rgb(o['color']) != th['point']: add('VI-05', RED, n, '%s 이 짝꿍 색이 아님: %s ≠ %s' % (o['role'], o['color'], vi.hexa(th['point'])))
                if o['role'] not in vi.ROLES and vi.rgb(o['color']) == th['point']: add('VI-05', RED, n, '%s 에 포인트 색을 씀' % o['role'])
            if sum(o['role'] == 'badge' for o in items) > 1: add('VI-05', RED, n, '배지가 둘 이상')
            if len(rows) == k: add('VI-05', GRN, n, '본 제목 아이보리, 포인트 색은 세 자리에만')
        # 6. 재생 바: 그려진 화소에서 작품 색을 찾는다
        if Y and Y.get('bar'):
            q = Y['bar']; a = np.asarray(im)[q[1] + 1:q[3] - 1, q[0]:q[2]].reshape(-1, 3).astype(int); z = float((np.abs(a - np.array(th['color'])).max(1) <= 6).mean())
            add('VI-06', RED if z > .01 else GRN, n, '재생 바의 %.0f%%가 작품 색 %s' % (z * 100, vi.hexa(th['color'])) if z > .01 else '작품 색과 같은 구간 0')
    return rows


def write(rows, out, title):
    os.makedirs(out, exist_ok=True); json.dump(rows, open(os.path.join(out, 'vi_report.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    n = {s: sum(r['sev'] == s for r in rows) for s in (RED, YEL, GRN)}; L = ['# 비주얼 검수 · %s' % title, '', '🔴 %d · 🟡 %d · 🟢 %d' % (n[RED], n[YEL], n[GRN]), '', '| | 검사 | 어디 | 재어 본 값 |', '|---|---|---|---|']
    for r in sorted(rows, key=lambda r: ((RED, YEL, GRN).index(r['sev']), r['id'])): L.append('| %s | %s %s | %s | %s |' % (r['sev'], r['id'], NAMES[r['id']], r['where'], r['note']))
    open(os.path.join(out, 'vi_report.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n'); return n


def selftest():
    """멀쩡한 화면은 통과하고, 일부러 어긴 화면은 그 검사가 잡아야 한다"""
    W, w = 'roman-empire-map', tempfile.mkdtemp(prefix='vi_'); rng = np.random.default_rng(3)
    def plate(bright=False, label=None):
        from PIL import ImageDraw
        im = Image.fromarray(np.clip(rng.normal(215 if bright else 40, 4, (1080, 1920, 3)), 0, 255).astype('uint8')); d = ImageDraw.Draw(im); f = vi.font('label', 44)
        d.text((900, 420), 'CANNAE', font=f, fill=(240, 236, 220)); d.text((label or 560, 700), 'NEAPOLIS', font=f, fill=(240, 236, 220)); return im
    def shot(p, title='The Roman Empire', cap='August 2, 216 BC,\nthe plain of Cannae.', left=400, bar=True):
        th = vi.theme(W); im = vi.backdrop(th); L = dict(work=W, size=list(im.size), items=[]); L.update(vi.place_map(im, p, left)); vi.caption(im, L, th, cap); vi.head(im, L, th, 2, title); vi.badge(im, L, th, '216 BC')
        if bar: vi.bar(im, L, W, .4, [84, 1440, 826, 1448])
        return im, L
    def thumb(k): t = vi.theme(k); a = np.zeros((720, 1280, 3)) + np.array(t['band']); return Image.fromarray(a.astype('uint8'))
    good = shot(plate()); p0 = plate()
    def one(im_l, pl=None, th='war'): return check(W, thumb(th), [im_l[0]], [im_l[1]], [pl])
    def reds(rows): return {r['id'] for r in rows if r['sev'] == RED}
    from PIL import ImageDraw
    res = []
    base = one(shot(p0), p0); res.append(('멀쩡한 화면은 통과', not reds(base), reds(base)))
    def bad(name, want, rows, text=''):
        hit = [r for r in rows if r['sev'] == RED and r['id'] == want and text in r['note']]; res.append((name, bool(hit), reds(rows)))
    bad('썸네일만 네이비', 'VI-01', one(good, th='world_history'), '≠')
    g = Image.new('RGB', (1080, 1920), (2, 2, 2)); bad('영상 바탕이 무채색', 'VI-01', check(W, thumb('war'), [g]), '무채색')
    im, L = shot(plate()); q = [o for o in L['items'] if o['role'] == 'caption'][0]['box']; z = Image.new('RGB', (q[2] - q[0] + 60, q[3] - q[1] + 60), (225, 222, 214)); a = np.asarray(im.crop((q[0] - 30, q[1] - 30, q[2] + 30, q[3] + 30))); m = Image.fromarray(((a.min(2) > 235) * 255).astype('uint8')); z.paste((255, 255, 255), (0, 0), m); im.paste(z, (q[0] - 30, q[1] - 30)); bad('밝은 바탕 위의 흰 자막', 'VI-02', one((im, L)))
    im, L = shot(plate()); th = vi.theme(W); vi.badge(im, L, th, 'KEY POINT', at=(760, 900)); bad('오른쪽 단추 자리의 배지', 'VI-03', one((im, L)), '오른쪽')
    im, L = shot(plate(), bar=False); q = [o for o in L['items'] if o['role'] == 'caption'][-1]['box']; vi.bar(im, L, W, .4, [84, q[1] + 10, 826, q[1] + 18]); bad('재생 바가 자막을 가림', 'VI-03', one((im, L)), '재생 바')
    im, L = shot(plate(), title='The Rise and Fall of the Entire Roman Empire in One Minute'); bad('화면 밖으로 넘친 제목', 'VI-04', one((im, L)), '잘림')
    p = plate(label=395); bad('크롭 경계에 걸린 지도 이름', 'VI-04', one(shot(p), p), 'NEAPOLIS')
    im, L = shot(plate()); [o for o in L['items'] if o['role'] == 'title'][0]['color'] = vi.hexa(vi.theme(W)['point']); bad('본 제목에 포인트 색', 'VI-05', one((im, L)), '아이보리')
    im, L = shot(plate()); ImageDraw.Draw(im).rectangle([200, 1440, 340, 1447], fill=vi.theme(W)['color']); bad('재생 바에 작품 색 구간', 'VI-06', one((im, L)))
    import shutil
    d = os.path.join(w, 'f'); shutil.copytree(vi.HERE, d, ignore=shutil.ignore_patterns('__pycache__')); s = open(os.path.join(d, 'spec.json'), encoding='utf-8').read(); open(os.path.join(d, 'spec.json'), 'w', encoding='utf-8').write(s.replace('"version"', '"rogue": "#' + 'FF00AA", "version"', 1))
    b = vi.static_problems(folder=d); res.append(('임의 HEX', any('임의 HEX' in x for x in b), b))
    for n, ok, got in res: print('✓' if ok else '✗', n, '' if ok else got)
    print('자가 점검 %d/%d' % (sum(r[1] for r in res), len(res))); return all(r[1] for r in res)


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); g = a.add_argument
    g('--work'); g('--thumb'); g('--video'); g('--frames', nargs='*', default=[]); g('--layout', nargs='*', default=[]); g('--plates', nargs='*', default=[]); g('--out', default='vi_out'); g('--selftest', action='store_true'); a = a.parse_args()
    if a.selftest: sys.exit(0 if selftest() else 1)
    if not a.work or not (a.video or a.frames): raise SystemExit('--work 와 --video(또는 --frames)가 필요합니다')
    fr = grab(a.video) if a.video else [(os.path.basename(f), load(f)) for f in a.frames]
    rows = check(a.work, load(a.thumb) if a.thumb else None, [f for _, f in fr], [json.load(open(p, encoding='utf-8')) for p in a.layout], [load(p) for p in a.plates], ['%.1f초' % t if a.video else t for t, _ in fr])
    n = write(rows, a.out, a.work); print(open(os.path.join(a.out, 'vi_report.md'), encoding='utf-8').read()); sys.exit(1 if n[RED] else 0)


if __name__ == '__main__': main()
