# -*- coding: utf-8 -*-
"""FFmpeg 부르기: 프로그램 찾기, 원본 정보 읽기, 그래픽카드 인코더 시험과 CPU 폴백"""
import functools, json, os, re, shutil, struct, subprocess
from fractions import Fraction
from pathlib import Path

from .rules import BRAND, FPS, HERE, PHOTO


class Factory(Exception):
    """공장 쪽 문제(프로그램 없음, LUT 없음, 렌더 실패). edit.json 잘못이 아니다"""


@functools.lru_cache(None)
def tool(name):
    exe = name + ('.exe' if os.name == 'nt' else '')
    for p in [os.environ.get('VLOG_' + name.upper()), HERE / 'bin' / exe, *(HERE / 'bin').glob('*/bin/' + exe)]:
        if p and Path(p).is_file(): return str(p)
    p = shutil.which(name)
    if not p: raise Factory(f'{name} 이(가) 없습니다. README.md 의 "처음 한 번" 대로 ffmpeg 를 bin 폴더에 넣으세요')
    return p


def run(args, cwd=None, binary=False, **k):
    r = subprocess.run([str(a) for a in args], cwd=cwd, stdin=subprocess.DEVNULL if 'input' not in k else None, stdout=subprocess.PIPE, stderr=subprocess.PIPE, **k)
    r.err = r.stderr.decode('utf8', 'replace'); r.out = r.stdout if binary else r.stdout.decode('utf8', 'replace')
    return r


def ff(args, cwd=None, **k): return run([tool('ffmpeg'), '-hide_banner', '-nostdin', '-y', *args] if 'input' not in k else [tool('ffmpeg'), '-hide_banner', '-y', *args], cwd, **k)


def must(r, what):
    if r.returncode: raise Factory(f'{what} 에 실패했습니다: ' + ' / '.join([l for l in r.err.strip().splitlines() if l.strip()][-3:])[:500])
    return r


def whole_mp4(path):
    """MP4 상자가 적어 둔 길이만큼 파일이 실제로 있는가. 내려받다 끊긴 파일도 ffprobe 는 멀쩡하다고 답할 때가 있다"""
    end, at, kinds = path.stat().st_size, 0, set()
    with path.open('rb') as f:
        while at < end:
            f.seek(at); h = f.read(16)
            if len(h) < 8: return False
            n, k = struct.unpack('>I4s', h[:8])
            if n == 1 and len(h) == 16: n = struct.unpack('>Q', h[8:])[0]
            elif n == 0: n = end - at
            if n < 8 or at + n > end: return False
            kinds.add(k); at += n
    return {b'moov', b'mdat'} <= kinds


def rate(s):
    try: return float(Fraction(s))
    except (ValueError, ZeroDivisionError, TypeError): return 0.0


def probe(path):
    """원본 정보. 못 읽으면 None"""
    path = Path(path)
    if path.suffix.lower() in PHOTO:
        try:
            from PIL import Image, ImageOps
            with Image.open(path) as im: im.load(); w, h = ImageOps.exif_transpose(im).size
            return dict(photo=True, w=w, h=h, dur=0, audio=False, bits=8, fps=0, vfr=False, trc='', matrix='', range='')
        except Exception: return None
    if path.suffix.lower() in ('.mp4', '.mov', '.m4v') and not whole_mp4(path): return None
    r = run([tool('ffprobe'), '-v', 'error', '-show_streams', '-show_format', '-of', 'json', path])
    try: d = json.loads(r.out or '{}')
    except ValueError: return None
    S = d.get('streams', []); v = next((s for s in S if s.get('codec_type') == 'video' and not s.get('disposition', {}).get('attached_pic')), None); a = next((s for s in S if s.get('codec_type') == 'audio'), None)
    if r.returncode or not v: return None
    rot = next((int(x['rotation']) for x in v.get('side_data_list', []) if 'rotation' in x), 0); w, h = v['width'], v['height']
    sar = rate((v.get('sample_aspect_ratio') or '1:1').replace(':', '/')) or 1; w = round(w * sar)
    if rot % 180: w, h = h, w
    m = re.search(r'p(\d\d)(le|be)', v.get('pix_fmt', '')); avg, base = rate(v.get('avg_frame_rate')), rate(v.get('r_frame_rate'))
    return dict(photo=False, w=w, h=h, dur=float(v.get('duration') or d['format'].get('duration') or 0), audio=bool(a), adur=float((a or {}).get('duration') or 0), bits=int(m[1]) if m else 8, fps=avg or base, vfr=bool(avg and base and abs(avg - base) > .05),
                trc=v.get('color_transfer', ''), matrix=v.get('color_space', ''), range=v.get('color_range', ''), codec=v.get('codec_name', ''), rate=int((a or {}).get('sample_rate') or 0))


# ───────────────────────── 인코더 ─────────────────────────
TAG = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv']
NV = dict(mid=['-c:v', 'h264_nvenc', '-preset', 'p3', '-rc', 'constqp', '-qp', '14', '-bf', '0', '-g', '30'],
          final=['-c:v', 'h264_nvenc', '-preset', 'p5', '-tune', 'hq', '-rc', 'vbr', '-cq', '19', '-b:v', '0', '-maxrate', '32M', '-bufsize', '64M', '-spatial-aq', '1', '-bf', '2', '-g', '60', '-profile:v', 'high'])     # GTX 1060(Pascal)이 받는 옵션만
CPU = dict(mid=['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-bf', '0', '-g', '30'],
           final=['-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-maxrate', '32M', '-bufsize', '64M', '-g', '60', '-profile:v', 'high'])
_state = dict(nv=None, why='')


def nvenc():
    """목록에 있는지가 아니라 실제로 1초를 구워 본다. 드라이버가 낡았거나 카드가 없으면 여기서 걸린다"""
    if _state['nv'] is None:
        if os.environ.get('VLOG_ENCODER') == 'cpu': _state.update(nv=False, why='CPU 로 고정함'); return False
        r = None
        for k in ('mid', 'final'):
            r = ff(['-v', 'error', '-f', 'lavfi', '-i', f'testsrc2=s=1920x1080:r={FPS}:d=1', '-pix_fmt', 'yuv420p', *NV[k], '-f', 'null', '-'])
            if r.returncode: break
        L = [re.sub(r'^\[[^\]]*\]\s*', '', l) for l in r.err.splitlines() if re.search('driver|nvenc|cuda|capable|memory', l, re.I)]
        _state.update(nv=r.returncode == 0, why='' if r.returncode == 0 else (L[0] if L else '알 수 없음')[:160])
    return _state['nv']


def encoder(): return ('h264_nvenc(그래픽카드)' if nvenc() else 'libx264(CPU)'), _state['why']
def vcodec(k): return [*(NV if nvenc() else CPU)[k], '-pix_fmt', 'yuv420p', *TAG, '-video_track_timescale', '30000']


def encode(build, what, cwd=None):
    """build(코덱 옵션) → 결과. 그래픽카드가 중간에 실패하면 CPU 로 한 번 더 한다"""
    r = build()
    if r.returncode and _state['nv']:
        _state.update(nv=False, why='굽는 도중 그래픽카드 인코더가 멈춤: ' + (r.err.strip().splitlines() or [''])[-1][:120]); print('  ! 그래픽카드 인코더가 멈춰 CPU 로 다시 굽습니다'); r = build()
    return must(r, what)


def ebur(path_or_args, cwd=None):
    """(LUFS, dBTP)"""
    a = path_or_args if isinstance(path_or_args, list) else ['-i', path_or_args]
    r = ff(['-nostats', *a, '-map', '0:a:0', '-af', 'ebur128=peak=true:framelog=verbose', '-f', 'null', '-'], cwd); t = r.err[r.err.rfind('Summary:'):]
    i = re.search(r'\bI:\s*(-?[\d.]+|-inf|nan)\s*LUFS', t); p = re.search(r'Peak:\s*(-?[\d.]+|-inf|nan)\s*dBFS', t); f = lambda m: float(m[1]) if m and m[1] not in ('nan', '-inf') else -99.0
    return f(i), f(p)
