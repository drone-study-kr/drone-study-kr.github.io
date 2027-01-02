# -*- coding: utf-8 -*-
"""얼굴 모자이크: 찾고 → 정말 얼굴인지 다시 보고 → 움직임을 따라가며 → 얼굴 윤곽만 가린다.

찾기는 YuNet(OpenCV, MIT)으로 모든 장을 본다. 놓친 장은 제자리에 두지 않고 그 얼굴의 무늬를 따라가며 메우고,
더 따라갈 수 없으면 바로 그친다. audit() 은 가린 계획을 믿지 않고 원본과 결과 그림을 견줘 놓침과 엉뚱한 자리를 잰다.
작은 얼굴, 옆얼굴, 유리에 비친 얼굴은 놓칠 수 있다. 마지막 확인은 사람이 한다."""
import collections, hashlib, math, os

import numpy as np

from .media import Factory
from .rules import HERE

MODEL = HERE / 'models/face_detection_yunet_2023mar.onnx'
SHA = '8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4'
WIDE = 1280                       # 찾을 때 쓰는 긴 변(px)
GAP = 45                          # 얼굴을 놓쳐도 무늬를 따라가며 기다리는 장 수(1.5초). 그 안에 다시 찾으면 사이를 모두 가린다
TAIL = 12                         # 다시 찾지 못했을 때 앞뒤로 더 따라가며 가리는 장 수(0.4초)
FIT = (1.16, 1.14)                # 찾은 얼굴 상자에 견준 타원의 가로·세로. 이마에서 턱, 귀 앞까지
CELLS = 7                         # 얼굴 폭을 나누는 칸 수. 늘리면 알아볼 수 있게 되므로 늘리지 않는다


def roll(x):
    """두 눈을 이은 선의 기울기(도). 옆얼굴이라 두 눈이 붙어 보이면 재지 않는다"""
    dx, dy = float(x[6] - x[4]), float(x[7] - x[5]); return math.degrees(math.atan2(dy, dx)) if abs(dx) > .22 * float(x[2]) else 0.0


class Finder:
    def __init__(s, w, h, score=.55):
        import cv2
        try: cv2.utils.logging.setLogLevel(cv2.utils.logging.LOG_LEVEL_ERROR)
        except AttributeError: pass
        if not MODEL.is_file() or hashlib.sha256(MODEL.read_bytes()).hexdigest() != SHA: raise Factory('얼굴 찾기 모델이 없거나 바뀌었습니다: models/face_detection_yunet_2023mar.onnx — git checkout 으로 되돌리세요')
        s.cv2 = cv2; s.k = min(1, WIDE / max(w, h)); s.size = (round(w * s.k), round(h * s.k))
        # 윈도우의 OpenCV 는 한글이 든 경로를 열지 못한다. 모델 폴더로 잠깐 옮겨 가 영문 파일 이름만 넘긴다
        here = os.getcwd(); os.chdir(MODEL.parent)
        try: s.net = cv2.FaceDetectorYN.create(MODEL.name, '', s.size, score, .3, 200)
        finally: os.chdir(here)
    def __call__(s, bgr):
        im = s.cv2.resize(bgr, s.size, interpolation=s.cv2.INTER_AREA) if bgr.shape[1::-1] != s.size else bgr
        _, f = s.net.detect(im); return [] if f is None else [(float(x[0] / s.k), float(x[1] / s.k), float(x[2] / s.k), float(x[3] / s.k), float(x[14]), roll(x)) for x in f]


def iou(a, b):
    w = min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0]); h = min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1])
    return w * h / (a[2] * a[3] + b[2] * b[3] - w * h) if w > 0 and h > 0 else 0


def at_point(b, x, y): return b[0] - b[2] * .25 < x < b[0] + b[2] * 1.25 and b[1] - b[3] * .25 < y < b[1] + b[3] * 1.25
def mid(b): return b[0] + b[2] / 2, b[1] + b[3] / 2
def gapof(a, b): (x, y), (u, v) = mid(a), mid(b); return math.hypot(x - u, y - v)


# ───────────────────────── 1. 따라가기 ─────────────────────────
def flow(a, b, box):
    """장 a 의 얼굴 상자가 장 b 에서 어디로 갔나. (새 상자, 믿을 만한 정도 0~1). a, b: 흑백 그림"""
    import cv2
    X0, Y0 = max(0, int(box[0] - box[2])), max(0, int(box[1] - box[3])); a, b = (g[Y0:int(box[1] + box[3] * 2), X0:int(box[0] + box[2] * 2)] for g in (a, b))      # 얼굴 둘레만 본다
    H, W = a.shape; x, y, w, h = box[0] - X0, box[1] - Y0, *box[2:]
    if min(H, W) < 24: return box, 0.0
    m = np.zeros((H, W), np.uint8); cv2.ellipse(m, (int(x + w / 2), int(y + h / 2)), (max(2, int(w * .42)), max(2, int(h * .46))), 0, 0, 360, 255, -1)
    p = cv2.goodFeaturesToTrack(a, 60, .01, max(2, w / 14), mask=m, blockSize=5)
    if p is None or len(p) < 5: return box, 0.0
    L = dict(winSize=(21, 21), maxLevel=4, criteria=(3, 20, .03)); q, ok, _ = cv2.calcOpticalFlowPyrLK(a, b, p, None, **L); r, ok2, _ = cv2.calcOpticalFlowPyrLK(b, a, q, None, **L)
    good = (ok.ravel() == 1) & (ok2.ravel() == 1) & (np.abs(p - r).reshape(-1, 2).max(1) < max(1.0, w * .03)); P, Q = p.reshape(-1, 2)[good], q.reshape(-1, 2)[good]
    if len(P) < 5: return box, 0.0
    d = np.median(Q - P, 0); near = np.abs(Q - P - d).max(1) < w * .12; rate = len(P) * near.mean() / len(p); P, Q = P[near], Q[near]
    if len(P) < 4: return box, 0.0
    sp = float(np.median(np.hypot(*(P - P.mean(0)).T))); sq = float(np.median(np.hypot(*(Q - Q.mean(0)).T))); s = min(1.06, max(.94, sq / sp)) if sp > 2 else 1.0
    cx, cy = x + w / 2 + float(d[0]), y + h / 2 + float(d[1]); return (X0 + cx - w * s / 2, Y0 + cy - h * s / 2, w * s, h * s), float(rate)


class Track:
    def __init__(s, n, f): s.pts = {n: f[:4]}; s.score = {n: f[4]}; s.ang = {n: f[5]}; s.last = s.hit = n; s.pics, s.tv, s.why = [], {}, ''
    def box(s): return s.pts[s.last]
    def on_tv(s):
        """TV 화면 속에 있던 장들. 앞뒤로 잰 것이 모두 TV 안일 때만 그렇게 본다(TV 앞을 지나는 사람과 헷갈리지 않게)"""
        K = sorted(s.tv)
        if len(K) < 2 and len(s.pts) > 6 or not K or np.mean([s.tv[k] for k in K]) < .6: return set()
        return {n for n in s.path if s.tv[max([k for k in K if k <= n], default=K[0])] and s.tv[min([k for k in K if k >= n], default=K[-1])]}


class Follower:
    """장을 하나씩 받아 얼굴마다 자취를 만든다. 뒤로도 따라가려고 지난 몇 장을 기억한다"""
    def __init__(s, W, H): s.W, s.H, s.live, s.all, s.past = W, H, [], [], collections.deque(maxlen=TAIL + 1)
    def inside(s, b): x, y = mid(b); return -b[2] * .2 < x < s.W + b[2] * .2 and -b[3] * .2 < y < s.H + b[3] * .2
    def step(s, n, gray, found, color=None):
        guess = {}
        for t in s.live:
            b, q = flow(s.past[-1][1], gray, t.box()) if s.past else (t.box(), 0.0); guess[id(t)] = (b, q)
        pair = sorted(((gapof(guess[id(t)][0], f) / max(t.box()[2], f[2]), i, t) for t in s.live for i, f in enumerate(found) if .55 < f[2] / t.box()[2] < 1.8), key=lambda z: z[0]); used, done = set(), set()
        for d, i, t in pair:
            lost = n - t.hit
            if d > .6 + min(.9, .04 * lost) or i in used or id(t) in done: continue
            used.add(i); done.add(id(t)); f = found[i]
            if lost > 1:                            # 놓쳤다 다시 찾음: 따라가며 생긴 오차를 사이 장에 나눠 바로잡는다
                g = guess[id(t)][0]; e = [f[k] - g[k] for k in range(4)]
                for m in range(t.hit + 1, n): t.pts[m] = tuple(t.pts[m][k] + e[k] * (m - t.hit) / lost for k in range(4))
            t.pts[n], t.score[n], t.ang[n], t.last, t.hit = f[:4], f[4], f[5], n, n
        for t in list(s.live):
            if id(t) in done: continue
            b, q = guess[id(t)]
            if q > .35 and n - t.hit <= GAP and s.inside(b): t.pts[n] = b; t.last = n
            else: s.live.remove(t)
        for i, f in enumerate(found):
            if i in used or any(iou(f, t.box()) > .3 for t in s.live if t.last == n): continue
            t = Track(n, f); s.live.append(t); s.all.append(t); b, prev = f[:4], gray
            for m, g in reversed(s.past):           # 처음 찾기 바로 앞의 몇 장도 거꾸로 따라간다
                b, q = flow(prev, g, b)
                if q < .5 or not s.inside(b) or any(m in o.pts and iou(b, o.pts[m]) > .3 for o in s.all if o is not t): break
                t.pts[m] = b; prev = g
        if color is not None:
            for t in s.live:                        # 정말 얼굴인지 다시 볼 그림을 자취마다 몇 장만 남긴다
                if t.hit == n and (not t.pics or (n - t.pics[-1][0] >= 12 and len(t.pics) < 8)): t.pics.append((n, cut(color, t.box()), t.score[n]))
            if n % 6 == 0 and any(t.hit == n for t in s.live) or any(t.hit == n and not t.tv for t in s.live):
                Q = screens(color)
                for t in s.live:
                    if t.hit == n: t.tv[n] = inside(t.box(), Q)
        s.past.append((n, gray))
    def close(s):
        for t in s.all:
            for m in [m for m in t.pts if m > t.hit + TAIL]: del t.pts[m]
            smooth(t)
        return s.all


def smooth(t):
    """상자의 잔떨림을 앞뒤 대칭으로 고른다. 대칭이라 얼굴보다 늦어지지 않는다"""
    N = sorted(t.pts); a = np.array([(*mid(t.pts[n]), *t.pts[n][2:]) for n in N]); w = np.array([1, 2, 3, 2, 1], float); A = np.interp(N, sorted(t.ang), [t.ang[k] for k in sorted(t.ang)])
    def run(v, w): k = len(w) // 2; p = np.concatenate([2 * v[0] - v[k:0:-1], v, 2 * v[-1] - v[-2:-k - 2:-1]]) if len(v) > k else None; return v if p is None else np.convolve(p, w / w.sum(), 'valid')
    c = np.stack([run(a[:, 0], w), run(a[:, 1], w), run(a[:, 2], np.ones(9)), run(a[:, 3], np.ones(9))], 1); A = run(A, np.ones(9)) if len(A) > 4 else A; t.path = {n: (x - p / 2, y - q / 2, p, q, float(r)) for n, (x, y, p, q), r in zip(N, c, A)}


def cut(im, b, k=1.1):
    """얼굴 둘레를 넉넉히 오린 네모. 화면 밖은 회색"""
    import cv2
    cx, cy = mid(b); r = max(b[2], b[3]) * k; M = np.float32([[160 / r, 0, 160 - cx * 160 / r], [0, 160 / r, 160 - cy * 160 / r]]); return cv2.warpAffine(im, M, (320, 320), flags=cv2.INTER_AREA if r > 160 else cv2.INTER_CUBIC, borderValue=(128, 128, 128))


# ───────────────────────── 2. 정말 얼굴인가 ─────────────────────────
class Judge:
    """오려서 크게 키운 그림을 바로·뒤집어 다시 본다. 벽걸이 TV, 무늬, 물건을 얼굴로 잘못 찾은 것을 거른다"""
    def __init__(s): s.net = Finder(320, 320, .3)
    def look(s, pic):
        o = []
        for p in (pic, pic[:, ::-1].copy()):
            f = [x for x in s.net(p) if math.hypot(x[0] + x[2] / 2 - 160, x[1] + x[3] / 2 - 160) < 60 and 60 < x[2] < 260]; o.append(max([x[4] for x in f], default=0))
        return min(o)
    def __call__(s, t, total):
        n, top = len(t.score), max(t.score.values()); v = [s.look(p) for _, p, _ in t.pics]; yes = sum(x >= .6 for x in v); t.trust = round(float(np.median(v)) if v else 0, 2)
        edge = min(t.score) <= 2 or max(t.score) >= total - 3             # 클립 끝에 걸려 몇 장만 나온 얼굴
        ok = yes >= max(1, len(v) / 2) and top >= .6 and (n >= 4 or edge or (top >= .85 and yes == len(v)))
        t.why = '' if ok else '다시 보니 얼굴이 아님' if yes < max(1, len(v) / 2) else '잠깐 비슷해 보인 무늬'; return ok


def screens(im):
    """벽걸이 TV 로 보이는 네모: 네 변이 모두 검은 테두리이고 가로가 길며 끊김 없이 닫혀 있다.
    거울, 창문, 액자처럼 테두리가 밝은 것은 TV 로 보지 않는다(비친 사람을 가려야 하므로)"""
    import cv2
    H, W = im.shape[:2]; y = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY); e = cv2.dilate(cv2.Canny(cv2.GaussianBlur(y, (5, 5), 0), 40, 120), np.ones((3, 3), np.uint8)); o = []
    for c in cv2.findContours(e, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)[-2]:
        a = cv2.contourArea(c)
        if not W * H * .004 < a < W * H * .6: continue
        q = cv2.approxPolyDP(c, .03 * cv2.arcLength(c, True), True)
        if len(q) != 4 or not cv2.isContourConvex(q): continue
        q = q.reshape(4, 2).astype(np.float32); x0, y0 = q.min(0); x1, y1 = q.max(0); L = np.hypot(*(np.roll(q, -1, 0) - q).T); a1, a2 = (L[0] + L[2]) / 2, (L[1] + L[3]) / 2; wide = (a1, a2) if abs(q[1][0] - q[0][0]) > abs(q[1][1] - q[0][1]) else (a2, a1)
        if a < .75 * (x1 - x0) * (y1 - y0) or not 1.25 < wide[0] / max(wide[1], 1) < 2.6 or x0 < 2 or y0 < 2 or x1 > W - 3 or y1 > H - 3: continue
        mid_, t = q.mean(0), np.linspace(.08, .92, 40)[:, None]; dark = []
        for k in range(4):
            u, v = q[k], q[(k + 1) % 4]; n = np.array([v[1] - u[1], u[0] - v[0]]); n = n / max(1, np.hypot(*n)); n = n if np.dot(n, mid_ - u) < 0 else -n; best = 255
            for d in range(-10, 11, 2): z = (u + (v - u) * t + n * d).round().astype(int); best = min(best, float(np.percentile(y[z[:, 1].clip(0, H - 1), z[:, 0].clip(0, W - 1)], 80)))
            dark.append(best)
        if max(dark) < 62: o.append(q)
    return o


def inside(b, Q):
    """얼굴 상자가 그 네모 안에 통째로 들어 있나"""
    import cv2
    x, y, w, h = b[:4]; return any(all(cv2.pointPolygonTest(q.reshape(-1, 1, 2), (float(u), float(v)), False) >= 0 for u, v in ((x, y + h * .1), (x + w, y + h * .1), (x, y + h * .95), (x + w, y + h * .95))) for q in Q)


# ───────────────────────── 3. 가리기 ─────────────────────────
def oval(b): x, y, w, h, r = b; return (x + w / 2, y + h / 2), (w * FIT[0] / 2, h * FIT[1] / 2), r


def paint(shape, b, v=255, k=1.0, m=None):
    import cv2
    (x, y), (p, q), r = oval(b); m = np.zeros(shape, np.uint8) if m is None else m; cv2.ellipse(m, (round(x * 16), round(y * 16)), (max(16, round(p * k * 16)), max(16, round(q * k * 16))), r, 0, 360, v, -1, cv2.LINE_8, 4); return m


def mosaic(im, boxes):
    """얼굴 타원 안만 모자이크한다. 칸은 얼굴에 붙어 함께 움직이고, 가장자리는 번지지 않고 또렷하다"""
    import cv2
    H, W = im.shape[:2]
    for b in boxes:
        (cx, cy), (p, q), r = oval(b); R = max(p, q) + 2; x0, y0, x1, y1 = max(0, int(cx - R)), max(0, int(cy - R)), min(W, math.ceil(cx + R)), min(H, math.ceil(cy + R))
        if x1 - x0 < 4 or y1 - y0 < 4: continue
        z = im[y0:y1, x0:x1]; n = max(3, min(CELLS, int(2 * p / 6))); c = 2 * p / n; m = paint(z.shape[:2], (b[0] - x0, b[1] - y0, *b[2:])) > 0; yy, xx = np.nonzero(m)
        i = np.floor((xx + x0 - cx + p) / c).astype(int); j = np.floor((yy + y0 - cy + R) / c).astype(int); i -= i.min(); j -= j.min(); k = j * (i.max() + 1) + i; v = z[m].astype(np.float64); cnt = np.maximum(1, np.bincount(k)); z[m] = np.stack([np.bincount(k, v[:, ch]) / cnt for ch in range(3)], 1)[k].round().astype(np.uint8)
    return im


def scaled(b, k): return (b[0] * k, b[1] * k, b[2] * k, b[3] * k, b[4] if len(b) > 4 else 0.0)


# ───────────────────────── 4. 검수: 원본과 결과를 견준다 ─────────────────────────
COVER, SPILL, RUN = .85, .30, 3    # 얼굴 안쪽을 덮은 비율 / 얼굴 밖을 가린 비율 / 이만큼(장) 이어지면 불합격


def changed(a, b, least):
    """(실제로 모자이크된 자리, 조금이라도 달라진 자리, 원본에 무늬가 있어 모자이크하면 달라져야 하는 자리). 색은 압축만 해도 번지므로 밝기로 본다. 다시 저장하며 생긴 압축 차이는 화면 전체에 깔린 만큼을 재어 뺀다"""
    import cv2
    a, b = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.float32), cv2.cvtColor(b, cv2.COLOR_BGR2GRAY).astype(np.float32); s = np.abs(cv2.blur(a - b, (5, 5))); g = cv2.blur(np.abs(a - b), (7, 7)); ms, mg = float(np.median(s[::4, ::4])), float(np.median(g[::4, ::4]))
    m = ((s > max(4, 6 * ms)) | (g > max(5, 7 * mg))).astype(np.uint8); r = max(5, int(least * .22) | 1); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r, r))); m = cv2.erode(m, np.ones((5, 5), np.uint8)); o = np.zeros_like(m); k, L, S, _ = cv2.connectedComponentsWithStats(m)
    for q in range(1, k):                           # 모자이크라면 눈·입·머리카락 둘레에서 크게 달라진 곳이 반드시 있다
        x, y, w, h, n = S[q]; z = L[y:y + h, x:x + w] == q
        if n > max(30, least * least * .12) and s[y:y + h, x:x + w][z].max() > max(10, 30 * ms) and s[y:y + h, x:x + w][z].mean() > max(3, 6 * ms): c = cv2.findContours(z.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[-2]; cv2.fillConvexPoly(o, cv2.convexHull(np.concatenate(c)) + np.array([[x, y]], np.int32), 1)
    k = max(5, int(least * .2) | 1); return o, (g > max(1.2, 3 * mg)).astype(np.uint8), (cv2.blur(np.abs(a - cv2.blur(a, (k, k))), (7, 7)) > max(4, 4 * mg)).astype(np.uint8)


def audit(pairs, W, H, free=None, judge=None, tv_ok=True, cover=COVER):
    """pairs: (원본, 결과) 장들. 원본을 좌우로 뒤집어 얼굴을 따로 찾고 따라간 뒤, 결과가 그 얼굴을 덮었는지 잰다.
    free: 장 번호 → 일부러 가리지 않은 얼굴 상자. tv_ok: TV 화면 속 얼굴은 가리지 않아야 맞다. 
    cover: 이보다 덜 덮이면 놓침. 다른 프로그램이 다시 저장한 영상은 압축 차이 때문에 조금 낮춰 본다. 반환: 잰 값"""
    F, fo, M = Finder(W, H, .6), Follower(W, H), []
    import cv2
    for n, (a, b) in enumerate(pairs):
        f = [(W - x - w, y, w, h, s, -r) for x, y, w, h, s, r in F(a[:, ::-1].copy())]; fo.step(n, cv2.cvtColor(a, cv2.COLOR_BGR2GRAY), f, a); M.append([np.packbits(m[::2, ::2]) for m in changed(a, b, min([x[2] for x in f], default=40))])
    N = len(M); J = judge or Judge(); T = [t for t in fo.close() if J(t, N)]; seen = [[] for _ in range(N)]; near = [[] for _ in range(N)]
    for t in T:
        tv = t.on_tv() if tv_ok else set()
        for n, b in t.path.items():
            if n in tv: free = free or {}; free.setdefault(n, []).append(b); continue
            seen[n].append((scaled(b, .5), n in t.score))
        K = sorted(n for n in t.path if n not in tv)
        for n, b in [(K[0] - i, t.path[K[0]]) for i in range(1, TAIL + 4)] + [(K[-1] + i, t.path[K[-1]]) for i in range(1, TAIL + 4)] if K else []:      # 얼굴이 막 나타나고 사라질 때의 몇 장 차이는 잘못으로 보지 않는다
            if 0 <= n < N: near[n].append(scaled(b, .5))
    W, H = (W + 1) // 2, (H + 1) // 2; miss, spill, cov, sp, faces = [], [], [], [], 0      # 재는 그림은 반으로 줄여 담아 둔다
    for n in range(N):
        m, soft, rich = (np.unpackbits(z)[:W * H].reshape(H, W).astype(bool) for z in M[n]); allow = np.zeros((H, W), np.uint8); skip = [scaled(b, .5) for b in (free or {}).get(n, [])]
        for b, sure in seen[n]:
            if any(iou(b, s) > .25 or gapof(b, s) < .5 * b[2] for s in skip): continue
            paint((H, W), b, 1, 1.32, allow)
            if not sure: continue
            (x, y), _, _ = oval(b)
            if not (b[2] * .5 < x < W - b[2] * .5 and b[3] * .5 < y < H - b[3] * .5): continue      # 화면 밖으로 반쯤 나간 얼굴은 넘어간다
            core = paint((H, W), b, 1, .72) > 0; real = core & rich; faces += 1
            if real.sum() < .12 * core.sum(): continue             # 눈을 가렸거나 등을 돌려 밋밋한 자리는 가렸는지 그림으로 알 수 없다
            c = float(max(m[real].mean(), soft[real].mean())); cov.append(c)
            if c < cover: miss.append((n, c, b))
        if not m.any(): continue
        for b in near[n]: paint((H, W), b, 1, 1.6, allow)
        out = m & (allow == 0); r = float(out.sum() / m.sum()); sp.append(r); k, L = cv2.connectedComponents(m.astype(np.uint8)); far = np.bincount(L[out], minlength=k)[1:] / np.maximum(1, np.bincount(L.ravel(), minlength=k)[1:])
        if r > SPILL or (far > .6).any(): spill.append((n, r))      # 전체로도 보고, 따로 떨어진 모자이크 하나하나도 본다
    return dict(frames=N, faces=faces, masked=len(sp), cover=float(np.mean(cov)) if cov else 1.0, low=float(np.percentile(cov, 1)) if cov else 1.0, spill=float(np.mean(sp)) if sp else 0.0, miss=runs([n for n, _, _ in miss], 2), stray=runs([n for n, _ in spill], RUN))


def runs(L, least, slack=2):
    """이어진 장을 묶어 (시작, 끝). least 장보다 짧은 것은 버린다"""
    o = []
    for n in sorted(set(L)):
        if o and n - o[-1][1] <= slack: o[-1][1] = n; o[-1][2] += 1
        else: o.append([n, n, 1])
    return [(a, b) for a, b, k in o if k >= least]
