# -*- coding: utf-8 -*-
"""완성본 실측 검수. 만든 셈을 믿지 않고, 다 구운 MP4 와 SRT 를 다시 열어 잰다. 하나라도 어긋나면 납품하지 않는다."""
import json, math, re

import numpy as np

from .jsonline import FILM, LANGS, LN
from .media import ebur, ff, must, run, tool, whole_mp4
from .render import TH, TW, dark, db, half, lag, load, loop_cut, tiny
from .rules import BRAND, FPS, RATE, SPF, mmss

LOUD = BRAND['loudness']
SYNC, LAG, SILENT = .05, .005, {'longform': 3.0, 'shorts': 1.5}


class Sheet:
    """검수표. ok 가 아니면 막는다"""
    def __init__(s): s.rows = []
    def add(s, item, ok, value, rule, fix=''): s.rows.append(dict(item=item, ok=bool(ok), value=value, rule=rule, fix=fix))
    @property
    def bad(s): return [r for r in s.rows if not r['ok']]


def stream_info(path):
    d = json.loads(must(run([tool('ffprobe'), '-v', 'error', '-show_streams', '-show_format', '-of', 'json', path]), '완성본 읽기').out); S = d['streams']
    return next(s for s in S if s['codec_type'] == 'video'), next((s for s in S if s['codec_type'] == 'audio'), None), d['format']


def pts(path):
    r = must(run([tool('ffprobe'), '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', path]), '프레임 시각 읽기'); return np.sort(np.array([float(x.strip(',')) for x in r.out.split() if x.strip(',') not in ('', 'N/A')]))


def gray(path, portrait): return np.stack([half(x @ np.array([.2126, .7152, .0722], np.float32)) for x in (f.astype(np.float32) for f in tiny(path, portrait))])


def pcm(path, cwd): r = must(ff(['-v', 'error', '-i', path, '-map', '0:a:0', '-ar', RATE, '-ac', 2, '-f', 'f32le', '-'], cwd, binary=True), '소리 풀기'); return np.frombuffer(r.stdout, np.float32).reshape(-1, 2)


def mask(kind, P, shape):
    """글자가 얹힌 자리를 뺀 나머지(작은 그림 기준)"""
    m = np.ones(shape, bool); k = shape[0] / BRAND[kind]['size'][1]
    for y, h in ([(P['y'], P['h'])] if P else []) + ([(P['badge'][1], P['badge'][2])] if P and P['badge'] else []): m[max(0, int(y * k) - 1):math.ceil((y + h) * k) + 1] = False
    return m


def cut_points(kind, T, blend):
    """실측할 자리: 모든 클립 경계(완성본 장 번호)"""
    o = [(i, a - T['a']) for i, (a, n) in enumerate(T['rows']) if i]; return [(i, f) for i, f in o if 6 <= f <= T['final'] - (blend + 8 if kind == 'shorts' else 6)]


def shift_at(g, ref, f, m, span=6, reach=6):
    """경계 앞뒤 그림을 견줘 완성본이 몇 장 밀렸는지. 움직임이 없어 알 수 없으면 None"""
    w = ref[max(0, f - span):f + span].astype(np.float32)[:, m]; E = {}
    for d in range(-reach, reach + 1):
        a = max(0, f - span) + d
        if a < 0 or a + len(w) > len(g): continue
        E[d] = float(np.abs(g[a:a + len(w)].astype(np.float32)[:, m] - w).mean())
    if 0 not in E: return None, 99.0
    d = min(E, key=lambda k: (E[k], abs(k)))
    if E[d] > E[0] - .12: d = 0
    return (None if max(E.values()) - min(E.values()) < .12 else d), E[0]


def quiet(x, sec):
    """-50 dBFS 아래로 sec 초 넘게 이어지는 첫 자리(초, 길이)"""
    n = RATE // 10; k = len(x) // n; r = np.sqrt((x[:k * n].reshape(k, -1) ** 2).mean(1)) < 10 ** (-50 / 20); a = None
    for i, q in enumerate([*r, False]):
        if q and a is None: a = i
        if not q and a is not None:
            if (i - a) / 10 >= sec: return a / 10, (i - a) / 10
            a = None


def read_srt(path):
    o = []
    for b in re.split(r'\n\s*\n', path.read_bytes().decode('utf8').replace('\r\n', '\n').strip()):
        L = b.split('\n'); m = re.fullmatch(r'(\d+):(\d\d):(\d\d),(\d{3}) --> (\d+):(\d\d):(\d\d),(\d{3})', L[1].strip()) if len(L) > 2 else None
        if not m or not L[0].strip().isdigit(): raise ValueError(b[:60])
        v = [int(x) for x in m.groups()]; o.append((((v[0] * 60 + v[1]) * 60 + v[2]) * 1000 + v[3], ((v[4] * 60 + v[5]) * 60 + v[6]) * 1000 + v[7], '\n'.join(L[2:])))
    return o


def check_srt(film, files, dur, Q):
    E = film['captions']; worst, why = 0, []
    for l in LANGS:
        try: C = read_srt(files[l])
        except (OSError, ValueError, UnicodeDecodeError) as e: why.append(f'{LN[l]}: 읽을 수 없음({e})'); continue
        if len(C) != len(E): why.append(f'{LN[l]}: {len(C)}개(있어야 할 수 {len(E)}개)'); continue
        for k, ((a, b, t), e) in enumerate(zip(C, E), 1):
            worst = max(worst, abs(a - round(e['start'] * 1000)), abs(b - round(e['end'] * 1000)))
            if t != e['text'][l].strip(): why.append(f'{LN[l]} {k}번: 글이 다름')
            if b <= a: why.append(f'{LN[l]} {k}번: 끝이 시작보다 빠름')
            if k > 1 and a < C[k - 2][1]: why.append(f'{LN[l]} {k}번: 앞 자막과 겹침')
            if b > dur * 1000 + 1: why.append(f'{LN[l]} {k}번: 영상 끝({mmss(dur)})을 넘김')
    Q.add('SRT 5개국어', not why, '; '.join(why[:4]) or f'5개 파일 × {len(E)}줄, 누락 0 · 겹침 0 · 역전 0', '누락·겹침·역전 0', '자막 파일을 손으로 고치지 말고 edit.json 을 고쳐 다시 만드세요'); Q.add('SRT 타임코드 밀림', worst == 0 and not why, f'{worst} ms', '0 ms', '위와 같습니다')


def seam(g, x):
    """마지막 장 → 첫 장의 차이를 평소 이웃한 장 사이의 차이와 견준다"""
    d = np.abs(g[1:].astype(np.float32) - g[:-1]).reshape(len(g) - 1, -1).mean(1); e = float(np.abs(g[-1].astype(np.float32) - g[0]).mean()); near = np.concatenate([d[:15], d[-15:]]); n = RATE // 50; a, b = (db(float(np.sqrt((y ** 2).mean()))) for y in (x[-n:], x[:n]))
    return e, float(np.percentile(near, 90)), abs(a - b), abs(float((x[-1] - x[0]).mean()))


def inspect(kind, film, T, G, P, path, srt, work, ref, R):
    """완성본 하나를 모두 잰다. R 이 있으면 클립 줄 번호로 알릴 수 있는 문제를 함께 적는다"""
    Q = Sheet(); W, H = BRAND[kind]['size']; F = T['final']; want = F / FPS; nm = FILM[kind]
    if not whole_mp4(path): Q.add('파일', False, '중간에 끊긴 MP4', '온전한 MP4', '다시 렌더하세요'); return Q
    v, a, fm = stream_info(path)
    Q.add('규격', (v['width'], v['height']) == (W, H) and v['codec_name'] == 'h264' and v['pix_fmt'] == 'yuv420p', f'{v["width"]}×{v["height"]} {v["codec_name"]} {v["pix_fmt"]}', f'{W}×{H} h264 yuv420p')
    if not a: Q.add('소리 트랙', False, '없음', 'AAC 48 kHz 스테레오'); return Q
    Q.add('소리 규격', a['codec_name'] == 'aac' and int(a['sample_rate']) == RATE and a['channels'] == 2, f'{a["codec_name"]} {a["sample_rate"]} Hz {a["channels"]}ch', 'aac 48000 Hz 2ch')
    p = pts(path); dev = float(np.abs(np.diff(p) - 1 / FPS).max()) if len(p) > 1 else 9
    Q.add('고정 프레임(CFR)', len(p) == F and dev < .0011, f'{len(p):,}장, 간격 오차 최대 {dev * 1000:.2f} ms', f'{F:,}장, 30장/초 고정')
    vs, as_ = float(v.get('start_time') or 0), float(a.get('start_time') or 0); Q.add('시작 시각(PTS)', abs(vs) < .0011 and abs(as_) < .0011, f'영상 {vs:.3f}초 · 소리 {as_:.3f}초', '둘 다 0')
    vd, ad = float(v['duration']), float(a['duration']); x = pcm(path, work); pd = len(x) / RATE
    Q.add('영상·소리 길이', abs(vd - ad) <= SYNC and abs(vd - pd) <= SYNC and abs(vd - want) <= .001, f'영상 {vd:.3f}초 · 소리 {ad:.3f}초(풀어 잰 값 {pd:.3f}초) · 차이 {abs(vd - ad) * 1000:.0f} ms', '차이 0.05초 이하', '다시 렌더하세요. 되풀이되면 work 폴더를 지우고 다시 하세요')
    g = gray(path, kind == 'shorts'); allg = np.concatenate([np.load(work / f's_{I["key"]}.npy') for I in G]); base = allg[T['a']:T['b']]; m = mask(kind, P, g.shape[1:]); k = round(film['loop']['blend'] * FPS) if kind == 'shorts' else 0
    if len(g) != len(base): Q.add('화면 이어짐', False, f'{len(g)}장', f'{len(base)}장'); return Q
    # 경계마다 그림과 소리가 몇 밀리초 밀렸나
    C = cut_points(kind, T, k); D = [(i, f, *shift_at(g, base, f, m)) for i, f in C]; off = [(i, d) for i, _, d, _ in D if d]; seen = sum(d is not None for _, _, d, _ in D); worst = max([abs(d) for _, d in off], default=0)
    Q.add('클립 경계 그림 밀림', not off, f'경계 {len(C)}곳 가운데 {seen}곳 실측, 최대 {worst}장({worst / FPS * 1000:.0f} ms)' + (f' — {off[0][0] + 1}번째 클립부터' if off else ''), '0장')
    # 완성본의 소리를 굽기 전에 섞어 둔 소리와 자리마다 견준다. 닮지 않아 잴 수 없으면 건너뛰지 않고 막는다
    L, lost, s = [], [], RATE // 2
    for i, f in [(0, 0), *C, (len(G) - 1, F)]:
        c = min(max(f * SPF, s), F * SPF - s); r = ref[c - s:c + s]
        if float(np.sqrt((r ** 2).mean())) < 1e-3: continue            # 들리지 않는 자리
        d, like = lag(r, x[c - s:c + s], .3); L.append((i, d)); lost += [i] if like < .8 else []
    pre = max([abs(I['lag']) for I in G if I['lufs'] > -60 and I.get('like', 0) > .5], default=0); lw = max([abs(d) for _, d in L] + [pre]); good = lw <= LAG and not lost
    Q.add('클립 경계 소리 밀림', good, f'{len(L)}곳 실측, 최대 {lw * 1000:.1f} ms' + ('' if good else f' — {(lost or [max(L, key=lambda t: abs(t[1]))[0]])[0] + 1}번째 클립 근처' + (f', 원래 소리와 맞지 않는 곳 {len(lost)}곳' if lost else '')), '5 ms 이하'); Q.add('누적 드리프트', worst == 0 and good and abs(vd - pd) <= SYNC, (f'처음 {L[0][1] * 1000:+.1f} ms → 끝 {L[-1][1] * 1000:+.1f} ms' if L else f'길이 차이 {abs(vd - pd) * 1000:.0f} ms') + (' (맞지 않는 곳 있음)' if lost else ''), '늘어나지 않음')
    I, tp = ebur(path); Q.add('음량', abs(I - LOUD['lufs']) <= LOUD['tolerance'] + 1e-6, f'{I:.1f} LUFS', f'{LOUD["lufs"]:g} ±{LOUD["tolerance"]:g}'); Q.add('최대 피크', tp <= LOUD['truePeak'] + 1e-6, f'{tp:.1f} dBTP', f'{LOUD["truePeak"]:g} 이하')
    c = float((np.abs(x) >= .999).mean() * 100); Q.add('클리핑', c == 0, f'{c:.4f}%', '0')
    z = quiet(x, SILENT[kind]); Q.add('긴 무음', not z, f'{mmss(z[0])} 부터 {z[1]:.1f}초' if z else '없음', f'{SILENT[kind]:g}초 미만')
    if z and R is not None: n = clip_at(T, z[0] + z[1] / 2); R.add((kind, 'clips', n, 'sound'), f'{nm} {mmss(z[0])}({n + 1}번째 클립)부터 {z[1]:.1f}초 동안 소리가 없습니다', '이 클립의 sound 를 "ambience" 로 바꾸거나 배경 음악(bgm)을 넣으세요', 'silence')
    b = dark(g); Q.add('검은 화면', not b, f'{b[1]}장({mmss(b[0] / FPS)} 부터)' if b else '0장', '0장')
    n = min(len(g) - k - 1, len(g)) if kind == 'shorts' else len(g); e = float(np.percentile(np.abs(g[:n].astype(np.float32) - base[:n])[:, m].max(1), 99)) if m.any() else 0
    Q.add('워터마크', e < 24, f'공장이 얹은 표시 0(글자 자리 밖의 차이 {e:.0f}/255)' if e < 24 else f'글자 자리 밖에 무언가 얹혔음({e:.0f}/255)', '자막·제목 말고는 얹지 않음' + ('' if kind == 'shorts' else '. 사진 컷의 옅은 대각선만 허용'))
    if kind == 'shorts':
        e, n90, da, jump = seam(g, x); lim = max(1.5, n90 * 2.5); Q.add('루프 이음매 그림', e <= lim, f'끝→처음 차이 {e:.2f}(평소 이웃한 장 {n90:.2f})', f'{lim:.2f} 이하', 'loop 의 blend 를 늘리거나 in · out 을 움직임이 적은 자리로 옮기세요'); Q.add('루프 이음매 소리', da <= 9 and jump < .25, f'크기 차이 {da:.1f} dB', '9 dB 이하', 'loop 의 blend 를 늘리세요')
        if e > lim and R is not None: R.add((kind, 'loop'), f'이음매에서 그림이 튑니다(차이 {e:.1f}, 평소 {n90:.1f})', 'blend 를 늘리거나 in · out 을 움직임이 적은 자리로 옮기세요', 'loop')
    check_srt(film, srt, want, Q); return Q


def clip_at(T, sec):
    f = sec * FPS + T['a']; return max(i for i, (a, n) in enumerate(T['rows']) if a <= f + .5)
