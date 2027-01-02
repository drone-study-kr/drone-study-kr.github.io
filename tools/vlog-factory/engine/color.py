# -*- coding: utf-8 -*-
"""색보정. 순서는 팀의 3단계를 따른다: ① 노출·색온도(LUT 앞) → ② 공식 변환 LUT 한 번 → ③ 룩(대비·채도·색조).
①은 lutrgb, ②는 공식 .cube 를 그대로 lut3d, ③은 여기서 계산해 만든 룩 .cube 로 건다."""
import functools, hashlib, json, os
from pathlib import Path

import numpy as np

from .media import Factory
from .rules import BRAND, HERE, lut_of

REG = json.loads((HERE / 'luts/luts.json').read_text('utf8'))
LOG_STOP = .06            # 로그 화면에서 한 스톱이 차지하는 폭(근삿값)
LIMIT = dict(high=3.0, black=10.0, sat=6.0)      # 퍼센트. 넘으면 보고서에 적고, 노출과 채도를 저절로 누른다
NAME = dict(high='하이라이트 날림', black='블랙 뭉개짐', sat='과채도')


def adjust(c, film):
    g, o = film['look'], c.get('look', {}); P = BRAND['looks'][g['preset']]
    v = {k: g.get(k, 0) + o.get(k, 0) for k in ('exposure', 'contrast', 'temperature', 'saturation')}
    return dict(exposure=max(-1, min(1, v['exposure'])), contrast=max(-25, min(25, v['contrast'] + P['contrast'])), temperature=max(-25, min(25, v['temperature'] + P['temperature'])), saturation=max(-25, min(25, v['saturation'] + P['saturation'])), tint=P['tint'])


def lut_dirs(src=None):
    o = [os.environ.get('VLOG_LUT_DIR'), HERE / 'luts']
    if src: o += [Path(src), Path(src) / 'LUT']
    return [Path(d) for d in o if d]


def find_lut(key, src=None):
    """공식 LUT 파일. 이름과 지문이 모두 맞아야 한다"""
    e = REG[key]; wrong = None
    for d in lut_dirs(src):
        p = d / e['file']
        if not p.is_file(): continue
        if os.environ.get('VLOG_TEST_LUT') == '1' or sha(p) == e['sha256']: return p
        wrong = p
    if wrong: raise Factory(f'LUT 지문이 공식 파일과 다릅니다: {e["file"]} — DJI 다운로드 센터(오즈모 포켓 4P → Transcoders)에서 다시 받으세요')
    raise Factory(f'공식 LUT 가 없습니다: {e["file"]} — tools/vlog-factory/luts 폴더에 넣으세요(Drive 의 LUT 폴더에 있는 파일 그대로)')


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()


@functools.lru_cache(8)
def read_cube(path):
    n, v = 0, []
    for l in open(path, encoding='utf8', errors='replace'):
        l = l.strip()
        if l.startswith('LUT_3D_SIZE'): n = int(l.split()[1])
        elif l and (l[0].isdigit() or l[0] in '-.'): v.append([float(x) for x in l.split()[:3]])
    a = np.array(v, np.float32)
    if n < 2 or len(a) != n ** 3: raise Factory(f'LUT 파일이 깨졌습니다: {Path(path).name}')
    return a.reshape(n, n, n, 3)                                    # [B][G][R]


def apply_cube(x, T):
    n = T.shape[0]; p = np.clip(x, 0, 1) * (n - 1); i = np.minimum(p.astype(int), n - 2); f = (p - i).astype(np.float32); o = 0
    for b in (0, 1):
        for g in (0, 1):
            for r in (0, 1): w = (f[..., 0] if r else 1 - f[..., 0]) * (f[..., 1] if g else 1 - f[..., 1]) * (f[..., 2] if b else 1 - f[..., 2]); o = o + w[..., None] * T[i[..., 2] + b, i[..., 1] + g, i[..., 0] + r]
    return o


def pre(x, A, log):
    """① LUT 앞: 로그 화면의 노출과 색온도"""
    if not log: return x
    t = A['temperature'] * .0009; return np.clip(x + A['exposure'] * LOG_STOP + np.array([t, 0, -t], np.float32), 0, 1)


def look(x, A, log):
    """③ 룩. Rec.709 화면값 0~1. 밝은 곳은 어깨를 둥글려 눕히고, 이미 진한 색에는 채도를 덜 더한다"""
    x = np.clip(x, 0, 1).astype(np.float32)
    if not log and (A['exposure'] or A['temperature']):
        t = A['temperature'] * .006; l = x ** 2.2 * 2.0 ** A['exposure'] * np.array([1 + t, 1, 1 - t], np.float32)
        top = 2.0 ** A['exposure'] * (1 + abs(t)); k = .7
        if top > 1: l = np.where(l > k, k + (1 - k) * (1 - np.exp(-(l - k) / (1 - k))) / (1 - np.exp(-(top - k) / (1 - k))), l)
        x = np.clip(l, 0, 1) ** (1 / 2.2)
    a = A['contrast'] / 50; x = x + a * 4 * x * (1 - x) * (x - .5)
    y = (x * np.array([.2126, .7152, .0722], np.float32)).sum(-1, keepdims=True); mx, mn = x.max(-1, keepdims=True), x.min(-1, keepdims=True); s0 = (mx - mn) / np.maximum(mx, 1e-4); s = A['saturation'] / 50; x = y + (x - y) * (1 + (s * (1 - s0) if s > 0 else s))
    if A['tint']: k = A['tint'] * .018; lo, hi = (1 - y) ** 2 * y * 4, y ** 2 * (1 - y) * 4; x = x + lo * np.array([-k, .2 * k, k], np.float32) + hi * np.array([k, .25 * k, -k], np.float32)
    return np.clip(x, 0, 1)


def neutral(A, log): return not any(A[k] for k in ('contrast', 'saturation', 'tint')) and (log or not (A['exposure'] or A['temperature']))


def write_look(path, A, log, n=33):
    g = np.linspace(0, 1, n, dtype=np.float32); B, G, R = np.meshgrid(g, g, g, indexing='ij'); o = look(np.stack([R, G, B], -1).reshape(-1, 3), A, log)
    with open(path, 'w', encoding='ascii', newline='\n') as f: f.write(f'LUT_3D_SIZE {n}\n'); f.write('\n'.join('%.6f %.6f %.6f' % tuple(v) for v in o) + '\n')


def chain(work, tag, c, A, src):
    """FFmpeg 필터 줄. LUT 는 짧은 영문 이름으로 작업 폴더에 베껴 둔다(윈도우 경로의 : 와 한글 때문)"""
    key = lut_of(c); log = key != 'none'; o = []
    if log:
        t = A['temperature'] * .0009; d = [A['exposure'] * LOG_STOP + k for k in (t, 0, -t)]
        if any(d): o.append('lutrgb=' + ':'.join(f"{ch}='clip(val+{v:.6f}*maxval,0,maxval)'" for ch, v in zip('rgb', d)))
        p = work / f'lut_{key.replace("-", "_")}.cube'
        if not p.is_file(): p.write_bytes(find_lut(key, src).read_bytes())
        o.append(f'lut3d=file={p.name}:interp=tetrahedral')
    if not neutral(A, log): p = work / f'look_{tag}.cube'; write_look(p, A, log); o.append(f'lut3d=file={p.name}:interp=tetrahedral')
    return o


def grade(x, c, A, src):
    key = lut_of(c); log = key != 'none'
    if log: x = apply_cube(pre(x, A, log), read_cube(str(find_lut(key, src))))
    return look(x, A, log)


def measure(x):
    """화면 몇 %가 하얗게 날아갔고, 까맣게 묻혔고, 색이 넘쳤는가"""
    mx, mn = x.max(-1), x.min(-1); return dict(high=float((mn >= .98).mean() * 100), black=float((mx <= .02).mean() * 100), sat=float(((mx - mn) / np.maximum(mx, 1e-4) > .92)[mx > .3].sum() / mx.size * 100), mean=float(x.mean() * 100))


def auto(samples, c, A, src):
    """날리거나 넘치면 노출과 채도를 조금씩 낮춘다. 원본이 이미 날아간 만큼은 되살릴 수 없어 기준에서 뺀다"""
    A = dict(A); log = lut_of(c) != 'none'; m = measure(grade(samples, c, A, src)); base = measure(samples)['high'] if not log else 0; first, e0, s0 = m, A['exposure'], A['saturation']
    while m['high'] > max(LIMIT['high'], base + 1) and A['exposure'] > max(-1, e0 - .5) + 1e-6: A['exposure'] = round(A['exposure'] - .1, 2); m = measure(grade(samples, c, A, src))
    if m['high'] > first['high'] - .5: A['exposure'] = e0; m = measure(grade(samples, c, A, src))       # 낮춰도 나아지지 않으면 어둡게 만들지 않는다
    while m['sat'] > LIMIT['sat'] and A['saturation'] > max(-25, s0 - 15): A['saturation'] -= 3; m = measure(grade(samples, c, A, src))
    return A, m, first
