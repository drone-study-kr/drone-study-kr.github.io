# -*- coding: utf-8 -*-
"""원본 검사와 렌더. 모든 클립을 30장/초·48kHz 로 똑같이 자른 뒤, 소리는 장 수 × 1,600 표본으로 정확히 맞춰 잇는다.
그래서 클립을 아무리 많이 이어도 영상과 소리가 밀리지 않는다."""
import functools, hashlib, json, math, subprocess, unicodedata
from pathlib import Path

import numpy as np

from . import color, draw, faces
from .media import Factory, ebur, encode, ff, must, probe, run, tool, vcodec
from .rules import BRAND, FPS, RATE, SPF, frames_of, is_photo, lut_of, mmss, sound_of

ENGINE = 6                                     # 셈이 바뀌면 올린다. 저장해 둔 클립을 다시 쓰지 않는다
TW, TH = 192, 108                              # 검사용 작은 그림
VO, LOUD = BRAND['voice'], BRAND['loudness']
db = lambda x: 20 * math.log10(max(x, 1e-9))
lin = lambda d: 10 ** (d / 20)


# ───────────────────────── 1. 원본 찾기와 겉검사 ─────────────────────────
def index(src):
    o = {}
    for p in Path(src).rglob('*'):
        if p.is_file() and not any(x.startswith('.') for x in p.relative_to(src).parts): o.setdefault(unicodedata.normalize('NFC', p.relative_to(src).as_posix()).lower(), p)
    return o


def find(name, idx):
    n = unicodedata.normalize('NFC', name.replace('\\', '/')).lower()
    if n in idx: return idx[n], []
    same = [p for k, p in idx.items() if k.rsplit('/', 1)[-1] == n.rsplit('/', 1)[-1]]; return (same[0] if len(same) == 1 else None), same


def check_media(kind, film, src, R, local):
    """파일이 있는지, 끊기지 않았는지, 방향과 길이가 맞는지. 반환: 클립마다 (경로, 정보)"""
    from .jsonline import near
    idx = index(src); out = []; cache = {}
    for i, c in enumerate(film['clips']):
        p, nm = (kind, 'clips', i), f'{i + 1}번째 클립 "{c["source"]}"'; f, same = find(c['source'], idx); out.append(None)
        if not f:
            g = near(c['source'], [k for k in idx if k.endswith(('.mp4', '.mov', '.jpg', '.png', '.m4v', '.jpeg'))], .7)
            R.add(p + ('source',), f'{nm}: 원본 폴더에 없는 파일입니다' if not same else f'{nm}: 같은 이름이 {len(same)}개 있습니다', (f'"{idx[g].name}" 을(를) 쓰려던 것이면 그대로 바꾸세요. ' if g else '') + '파일 이름을 확장자까지 똑같이 적으세요' if not same else '"폴더/파일" 로 어느 것인지 적으세요', 'file'); continue
        m = cache[f] = cache[f] if f in cache else probe(f)
        if not m: R.add(p + ('source',), f'{nm}: 파일이 중간에 끊겼거나 읽을 수 없습니다', '카메라나 Drive 에서 다시 내려받아 원본 폴더에 넣으세요', 'broken'); continue
        if m['photo']:
            if c.get('photoMark') == 'diagonal' and not local.get('photoMarkText'): R.add(p + ('photoMark',), f'{nm}: 대각선 표시에 쓸 글이 정해지지 않았습니다', 'delivery.local.json 의 "photoMarkText" 에 채널 이름을 적거나 photoMark 를 "none" 으로 쓰세요', 'watermark')
            out[-1] = (f, m); continue
        if c['out'] > m['dur'] + .04: R.add(p + ('out',), f'{nm}: 원본은 {m["dur"]:.2f}초인데 {c["out"]:g}초까지 쓰려고 합니다', f'out 을 {math.floor(m["dur"] * 100) / 100:g} 이하로 쓰세요', 'range')
        wide = m['w'] > m['h']
        if m['w'] != m['h'] and wide != (kind == 'longform'): R.add(p + ('source',), f'{nm}: {"가로" if wide else "세로"} 영상({m["w"]}×{m["h"]})은 {"쇼츠" if wide else "롱폼"}에 쓸 수 없습니다', '세로 원본은 쇼츠에만, 가로 원본은 롱폼에만 씁니다. 자르거나 돌리지 말고 방향이 맞는 클립으로 바꾸세요', 'orient')
        if m['trc'] in ('arib-std-b67', 'smpte2084'): R.add(p + ('source',), f'{nm}: HDR(HLG·PQ)로 찍힌 클립입니다. 색이 틀어집니다', 'D-Log 2 나 일반(Normal)으로 찍은 클립으로 바꾸세요', 'hdr')
        if sound_of(c) != 'mute' and not m['audio']: R.add(p + ('sound',), f'{nm}: 소리 트랙이 없습니다', 'sound 를 "mute" 로 쓰세요', 'audio')
        elif sound_of(c) != 'mute' and m['adur'] and m['adur'] < min(c['out'], m['dur']) - .3: R.add(p, f'{nm}: 소리가 {m["adur"]:.1f}초에서 끊겼습니다(영상은 {m["dur"]:.1f}초)', f'out 을 {math.floor(m["adur"] * 10) / 10:g} 이하로 줄이거나 원본을 다시 받으세요', 'broken')
        if lut_of(c) != 'none' and m['bits'] < 10: R.note(p + ('isDLog2',), f'{nm}: 로그 클립이라고 적었지만 파일이 8비트입니다', '일반(Normal)으로 찍었는지 확인하세요. 맞으면 isDLog2 를 false 로 바꿉니다', 'log')
        if m['fps'] * c['speed'] < FPS * .8: R.note(p + ('speed',), f'{nm}: 느리게 돌려 1초에 {m["fps"] * c["speed"]:.0f}장뿐입니다. 뚝뚝 끊겨 보일 수 있습니다', '60·120장으로 찍은 클립을 쓰거나 speed 를 올리세요', 'speed')
        if min(m['w'], m['h']) < 1000: R.note(p + ('source',), f'{nm}: 해상도가 낮습니다({m["w"]}×{m["h"]})', '', 'size')
        if m['vfr']: R.note(p + ('source',), f'{nm}: 프레임 간격이 들쭉날쭉합니다(VFR). 30장/초로 고쳐 씁니다', '', 'vfr')
        out[-1] = (f, m)
    for key in {lut_of(c) for c in film['clips']} - {'none'}: color.find_lut(key, src)
    b = film['audio']['bgm']
    if b != 'none':
        f, _ = find(b, idx)
        if not f: R.add((kind, 'audio', 'bgm'), f'배경 음악 파일이 없습니다: "{b}"', '원본 폴더에 넣거나 bgm 을 "none" 으로 쓰세요', 'file')
        elif ebur(f)[0] < -60: R.add((kind, 'audio', 'bgm'), f'배경 음악을 읽을 수 없거나 소리가 없습니다: "{b}"', '다른 파일로 바꾸세요', 'broken')
    if len(draw.burn_langs(film)): draw.plan(kind, film, R)
    return out


# ───────────────────────── 2. 클립 하나 굽기 ─────────────────────────
DENOISE = f'afftdn=nr={VO["denoiseDb"]}:nf={VO["floorDb"]}:tn=1'


@functools.lru_cache(None)
def denoise_delay():
    """노이즈 제거 필터는 소리를 늦게 내보낸다(ffmpeg 6.1 에서 1,200표본 = 25 ms). 판마다 다를 수 있어 재어 보고 그만큼 앞당긴다"""
    g = np.random.default_rng(5); n = RATE * 3; x = np.zeros((n, 2), np.float32)
    for k in range(8): a = int((.2 + k * .33) * RATE) + 997 * k % 4001; x[a:a + 4800] = (g.normal(0, .1, 4800) * np.hanning(4800))[:, None]
    y = np.frombuffer(must(ff(['-v', 'error', '-f', 'f32le', '-ar', RATE, '-ac', 2, '-i', '-', '-af', DENOISE, '-f', 'f32le', '-'], binary=True, input=x.tobytes()), '노이즈 제거 시험').stdout, np.float32).reshape(-1, 2); d, like = lag(x, y)
    if like < .8 or d < 0: raise Factory('노이즈 제거 필터의 지연을 재지 못했습니다')
    return round(d * RATE)


def vchain(work, tag, c, A, m, W, H, src):
    """한 클립의 그림 필터: 빠르기 → 30장/초 고정 → 크기 → 색보정"""
    M = {'bt2020nc': 'bt2020', 'bt2020c': 'bt2020', 'smpte170m': 'smpte170m', 'bt470bg': 'bt470bg'}.get(m['matrix'], 'bt709'); first = f'in_color_matrix={M}:in_range={"pc" if m["range"] == "pc" else "tv"}'; std = 'in_color_matrix=bt709:in_range=tv'; out = 'out_color_matrix=bt709:out_range=tv'
    G = color.chain(work, tag, c, A, src); o = [f'setpts=PTS/{c["speed"]:.6f}', f'fps={FPS}:start_time=0:round=near', 'setsar=1']; end = f'scale={out},format=yuv420p'
    if abs(m['w'] / m['h'] - W / H) < .012 * W / H: o.append(f'scale={W}:{H}:flags=lanczos:{first},format=gbrp10le' if G else f'scale={W}:{H}:flags=lanczos:{first}:{out},format=yuv420p')
    else:                                          # 비율이 다르면 자르지 않고, 남는 자리를 같은 그림을 흐려 채운다
        o.append(f'scale={out}:{first},format=yuv420p10le,split[a][b];[a]scale={W // 8}:{H // 8}:force_original_aspect_ratio=increase,crop={W // 8}:{H // 8},gblur=sigma=6,scale={W}:{H},setsar=1[bg];[b]scale={W}:{H}:force_original_aspect_ratio=decrease:flags=lanczos,setsar=1[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2:format=yuv420p10'); o.append(f'scale={std},format=gbrp10le' if G else 'format=yuv420p')
    return ','.join(o + G + ([end] if G else []))


def sample(path, c, m, n=6):
    """색을 재려고 뽑은 몇 장(보정 전, 0~1)"""
    o = []; w, h = (256, 144) if m['w'] >= m['h'] else (144, 256); M = 'bt2020' if m['matrix'].startswith('bt2020') else 'bt709'
    for k in range(n):
        r = ff(['-v', 'error', '-ss', f'{c["in"] + (c["out"] - c["in"]) * (k + .5) / n:.3f}', '-i', path, '-frames:v', '1', '-vf', f'scale={w}:{h}:flags=area:in_color_matrix={M}:in_range={"pc" if m["range"] == "pc" else "tv"},format=gbrp16le,format=rgb48le', '-f', 'rawvideo', '-'], binary=True)
        if len(r.stdout) == w * h * 6: o.append(np.frombuffer(r.stdout, '<u2').astype(np.float32).reshape(h, w, 3) / 65535)
    return np.stack(o) if o else None


def tiny(path, portrait, cwd=None, rgb=True):
    """작은 그림을 한 장씩. rgb=False 면 밝기만"""
    w, h = (TH, TW) if portrait else (TW, TH); k = 3 if rgb else 1
    p = subprocess.Popen([tool('ffmpeg'), '-v', 'error', '-nostdin', '-i', str(path), '-map', '0:v:0', '-vf', f'scale={w}:{h}:flags=area:in_color_matrix=bt709:in_range=tv:out_range=pc,format={"rgb24" if rgb else "gray"}', '-fps_mode', 'passthrough', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE, cwd=cwd)
    while True:
        b = p.stdout.read(w * h * k)
        if len(b) < w * h * k: break
        yield np.frombuffer(b, np.uint8).reshape((h, w, 3) if rgb else (h, w))
    p.stdout.close(); p.wait()


def half(g): h, w = g.shape[0] // 2, g.shape[1] // 2; return g[:h * 2, :w * 2].reshape(h, 2, w, 2).mean((1, 3)).round().astype(np.uint8)


def raw_frames(path, w, h, cwd=None):
    p = subprocess.Popen([tool('ffmpeg'), '-v', 'error', '-nostdin', '-i', str(path), '-map', '0:v:0', '-vf', f'scale={w}:{h}:flags=area:in_color_matrix=bt709:in_range=tv,format=bgr24', '-fps_mode', 'passthrough', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE, cwd=cwd)
    while True:
        b = p.stdout.read(w * h * 3)
        if len(b) < w * h * 3: break
        yield np.frombuffer(b, np.uint8).reshape(h, w, 3).copy()
    p.stdout.close(); p.wait()


def small(W, H): k = min(1, faces.WIDE / max(W, H)); return round(W * k / 2) * 2, round(H * k / 2) * 2


def blur(work, name, W, H, N, c, key):
    """① 모든 장에서 얼굴을 찾아 따라가고 ② 정말 얼굴인 것만 가려 다시 굽고 ③ 원본과 결과를 견줘 검수한다"""
    import cv2
    w, h = small(W, H); up = W / w; F, fo, J = faces.Finder(w, h, .5), faces.Follower(w, h), faces.Judge()
    for n, im in enumerate(raw_frames(name, w, h, work)): fo.step(n, cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), F(im), im)
    T = sorted(fo.close(), key=lambda t: (min(t.pts), t.path[min(t.pts)][0])); real = [t for t in T if J(t, N)]; ghost = [t for t in T if t.why and len(t.score) >= 3]; lost = []; skip = set()
    for k in c.get('blurSkip', []):
        n = min(N - 1, max(0, round((k['at'] - c['in']) / c['speed'] * FPS))); hit = [t for t in real if n in t.path and faces.at_point(t.path[n], k['x'] * w / 100, k['y'] * h / 100)]
        if hit: skip.add(id(min(hit, key=lambda t: t.path[n][2])))
        else: lost.append([k['at'], k['x'], k['y']])
    B, free, tv, marks = [[] for _ in range(N)], {}, [], {}
    for no, t in enumerate(real, 1):
        off = set(t.path) if id(t) in skip else set() if c.get('blurScreens') else t.on_tv(); t.kind = 'skip' if id(t) in skip else 'tv' if len(off) > len(t.path) / 2 else 'face'; t.no = no
        if t.kind == 'tv': tv.append([min(t.path), max(t.path)])
        for n, b in t.path.items():
            if n in off: free.setdefault(n, []).append(b)
            elif n < N: B[n].append(faces.scaled(b, up))
    out = 'b_' + name; any_ = any(B)
    if any_:
        def build():
            log = open(work / 'pipe.log', 'wb'); e = subprocess.Popen([tool('ffmpeg'), '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', *vcodec('mid'), out], stdin=subprocess.PIPE, stderr=log, cwd=work)
            try:
                for n, im in enumerate(raw_frames(name, W, H, work)): e.stdin.write((faces.mosaic(im, B[n]) if B[n] else im).tobytes())
                e.stdin.close()
            except (BrokenPipeError, OSError): pass
            e.wait(); log.close(); e.err = (work / 'pipe.log').read_text('utf8', 'replace'); return e
        encode(build, '얼굴 모자이크')
    A = faces.audit(zip(raw_frames(name, w, h, work), raw_frames(out if any_ else name, w, h, work)), w, h, {n: list(v) for n, v in free.items()}, J, not c.get('blurScreens'))
    if any_: (work / name).unlink(); (work / out).replace(work / name)           # 가리지 않은 조각은 남겨 두지 않는다
    sheet(work, name, w, h, N, real, ghost, A, c, key)
    return dict(A, masked=sum(map(bool, B)), people=sum(t.kind == 'face' for t in real), tv=tv, skipped=len(skip), lost=lost, ghost=[[min(t.pts), t.why] for t in ghost])


def sheet(work, name, w, h, N, real, ghost, A, c, key):
    """눈으로 볼 검수 그림: 결과 영상의 장면에 가린 얼굴(초록 번호), 일부러 둔 얼굴(노랑), 얼굴이 아니라고 본 것(회색)을 표시한다.
    괄호 안은 화면의 가로·세로 %. blurSkip 에 그대로 옮겨 적는다"""
    from PIL import Image, ImageDraw
    want = {a for a, _ in A['miss'] + A['stray']}
    for t in real: K = sorted(t.path); want |= {K[len(K) // 6], K[len(K) // 2], K[len(K) * 5 // 6]}
    for t in ghost: want.add(sorted(t.path)[len(t.path) // 2])
    want = sorted(n for n in want if n < N)
    if not want: return
    most = 9 if w > h else 10; want = sorted({want[round(i * (len(want) - 1) / max(1, min(most, len(want)) - 1))] for i in range(min(most, len(want)))}); S = []; f, z = draw._load('ko', 20), (640, round(640 * h / w)) if w > h else (384, round(384 * h / w)); k = z[0] / w
    for n, im in enumerate(raw_frames(name, w, h, work)):
        if n not in want: continue
        p = Image.fromarray(im[:, :, ::-1]).resize(z); d = ImageDraw.Draw(p)
        for t in real + ghost:
            if n not in t.path: continue
            x, y, a, b, _ = t.path[n]; col, s = {'face': ('#39FF7A', str(getattr(t, 'no', ''))), 'tv': ('#FFD84A', 'TV 속 얼굴(안 가림)'), 'skip': ('#FFD84A', '제외함(안 가림)')}.get(getattr(t, 'kind', ''), ('#B8BEC6', '얼굴 아님')); g = a * .22; s += f'({(x + a / 2) / w * 100:.0f},{(y + b / 2) / h * 100:.0f})'; d.rectangle(((x - g) * k, (y - g) * k, (x + a + g) * k, (y + b + g) * k), outline=col, width=2); d.text(((x - g) * k, (y - g) * k - 24), s, font=f, fill=col, stroke_width=2, stroke_fill='black')
        bad = '놓침' if any(a <= n <= b for a, b in A['miss']) else '엉뚱한 자리' if any(a <= n <= b for a, b in A['stray']) else ''; d.text((8, 6), f'원본 {c["in"] + n / FPS * c["speed"]:.1f}초' + (f' · {bad}' if bad else ''), font=f, fill='#FF5A5A' if bad else 'white', stroke_width=2, stroke_fill='black'); S.append(p)
    q = 3 if w > h else 5; o = Image.new('RGB', (z[0] * min(q, len(S)), z[1] * math.ceil(len(S) / q)), '#15181c'); [o.paste(p, (i % q * z[0], i // q * z[1])) for i, p in enumerate(S)]; o.save(work / f's_{key}.jpg', quality=86)


def count_faces(work, name, W, H, tv_too=False):
    """모자이크를 끈 클립에 보이는 얼굴(0.5초마다). TV 속 얼굴과 얼굴처럼 보이는 무늬는 세지 않는다"""
    w, h = small(W, H); F, J, o = faces.Finder(w, h, .7), faces.Judge(), []
    for n, im in enumerate(raw_frames(name, w, h, work)):
        if n % 15 == 0:
            f = [x for x in F(im) if J.look(faces.cut(im, x)) >= .6]
            if f and not all(faces.inside(x, faces.screens(im)) for x in f): o.append(n)
    return o


def clipped(x):
    """찢어진 소리의 비율(%): 꼭대기에 세 표본 넘게 붙어 있는 곳"""
    o = 0
    for ch in x.T: h = np.abs(ch) >= .985; r = h[:-2] & h[1:-1] & h[2:]; o = max(o, r.mean() * 100 if len(r) else 0)
    return float(o)


def segment(kind, i, film, item, src, work, local):
    """클립 하나 → 표준 조각(영상 + 소리 + 재어 둔 값). 같은 설정이면 저장해 둔 것을 다시 쓴다"""
    c, (path, m) = film['clips'][i], item; W, H = BRAND[kind]['size']; N = frames_of(c); A = color.adjust(c, film); st = path.stat()
    key = hashlib.sha1(json.dumps([ENGINE, kind, path.name, st.st_size, int(st.st_mtime), {k: v for k, v in c.items() if k not in ('type',)}, A, lut_of(c), sound_of(c), local.get('photoMarkText') if c.get('photoMark') == 'diagonal' else '', BRAND['voice']], sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:16]
    name, js = f's_{key}.mp4', work / f's_{key}.json'
    if js.is_file() and (work / name).is_file(): return json.loads(js.read_text('utf8'))
    (work / f's_{key}.jpg').unlink(missing_ok=True)
    I = dict(name=name, key=key, frames=N, look=A, fixed='', errors=0, faces=0, mosaic=None, seen=[], clip=0.0, lufs=-99.0, lag=0.0)
    if m['photo']: photo(path, c, A, W, H, work, key, N, local)
    else:
        S = sample(path, c, m)
        if S is not None:
            A2, after, first = color.auto(S, c, A, src)
            if A2 != A: I['fixed'] = ' · '.join(f'{k} {A[v]:g} → {A2[v]:g}' for k, v in (('노출', 'exposure'), ('채도', 'saturation')) if A2[v] != A[v]); I['look'] = A = A2
        need = (c['out'] - c['in']); base = ['-v', 'error', '-ss', f'{c["in"]:.6f}', '-t', f'{need + .6 * c["speed"]:.6f}', '-i', path]
        V = vchain(work, key, c, A, m, W, H, src)
        try: r = encode(lambda: ff([*base, '-filter_complex', f'[0:v:0]{V}[v]', '-map', '[v]', '-frames:v', N, *vcodec('mid'), name], work), f'{i + 1}번째 클립 굽기')
        except Factory:                            # 원본을 그냥 풀어 봐도 안 되면 원본 잘못, 되면 공장 잘못
            t = ff([*base, '-map', '0:v:0', '-f', 'null', '-'], work)
            if t.returncode or t.err.strip(): I.update(got=0, color={}); return I
            raise
        bad = [l for l in r.err.splitlines() if re_bad(l)]; I['errors'] = len(bad)
        if sound_of(c) != 'mute':
            T = ''.join(f',atempo={x:.6f}' for x in tempos(c['speed'])); cut = f'apad,atrim=end_sample={N * SPF},asetpts=N/SR/TB'; den = f',{DENOISE},atrim=start_sample={denoise_delay()},asetpts=N/SR/TB' if sound_of(c) == 'voice' else ''
            g = f'[0:a:0]aresample={RATE}:async=1:first_pts=0,aformat=sample_fmts=fltp:channel_layouts=stereo,asplit=3[a][b][d];[a]highpass=f={VO["highpass"]}:p=2{T},{cut}[raw];[b]highpass=f={VO["highpass"]}:p=2{den}{T},{cut}[cl];[d]atrim=end={need:.6f}[src]'
            must(ff([*base, '-filter_complex', g, *sum((['-map', f'[{k}]', '-f', 'f32le', '-c:a', 'pcm_f32le', f's_{key}.{e}'] for k, e in (('raw', 'raw'), ('cl', 'cln'), ('src', 'src'))), [])], work), f'{i + 1}번째 클립 소리'); x = load(work / f's_{key}.src'); I['clip'] = clipped(x); (work / f's_{key}.src').unlink()
            I['lufs'] = ebur(['-f', 'f32le', '-ar', RATE, '-ac', 2, '-i', f's_{key}.cln'], work)[0]; I['lag'], I['like'] = lag(load(work / f's_{key}.raw'), load(work / f's_{key}.cln'))
    if not (work / f's_{key}.cln').is_file():
        for e in ('raw', 'cln'): np.zeros((N * SPF, 2), np.float32).tofile(work / f's_{key}.{e}')
    if not m['photo']:
        if c['blurFaces']: I['mosaic'] = blur(work, name, W, H, N, c, key); I['faces'] = I['mosaic']['masked']
        else: I['seen'] = count_faces(work, name, W, H)
    G, C = [], []
    for n, f in enumerate(tiny(work / name, kind == 'shorts')):
        x = f.astype(np.float32); G.append(half(x @ np.array([.2126, .7152, .0722], np.float32)))
        if n % 10 == 0: C.append(color.measure(x / 255))
    I['got'] = len(G); np.save(work / f's_{key}.npy', np.stack(G) if G else np.zeros((0, 1, 1), np.uint8)); I['color'] = {k: round(float(np.mean([x[k] for x in C])), 2) for k in C[0]} if C else {}
    js.write_text(json.dumps(I, ensure_ascii=False), 'utf8'); return I


def re_bad(l):
    l = l.lower(); return any(w in l for w in ('corrupt', 'invalid nal', 'error while decoding', 'truncat', 'partial file', 'invalid data', 'concealing')) and 'poc' not in l


def tempos(s):
    o = []
    while s > 2: o.append(2.0); s /= 2
    while s < .5: o.append(.5); s /= .5
    return o + ([s] if abs(s - 1) > 1e-6 else [])


def load(p): return np.fromfile(p, np.float32).reshape(-1, 2)


def photo(path, c, A, W, H, work, key, N, local):
    """사진: 자르지 않고 맞춰 넣고, 남는 자리는 같은 사진을 흐려 채운다"""
    import cv2
    from PIL import Image, ImageOps
    with Image.open(path) as im: im = ImageOps.exif_transpose(im).convert('RGB')
    if c['blurFaces']:
        a = np.array(im)[:, :, ::-1].copy(); J, Q = faces.Judge(), [] if c.get('blurScreens') else faces.screens(a); hide = [x for x in faces.Finder(a.shape[1], a.shape[0], .5)(a) if J.look(faces.cut(a, x)) >= .6 and not faces.inside(x, Q) and not any(faces.at_point(x, k['x'] * a.shape[1] / 100, k['y'] * a.shape[0] / 100) for k in c.get('blurSkip', []))]; a = faces.mosaic(a, [(*x[:4], x[5]) for x in hide]); im = Image.fromarray(a[:, :, ::-1])
    k = min(W / im.width, H / im.height); fg = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS); bg = ImageOps.fit(im, (W // 8, H // 8)); bg = Image.fromarray(cv2.GaussianBlur(np.array(bg), (0, 0), 6)).resize((W, H), Image.BICUBIC).point(lambda v: v * .72)
    bg.paste(fg, ((W - fg.width) // 2, (H - fg.height) // 2)); im = Image.fromarray((color.look(np.array(bg, np.float32) / 255, A, False) * 255).round().astype(np.uint8))
    if c.get('photoMark') == 'diagonal': im = draw.diagonal(im, local['photoMarkText'])
    im.save(work / f'p_{key}.png'); encode(lambda: ff(['-v', 'error', '-loop', 1, '-framerate', FPS, '-i', f'p_{key}.png', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-frames:v', N, *vcodec('mid'), f's_{key}.mp4'], work), '사진 굽기')


def lag(ref, got, span=.25):
    """두 소리가 얼마나 어긋났나(초)와 얼마나 닮았나(0~1). + 면 got 이 늦다"""
    a, b = ref.mean(1).astype(np.float64), got.mean(1).astype(np.float64); n = min(len(a), len(b), RATE * 20); a, b = a[:n] - a[:n].mean(), b[:n] - b[:n].mean(); e = math.sqrt((a * a).sum() * (b * b).sum())
    if n < RATE // 10 or e < 1e-6: return 0.0, 0.0
    f = 1 << (2 * n - 1).bit_length(); k = np.fft.irfft(np.fft.rfft(b, f) * np.conj(np.fft.rfft(a, f)), f); M = min(int(span * RATE), n - 1); v = np.concatenate([k[-M:], k[:M + 1]]); j = int(np.argmax(v)); return (j - M) / RATE, float(v[j] / e)


# ───────────────────────── 3. 이어 붙이기 ─────────────────────────
def check_segments(kind, film, G, R, work):
    """구운 조각에서 나온 문제를 edit.json 의 줄로 돌려준다"""
    for i, (c, I) in enumerate(zip(film['clips'], G)):
        p, nm = (kind, 'clips', i), f'{i + 1}번째 클립 "{c["source"]}"'
        if I['got'] != I['frames']: R.add(p + ('out',), f'{nm}: {I["frames"]}장이 있어야 하는데 {I["got"]}장만 나왔습니다. 원본이 중간에 끊겼습니다', '원본을 다시 내려받거나 out 을 줄이세요', 'broken')
        elif I['errors']: R.add(p + ('source',), f'{nm}: 쓰는 구간의 그림이 깨져 있습니다({I["errors"]}곳)', '원본을 다시 내려받거나 깨진 구간을 피해 in · out 을 바꾸세요', 'broken')
        if I['clip'] > .05: R.add(p + ('sound',), f'{nm}: 원본 소리가 찢어졌습니다(클리핑 {I["clip"]:.2f}%). 되살릴 수 없습니다', '다른 구간을 쓰거나 sound 를 "mute" 로 바꾸고 배경 음악으로 덮으세요', 'clipping')
        elif I['clip'] > .005: R.note(p + ('sound',), f'{nm}: 소리가 살짝 찢어진 곳이 있습니다(클리핑 {I["clip"]:.3f}%)', '들어 보고 정하세요', 'clipping')
        if not I['got']: continue
        g = np.load(work / f's_{I["key"]}.npy'); d = dark(g)
        if d: a, n = d; R.add(p, f'{nm}: 검은 화면이 {n}장 있습니다(원본 {c["in"] + a / FPS * c["speed"]:.2f}초부터)', '그 구간을 빼도록 in · out 을 바꾸세요', 'black')
        if not is_photo(c):
            s = still(g)
            if s >= FPS: R.note(p, f'{nm}: 그림이 {s / FPS:.1f}초 동안 멈춰 있습니다', '카메라가 멈췄는지 눈으로 확인하세요', 'freeze')
        if I['mosaic']:
            M, q = I['mosaic'], p + ('blurFaces',); when = lambda L: ', '.join(f'{c["in"] + a / FPS * c["speed"]:.1f}~{c["in"] + (b + 1) / FPS * c["speed"]:.1f}초' for a, b in L[:4])
            if M['miss']: R.add(q, f'{nm}: 가리지 못한 얼굴이 있습니다(원본 {when(M["miss"])})', '그 구간을 빼도록 in · out 을 바꾸세요. 얼굴이 아니거나 가리지 않아도 되는 얼굴이면 blurSkip 에 적으세요', 'face')
            if M['stray']: R.add(q, f'{nm}: 모자이크가 얼굴이 아닌 자리에 있거나 얼굴을 따라가지 못했습니다(원본 {when(M["stray"])})', 'out/불합격_모자이크검수.jpg 를 보고 그 구간을 빼도록 in · out 을 바꾸세요', 'stray')
            for k in M['lost']: R.add(p + ('blurSkip',), f'{nm}: {k[0]:g}초 화면의 가로 {k[1]:g}%, 세로 {k[2]:g}% 자리에 얼굴이 없습니다', '모자이크검수.jpg 의 "원본 몇 초" 와 괄호 안의 가로,세로를 다시 읽어 적거나 이 줄을 지우세요', 'skip')
            if M['tv']: R.note(q, f'{nm}: TV 화면 속 얼굴은 가리지 않았습니다(원본 {when(M["tv"])})', '가려야 하면 blurScreens 를 true 로 쓰세요. TV 가 아니라 창문이나 거울이면 꼭 true 로 쓰세요', 'tv')
            if M['ghost']: R.note(q, f'{nm}: 얼굴처럼 보였지만 아니라고 보고 가리지 않은 곳이 {len(M["ghost"])}곳 있습니다(원본 {c["in"] + M["ghost"][0][0] / FPS * c["speed"]:.1f}초 등)', '모자이크검수 그림의 회색 네모를 확인하세요', 'ghost')
        if I['seen']: R.note(p + ('blurFaces',), f'{nm}: 모자이크하지 않은 얼굴이 보입니다(원본 {c["in"] + I["seen"][0] / FPS * c["speed"]:.1f}초 등 {len(I["seen"])}곳)', '남의 얼굴이면 blurFaces 를 true 로 바꾸세요', 'face')
        if c['blurFaces'] and not I['faces'] and not is_photo(c): R.note(p + ('blurFaces',), f'{nm}: 모자이크를 켰지만 찾은 얼굴이 없습니다', '얼굴이 정말 없는지 눈으로 확인하세요', 'face')
        for k, lim in color.LIMIT.items():
            if I['color'].get(k, 0) > lim: R.note(p + ('look',), f'{nm}: {color.NAME[k]} {I["color"][k]:.1f}%(기준 {lim:g}%)', {'high': '노출을 낮추거나 다른 구간을 쓰세요', 'black': '노출을 올리거나 대비를 낮추세요', 'sat': '채도를 낮추세요'}[k], 'color')


def dark(g):
    """검은 장이 처음 나오는 자리와 수. 98% 넘게 어두우면 검은 장"""
    b = (g <= 18).reshape(len(g), -1).mean(1) >= .98; return (int(np.argmax(b)), int(b.sum())) if b.any() else None


def still(g):
    if len(g) < 2: return 0
    d = np.abs(g[1:].astype(np.int16) - g[:-1]).reshape(len(g) - 1, -1).max(1) == 0; best = run_ = 0
    for x in d: run_ = run_ + 1 if x else 0; best = max(best, run_)
    return best


def loop_cut(x, a, b, n):
    """되풀이 구간만 남기고, 끝 n 표본을 시작 바로 앞 소리와 겹쳐 잇는다"""
    o = x[a:b].copy(); t = np.linspace(0, 1, n, dtype=np.float32)[:, None] * np.pi / 2; o[-n:] = o[-n:] * np.cos(t) + x[a - n:a] * np.sin(t); return o


def sound(kind, film, T, G, src, work):
    """조각 소리 → 크기 맞춤 → 배경 음악(목소리가 나오면 저절로 작아짐) → 루프 이음매. 반환: 섞은 소리, 클립마다 바꾼 크기(dB)"""
    AU = film['audio']; bus, note = [], []
    for i, (c, I) in enumerate(zip(film['clips'], G)):
        x = load(work / f's_{I["key"]}.cln')
        if sound_of(c) != 'mute' and I['lufs'] > -60:
            want = VO['levelLufs'] + (db(AU['ambienceVolume'] / 100) if sound_of(c) == 'ambience' else 0); g = max(-30, min(VO['maxGainDb'], want - I['lufs'])); x = x * lin(g); note.append(round(g, 1))
        else: x = x * 0; note.append(None)
        n = RATE // 100; f = np.linspace(0, 1, n, dtype=np.float32)[:, None]; x[:n] *= f; x[-n:] *= f[::-1]; bus.append(x)
    bus = np.concatenate(bus); n = T['total'] * SPF; assert len(bus) == n
    if AU['bgm'] != 'none' and AU['bgmVolume']:
        f, _ = find(AU['bgm'], index(src)); v = VO['levelLufs'] + db(AU['bgmVolume'] / 100) - ebur(f)[0]; bus.tofile(work / 'bus.f32'); fade = f',afade=t=in:d=0.6,afade=t=out:st={T["total"] / FPS - 2:.3f}:d=2' if kind == 'longform' else ''
        must(ff(['-v', 'error', '-stream_loop', -1, '-i', f, '-f', 'f32le', '-ar', RATE, '-ac', 2, '-i', 'bus.f32', '-filter_complex',
                 f'[0:a:0]aresample={RATE},aformat=sample_fmts=fltp:channel_layouts=stereo,volume={v:.2f}dB,atrim=end_sample={n}{fade}[m];[1:a]asplit[k][d];[m][k]sidechaincompress=threshold=0.05:ratio=4:attack=60:release=700[q];[d][q]amix=inputs=2:normalize=0:duration=first,atrim=end_sample={n}[o]', '-map', '[o]', '-f', 'f32le', '-c:a', 'pcm_f32le', 'mix.f32'], work), '배경 음악 섞기'); mix = load(work / 'mix.f32')
        for p in ('bus.f32', 'mix.f32'): (work / p).unlink()
    else: mix = bus
    if kind == 'shorts': mix = loop_cut(mix, T['a'] * SPF, T['b'] * SPF, round(film['loop']['blend'] * FPS) * SPF)
    return mix, note


def master(mix, work, name):
    """-14 LUFS, TP -1.5 dBTP 이하가 될 때까지 크기와 천장을 고쳐 가며 굽고, 구운 파일을 다시 잰다"""
    n = len(mix); mix.tofile(work / 'pre.f32'); inp = ['-f', 'f32le', '-ar', RATE, '-ac', 2, '-i', 'pre.f32']; I, _ = ebur(inp, work)
    if I < -70: raise Factory('완성본에 소리가 없습니다')
    gain, top, best = LOUD['lufs'] - I, -2.0, None
    for _ in range(8):
        must(ff(['-v', 'error', *inp, '-af', f'volume={gain:.3f}dB,aresample={RATE * 4},alimiter=limit={lin(top):.5f}:attack=5:release=80:level=0:latency=1,aresample={RATE},apad,atrim=end_sample={n}', '-c:a', 'aac', '-b:a', '256k', '-ar', RATE, '-ac', 2, name], work), '음량 맞추기'); i, tp = ebur(work / name); e = abs(i - LOUD['lufs'])
        if tp <= LOUD['truePeak'] and (best is None or e < best[0]): best = (e, i, tp)
        if tp <= LOUD['truePeak'] and e <= .11: break
        if tp > LOUD['truePeak']: top -= tp - LOUD['truePeak'] + .1
        gain += LOUD['lufs'] - i
    (work / 'pre.f32').unlink(); return i, tp


def picture(kind, film, T, G, work, name):
    W, H = BRAND[kind]['size']; F = T['final']; (work / 'list.txt').write_text(''.join(f"file '{I['name']}'\n" for I in G), 'ascii'); P = draw.plan(kind, film); inp = ['-f', 'concat', '-safe', '0', '-i', 'list.txt']; g = f'[0:v]settb=1/{FPS},setpts=N,fps={FPS}'; last = 'v0'
    if kind == 'shorts':
        k = round(film['loop']['blend'] * FPS); a, b = T['a'], T['b']
        g += f',split[x][y];[x]trim=start_frame={a}:end_frame={b},setpts=PTS-STARTPTS,fps={FPS}[xa];[y]trim=start_frame={a - k - 1}:end_frame={a},setpts=PTS-STARTPTS,fps={FPS}[ya];[xa][ya]xfade=transition=fade:duration={k / FPS:.6f}:offset={(F - k - 1) / FPS:.6f}[v0]'
    else: g += '[v0]'
    if P:
        inp += ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{W}x{P["h"]}', '-r', FPS, '-i', '-']; g += f';[1:v]scale=out_color_matrix=bt709:out_range=tv,format=yuva420p[s];[v0][s]overlay=0:{P["y"]}:eof_action=repeat[v1]'; last = 'v1'
        if P['badge']: from PIL import Image; Image.fromarray(P['badge'][0]).save(work / 'badge.png'); inp += ['-i', 'badge.png']; g += f';[2:v]scale=out_color_matrix=bt709:out_range=tv,format=yuva420p[t];[v1][t]overlay=0:{P["badge"][1]}:eof_action=repeat[v2]'; last = 'v2'
    def build():
        args = [tool('ffmpeg'), '-v', 'error', '-y', *inp, '-filter_complex', f'{g};[{last}]format=yuv420p[o]', '-map', '[o]', '-frames:v', F, *vcodec('final'), name]; log = open(work / 'pipe.log', 'wb'); e = subprocess.Popen([str(a) for a in args], stdin=subprocess.PIPE, stderr=log, stdout=subprocess.DEVNULL, cwd=work)
        try:
            if P:
                for b in draw.strip(P, W, F, FPS): e.stdin.write(b)
            e.stdin.close()
        except (BrokenPipeError, OSError): pass
        e.wait(); log.close(); e.err = (work / 'pipe.log').read_text('utf8', 'replace'); return e
    encode(build, '완성본 굽기'); return P


def mux(work, v, a, out): must(ff(['-v', 'error', '-i', v, '-i', a, '-map', '0:v:0', '-map', '1:a:0', '-c', 'copy', '-map_metadata', '-1', '-video_track_timescale', '30000', '-movflags', '+faststart', out], work), 'MP4 묶기')
