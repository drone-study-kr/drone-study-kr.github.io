"""8인 얼굴. 공통 해부학 뼈대 위에 사람마다 다른 수치를 준다. 단위 cm, 눈높이 y=0, 앞 +z, 인물의 왼쪽 +x."""
import numpy as np
from sdf import *

BASE = dict(
  cran_w=7.4, cran_h=8.0, fore_z=0., face_w=6.35, face_len=0., cheek=1., cheek_x=5.0, hollow=0.,
  jaw_w=5.5, jaw_y=-7.4, chin_w=1.9, chin_y=-10.5, chin_z=7.2, chin_r=1.35,
  brow_r=.72, brow_z=0., brow_tilt=0., eye_x=3.2, eye_w=1.5, eye_up=.52, eye_lo=.40, eye_tilt=.10, eye_r=1.25, eye_in=0., lid=.17, bag=0.,
  nose_z=0., nose_w=1., nose_r=.95, nose_y=-4.0, hook=0., bridge=.72, ala=.72,
  mouth_w=2.55, lip_up=.34, lip_lo=.44, mouth_y=-7.25, mouth_curve=0., open=0.,
  naso=.10, furrow=0., fore_wr=0., crow=0., ear=1., neck=5.4, asym=0., smirk=0.)

FACES = dict(
  # 관우: 긴 얼굴, 가늘고 치켜 올라간 봉황의 눈, 높은 콧대
  guanyu=dict(face_len=.7, face_w=6.2, jaw_w=5.3, chin_y=-11.3, chin_z=7.3, cheek=1.15, eye_w=1.78, eye_up=.34, eye_lo=.25, eye_tilt=.25, brow_r=.80, brow_tilt=.35, brow_z=.15,
    nose_z=.35, nose_r=.95, nose_y=-4.25, bridge=.80, mouth_w=2.45, mouth_y=-7.75, mouth_curve=-.12, naso=.16, furrow=.10, cran_h=8.2, neck=5.9),
  # 장비: 넓적한 얼굴, 부릅뜬 둥근 눈, 벌린 입, 뭉툭한 코
  zhangfei=dict(face_w=7.2, jaw_w=6.9, jaw_y=-7.8, chin_w=2.9, chin_y=-11.5, chin_r=1.6, cheek=1.5, cheek_x=5.3, eye_x=3.35, eye_w=1.55, eye_up=.98, eye_lo=.80, eye_tilt=.06, eye_r=1.38, brow_r=1.05, brow_z=.45, brow_tilt=.55,
    nose_w=1.35, nose_r=1.22, nose_z=.1, bridge=.95, ala=.98, mouth_w=2.9, lip_up=.36, lip_lo=.46, mouth_y=-7.3, open=1.25, naso=.30, furrow=.30, fore_wr=.10, cran_w=7.9, neck=7.0),
  # 조운: 갸름하고 단정한 청년
  zhaoyun=dict(face_w=6.1, jaw_w=5.05, chin_w=1.7, chin_y=-10.7, chin_z=7.3, cheek=.85, eye_w=1.60, eye_up=.56, eye_lo=.36, eye_tilt=.13, brow_r=.62, brow_tilt=.12, nose_z=.15, nose_r=.84, nose_w=.9, bridge=.62, ala=.62, lip_up=.33, lip_lo=.44, mouth_w=2.35, naso=.03, neck=5.2),
  # 여포: 각진 턱, 깊은 눈두덩, 내려다보는 눈빛
  lvbu=dict(face_w=6.6, jaw_w=6.2, jaw_y=-7.9, chin_w=2.5, chin_y=-11.2, chin_z=7.5, chin_r=1.55, cheek=1.35, hollow=.35, eye_w=1.62, eye_up=.40, eye_lo=.36, eye_tilt=.20, brow_r=.98, brow_z=.45, brow_tilt=.55,
    nose_z=.3, nose_r=.92, bridge=.84, ala=.74, mouth_w=2.6, lip_up=.28, lip_lo=.40, mouth_y=-7.5, mouth_curve=-.22, naso=.13, furrow=.22, neck=6.9),
  # 제갈량: 마른 얼굴, 넓은 이마, 온화한 눈
  zhugeliang=dict(face_w=5.95, face_len=.3, jaw_w=4.75, chin_w=1.55, chin_y=-10.9, cheek=.8, cheek_x=4.7, hollow=.18, cran_h=8.6, fore_z=.2, eye_w=1.58, eye_up=.47, eye_lo=.33, eye_tilt=.07, brow_r=.58, nose_z=.15, nose_r=.84, nose_w=.9, bridge=.62, ala=.60, mouth_w=2.3, lip_up=.27, lip_lo=.36, mouth_curve=.14, naso=.09, neck=4.9),
  # 조조: 짧고 단단한 얼굴, 가늘게 뜬 눈, 한쪽만 올라간 입꼬리
  caocao=dict(face_w=6.55, jaw_w=5.9, chin_w=2.2, chin_y=-10.3, cheek=1.25, eye_x=3.1, eye_w=1.55, eye_up=.37, eye_lo=.30, eye_tilt=.05, lid=.20, bag=.16, brow_r=.84, brow_z=.25, brow_tilt=.30, nose_z=.25, nose_r=1.02, nose_w=1.1, hook=.25, bridge=.80, ala=.80, mouth_w=2.5, lip_up=.26, lip_lo=.36, mouth_curve=.06, naso=.26, furrow=.18, fore_wr=.14, crow=.10, asym=.22, smirk=.26, neck=5.9),
  # 손권: 네모진 턱과 큰 입, 또렷하고 굳센 눈
  sunquan=dict(face_w=6.75, jaw_w=6.35, jaw_y=-7.9, chin_w=2.7, chin_y=-10.9, chin_r=1.55, cheek=1.1, eye_x=3.25, eye_w=1.68, eye_up=.62, eye_lo=.46, eye_tilt=.10, eye_r=1.3, brow_r=.86, brow_z=.25, brow_tilt=.25, nose_z=.1, nose_r=1.0, nose_w=1.1, bridge=.82, ala=.80, mouth_w=2.95, lip_up=.34, lip_lo=.48, mouth_curve=-.08, naso=.12, furrow=.10, neck=6.2),
  # 주유: 갸름한 귀공자, 긴 눈매, 가는 코와 도톰한 입술
  zhouyu=dict(face_w=5.85, jaw_w=4.55, chin_w=1.35, chin_y=-10.4, chin_z=7.25, chin_r=1.15, cheek=.6, cheek_x=4.6, eye_x=3.15, eye_w=1.70, eye_up=.55, eye_lo=.33, eye_tilt=.19, brow_r=.50, brow_z=-.1, nose_z=.2, nose_r=.74, nose_w=.8, nose_y=-3.85, bridge=.52, ala=.52, mouth_w=2.1, lip_up=.36, lip_lo=.48, mouth_y=-7.0, mouth_curve=.16, naso=0., neck=4.7),
)
# 유비: 둥글고 온화한 얼굴, 큰 귀, 처진 눈매
FACES['liubei'] = dict(face_w=6.35, jaw_w=5.3, chin_w=1.9, chin_y=-10.6, cheek=.8, cheek_x=4.9, eye_w=1.58, eye_up=.50, eye_lo=.34, eye_tilt=.02, brow_r=.64, nose_z=.05, nose_r=.94, bridge=.68, ala=.72, mouth_w=2.45, lip_up=.32, lip_lo=.44, mouth_curve=.10, naso=.10, neck=5.4, ear=1.22)
def params(name): return {**BASE, **FACES[name.replace('_ride', '')]}

def eye_c(P): return np.array([P['eye_x'], 0., 6.25 + (1.25 - P['eye_r'])], F)

def aperture(P, ax, y):
    """눈 트임(아몬드 꼴)의 2차원 부호거리 근삿값"""
    t = P['eye_tilt']; c, s = np.cos(t), np.sin(t)
    dx = ax - P['eye_x']; u = dx * c + y * s; v = -dx * s + y * c
    w = P['eye_w']; q = np.clip(1 - (u / w) ** 2, 0, 1)
    yu = P['eye_up'] * np.sqrt(q) * (1 - .18 * u / w) * (.55 + .45 * q) * 1.15
    yl = -P['eye_lo'] * np.sqrt(q) * (1 + .22 * u / w) * (.5 + .5 * q) * 1.1
    d = np.maximum(np.maximum(v - yu, yl - v), np.abs(u) - w)
    return d, u, v, yu, yl

def mouth_in(P, q, uy, ly):
    """윗니, 아랫니, 혀. 이는 둥근 호를 따라 하나씩 세운다"""
    ax, y, z = q; d = np.full_like(ax, 9.)
    for i, w in enumerate((.43, .36, .40, .36)):
        a = (.43, 1.20, 1.93, 2.62)[i] / 2.9
        cx, cz = 2.9*np.sin(a), 5.55 + 2.55*np.cos(a)
        long = .12 if i == 2 else 0.
        d = np.minimum(d, ell(q, (cx, uy - .10 - long, cz), (w, .52 + long, .28)))
        d = np.minimum(d, ell(q, (cx*.93, ly + .12 + long*.6, cz - .22), (w*.9, .44 + long*.6, .26)))
    return np.minimum(d, ell(q, (0, ly + .1, 5.9), (1.6, .55, 1.9)))

def face_sdf(P, neck=True):
    L = P['face_len']; my = P['mouth_y']; mw = P['mouth_w']; op = P['open']
    E = eye_c(P); nz = P['nose_z']; nw = P['nose_w']; ny = P['nose_y']
    def f(p):
        x, y, z = p
        if P['asym']:   # 한쪽 눈썹과 입꼬리
            y = y - P['asym'] * np.clip(x / 5, -1, 1) * np.exp(-((y - 1.9) / 1.3) ** 2) * (z > 2)
        if P['smirk']:
            y = y - P['smirk'] * np.clip(x / 2.6, -1, 1) * np.exp(-((y - my) / 1.3) ** 2) * (z > 2)
        ax = np.abs(x); q = (ax, y, z)
        d = ell(q, (0, 3.5, -1.3), (P['cran_w'], P['cran_h'], 9.3))
        d = smin(d, ell(q, (0, 3.6, 2.2 + P['fore_z']), (6.3, 6.2, 6.75)), 2.)
        d = smin(d, ell(q, (0, -2.9 - L*.4, 2.5), (P['face_w'], 6.6, 6.05)), 2.2)
        oj = op * .8
        d = smin(d, ell(q, (0, -7.1 - L*.6 - oj*.6, 2.8), (P['jaw_w'] - .4, 4.4, 5.5)), 2.2)
        # 아래턱 모서리와 턱선
        jy = P['jaw_y'] - oj*.5; cy = P['chin_y'] - oj
        d = smin(d, path(q, [(P['face_w'] - .5, -2.6, -.3), (P['jaw_w'] - 1.0, jy, .9), (P['chin_w'], cy + .1, P['chin_z'] - .8)], [1.0, 1.15, 1.0], .6), 1.7)
        d = smin(d, ell(q, (0, cy, P['chin_z'] - .1), (P['chin_w'], P['chin_r'], 1.55)), 1.5)
        # 볼(교근)로 얼굴 옆을 채운다
        d = smin(d, ell(q, (P['jaw_w']*.45 + P['face_w']*.5 - 2.25, -4.8 - oj*.3, 2.9), (2.55, 3.4, 3.7)), 1.7)
        # 광대와 관자놀이
        ck = P['cheek']
        d = smin(d, ell(q, (P['cheek_x'], -2.3, 5.1), (1.75, 1.05 * ck + .15, 1.45 + .12*ck)), 2.1)
        d = smin(d, cone(q, (P['cheek_x'] + .5, -1.9, 4.4), (P['face_w'] + .25, -1.1, 0.), .5*ck, .45), 2.0)
        d = d + .22 * np.exp(-(((ax-6.6)/1.6)**2 + ((y-2.4)/2.2)**2 + ((z-3.6)/2.6)**2))
        if P['hollow']: d = d + P['hollow'] * np.exp(-(((ax-4.9)/1.3)**2 + ((y+5.4)/1.9)**2 + ((z-5)/2.6)**2))
        # 눈두덩(눈썹뼈)
        bz = P['brow_z']; bt = P['brow_tilt']
        d = smin(d, path(q, [(.55, 1.45 - bt*.9, 8.05 + bz), (2.6, 1.75 - bt*.15, 7.95 + bz), (4.9, 1.75 + bt*.55, 6.2 + bz*.5)], [P['brow_r']*.85, P['brow_r'], P['brow_r']*.72], .5), 1.25)
        # 눈구멍
        d = smax(d, -ell(q, (E[0] - .05, -.12, 8.75), (2.2, 1.28, 1.75)), 1.1)
        # 코
        by = P['bridge']
        dn = path(q, [(0, 1.5, 7.55 + bz*.4), (0, -.4, 8.35 + nz*.5), (0, -2.2, 9.2 + nz + P['hook']), (0, ny, 9.95 + nz)], [by*.95, by*.86, by, P['nose_r']*.92], .5)
        dn = smin(dn, ell(q, (0, ny - .1, 10.05 + nz), (P['nose_r']*1.02, P['nose_r']*.86, P['nose_r']*.95)), .5)
        al = P['ala']
        dn = smin(dn, ell(q, (1.18*nw, ny - .42, 9.0 + nz*.7), (al*.92, al*.84, al*1.25)), .62)
        dn = smin(dn, cone(q, (0, ny - .62, 9.9 + nz), (0, ny - 1.0, 8.9 + nz*.4), .34, .42), .35)
        d = smin(d, dn, .95)
        d = smax(d, -ell(q, (.60*nw, ny - 1.02, 9.55 + nz*.8), (.34*nw, .36, .50)), .22)
        d = d + crease(q, [(1.28*nw + al*.82, ny + .05, 9.0 + nz*.5), (1.2*nw + al*.9, ny - .9, 8.6)], .34, .10)
        # 입
        mc = P['mouth_curve']; hw = 1 if op == 0 else .86
        cz = 8.15; cyo = my + mc
        d = smin(d, ell(q, (0, my - oj*.3, 6.35), (3.1, 2.3 + oj*.5, 2.75)), 1.5)
        d = d + crease(q, [(0, ny - 1.25, 9.2), (0, my + .75, 9.35)], .22, .12)
        uy = my + .08 + op*.42; ly = my - .10 - op*.95
        up = smin(path(q, [(.42, uy + P['lip_up']*1.02, 9.20), (1.45, uy + P['lip_up']*.58, 8.92), (mw*hw, cyo, cz - .12)], [P['lip_up'], P['lip_up']*.86, .13], .25), ell(q, (0, uy + P['lip_up']*.60, 9.28), (.46, P['lip_up']*.92, .38)), .25)
        lo = path(q, [(0, ly - P['lip_lo']*.72, 9.06), (1.2, ly - P['lip_lo']*.60, 8.82), (mw*hw*.98, cyo - .05, cz - .18)], [P['lip_lo'], P['lip_lo']*.9, .13], .25)
        d = smin(d, up, .16); d = smin(d, lo, .2)
        if op:
            cav = ell(q, (0, (uy + ly)/2, 7.6), (mw*.82, (uy - ly)/2 + .06, 3.4)); d = smax(d, -cav, .25)
            d = np.minimum(d, mouth_in(P, q, uy, ly))
        else:
            d = smax(d, -path(q, [(0, my - .02, 9.5), (.5, my + .05, 9.4), (1.2, my + .02, 9.1), (mw*.97, cyo, cz + .12)], [.07, .07, .06, .035], .1), .2)
        d = d + crease(q, [(mw*hw + .2, cyo + .05, cz - .2), (mw*hw + .25, cyo - .4, cz - .3)], .42, .07)
        d = d + crease(q, [(0, ly - P['lip_lo']*2.1, 8.6), (1.5, ly - P['lip_lo']*1.9, 8.2)], .5, .16)
        # 눈꺼풀: 눈알을 감싼 껍질을 두르고 트임을 판다
        lid = sph(q, E, P['eye_r'] + P['lid'])
        d = smin(d, lid, .55)
        a, u, v, yu, yl = aperture(P, ax, y)
        d = d + np.where(z > 5.5, .085 * np.exp(-((v - yu - .36) / .13)**2) * np.clip(1.2 - np.abs(u)/P['eye_w'], 0, 1), 0)      # 쌍꺼풀 선
        d = d - np.where(z > 5.5, .05 * np.exp(-((v - yu - .11) / .12)**2) * np.clip(1.15 - np.abs(u)/P['eye_w'], 0, 1), 0)
        if P['bag']: d = d + np.where(z > 5.5, P['bag'] * np.exp(-((v - yl + .62 + .1*u*u*.3) / .2)**2) * np.clip(1.25 - np.abs(u)/P['eye_w'], 0, 1), 0)
        d = smax(d, -np.maximum(a, 5.75 - z), .07)
        # 나이와 표정 주름
        if P['naso']: d = d + crease(q, [(1.75*nw, ny + .2, 8.7), (2.35, my + 1.7, 8.35), (mw + .45, my + .5, 7.75), (mw + .75, my - .9, 7.1)], .42, P['naso']*.9) - crease(q, [(2.6, ny + .2, 8.3), (3.5, my + 1.3, 7.6), (mw + 1.5, my, 6.9)], .8, P['naso']*.7)
        if P['furrow']:
            d = d + crease(q, [(.5, 1.0, 8.7 + bz), (.62, 2.9, 8.9)], .27, P['furrow']*.62) + crease(q, [(0, .75, 8.6 + bz), (.35, .82, 8.5 + bz)], .24, P['furrow']*.5)
        if P['fore_wr']:
            for k, yy in enumerate((3.9, 4.9, 5.7)): d = d + P['fore_wr'] * (.75 - .2*k) * np.exp(-((y - yy - .16*np.cos(ax*.9 + k) - .06*np.sin(x*2.1 + k)) / .22)**2) * np.clip((z - 6.0)/2, 0, 1)
        if P['crow']:
            for yy in (-.5, .1, .7): d = d + crease(q, [(E[0] + 1.9, yy*.55, 6.3), (E[0] + 2.9, yy*1.5, 5.3)], .13, P['crow'])
        # 귀
        ex, ey, ez = ax - 7.05 * (P['face_w']*.5 + 3.2)/6.4, y + 1.3, z + .9
        c, s = np.cos(.38), np.sin(.38); ea = ex*c + ez*s*1.0; eb = -ex*s + ez*c     # 뒤로 벌어진 각도
        er = (ea - .55, ey, eb + 1.2)
        er = tuple(c/P['ear'] for c in er)
        ear = ell(er, (0, 0, 0), (.42, 3.0 + L*.15, 1.75)); ear = smax(ear, -ell(er, (.5, .25, .15), (.42, 2.2, 1.15)), .3)
        ear = smin(ear, path(er, [(.18, -.9, .9), (.25, .4, -.6), (.22, 1.3, -.2)], [.28, .22, .2], .2), .25)
        ear = smin(ear, ell(er, (.05, -2.75, .45), (.35, .75, .62)), .3); ear = smin(ear, ell(er, (.1, -.25, 1.35), (.3, .5, .3)), .25)
        d = smin(d, ear, .45)
        if neck:
            N = P['neck']
            d = smin(d, cone((ax, y, z), (0, -7.5, -2.0), (0, -24., -4.0), N, N + .7), 1.6)
            d = smin(d, cone(q, (5.2, -5.5, -1.8), (1.4, -18., 2.6), .95, .85), 1.)
            d = smin(d, ell(q, (0, -14.0, 3.3), (.9, 1.1, 1.0)), .8)
        return d
    return f
