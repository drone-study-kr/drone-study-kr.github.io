# -*- coding: utf-8 -*-
"""얼굴 모자이크. YuNet(OpenCV, MIT)으로 찾고, 놓친 장은 앞뒤를 이어 메운다.
작은 얼굴, 옆얼굴, 유리에 비친 얼굴은 놓칠 수 있다. 마지막 확인은 사람이 한다."""
import hashlib, math, os

import numpy as np

from .media import Factory
from .rules import HERE

MODEL = HERE / 'models/face_detection_yunet_2023mar.onnx'
SHA = '8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4'
WIDE = 1280                       # 찾을 때 쓰는 긴 변(px)
STEP, HOLD, GAP = 2, 10, 30       # 몇 장마다 찾나 / 앞뒤로 더 가리는 장 수 / 이 장 수까지는 놓쳐도 잇는다
MARGIN = 1.45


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
        _, f = s.net.detect(im); return [] if f is None else [(float(x[0] / s.k), float(x[1] / s.k), float(x[2] / s.k), float(x[3] / s.k), float(x[14])) for x in f]


def iou(a, b):
    w = min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0]); h = min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1])
    return w * h / (a[2] * a[3] + b[2] * b[3] - w * h) if w > 0 and h > 0 else 0


def close(a, b, n): d = math.hypot(a[0] + a[2] / 2 - b[0] - b[2] / 2, a[1] + a[3] / 2 - b[1] - b[3] / 2); return iou(a, b) > .15 or (d < max(a[2], b[2]) * (.6 + .05 * n) and .5 < a[2] / b[2] < 2)


def tracks(found, total):
    """found: {장 번호: [상자]} → 장마다 가릴 상자 목록. 사이는 이어서 메우고 앞뒤를 조금 더 가린다"""
    T = []
    for n in sorted(found):
        for b in found[n]:
            c = [t for t in T if 0 < n - t[-1][0] <= GAP and close(t[-1][1], b, n - t[-1][0])]
            if c: min(c, key=lambda t: math.hypot(t[-1][1][0] - b[0], t[-1][1][1] - b[1])).append((n, b))
            else: T.append([(n, b)])
    out = [[] for _ in range(total)]
    for t in T:
        for n in range(max(0, t[0][0] - HOLD), t[0][0]): out[n].append(t[0][1][:4])
        for (n, a), (m, b) in zip(t, t[1:]):
            for i in range(n, m): k = (i - n) / (m - n); out[i].append(tuple(a[j] + (b[j] - a[j]) * k for j in range(4)))
        for n in range(t[-1][0], min(total, t[-1][0] + HOLD + STEP)): out[n].append(t[-1][1][:4])
    return out


def grow(b, W, H):
    w, h = b[2] * MARGIN, b[3] * MARGIN; x, y = b[0] + b[2] / 2 - w / 2, b[1] + b[3] / 2 - h / 2
    return max(0, int(x)), max(0, int(y)), min(W, math.ceil(x + w)), min(H, math.ceil(y + h))


def mosaic(im, boxes):
    """얼굴 폭을 일곱 칸 안팎으로 뭉갠다. 타원 안쪽만 바꿔 네모 자국을 줄인다"""
    import cv2
    H, W = im.shape[:2]
    for b in boxes:
        x0, y0, x1, y1 = grow(b, W, H)
        if x1 - x0 < 4 or y1 - y0 < 4: continue
        r = im[y0:y1, x0:x1]; n = 7; h, w = r.shape[:2]; s = cv2.resize(cv2.resize(r, (n, max(3, round(n * h / w))), interpolation=cv2.INTER_AREA), (w, h), interpolation=cv2.INTER_NEAREST)
        m = np.zeros((h, w), np.uint8); cv2.ellipse(m, (w // 2, h // 2), (w // 2 + 1, h // 2 + 1), 0, 0, 360, 255, -1); r[m > 0] = s[m > 0]
    return im


def covered(f, boxes, W, H):
    """다시 찾은 얼굴의 가운데가 이미 가린 자리 안인가"""
    cx, cy = f[0] + f[2] / 2, f[1] + f[3] / 2; return any(x0 <= cx <= x1 and y0 <= cy <= y1 for x0, y0, x1, y1 in (grow(b, W, H) for b in boxes))
