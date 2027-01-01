"""개선판 얼굴. 머리뼈 덩어리를 크게 잡고, 근육과 살은 부드러운 붓질(가우스)로 얹는다. 단위 cm, 눈동자 높이 y=0, 앞 +z, 인물의 왼쪽 +x."""
import numpy as np
from sdf import *

BASE = dict(
  # 머리뼈
  cran_w=7.35, cran_h=8.5, cran_z=9.3, fore_w=6.3, fore_z=0., fore_h=0., face_w=6.15, mid_z=0., jaw_w=4.75, jaw_d=0., gon_x=5.2, gon_y=-6.9, gon=.35, chin_y=-11.2, chin_w=1.6, chin_z=7.35, chin_r=1.35, cleft=0., brow_ext=0.,
  zyg=.34, zyg_x=4.85, zyg_y=-2.0, arch=.14, hollow=.10, temple=.22, buccal=.0, fat=0.,
  brow_r=.30, brow_y=1.55, brow_tilt=.25, brow_in=.0, glab=.10,
  # 눈
  eye_x=3.18, eye_z=6.30, eye_r=1.24, eye_w=1.44, eye_up=.52, eye_lo=.46, eye_tilt=.10, lid=.15, hood=.16, lid_in=.0, fold=.34, bag=.06, squint=0., socket=.55,
  # 코
  nose_y=-4.15, nose_z=0., nose_r=.82, nose_w=1., bridge=.62, hook=0., ala=.66, nas=0.,
  # 입
  mouth_y=-6.95, mouth_w=2.45, lip_up=.50, lip_lo=.62, lip_v=.26, mouth_curve=0., open=0., snarl=0., muz=0.,
  naso=.06, furrow=0., fore_wr=0., crow=0., ear=1., neck=5.5, asym=.0, smirk=0., skew=.05)
FACES = dict(
  # 관우: 길고 점잖은 얼굴, 가늘고 긴 봉황의 눈, 곧고 높은 콧대
  guanyu=dict(cran_h=8.7, cran_w=7.25, fore_h=.25, face_w=5.80, jaw_w=4.35, gon_x=4.75, gon=.22, chin_y=-12.0, chin_w=1.55, chin_z=7.5, zyg=.30, zyg_x=4.75, arch=.12, hollow=.16, brow_r=.30, brow_y=1.55, brow_tilt=.55, glab=.08,
    eye_w=1.58, eye_up=.40, eye_lo=.36, eye_tilt=.19, lid_in=.10, hood=.24, fold=.27, squint=.10, nose_z=.28, nose_y=-4.45, nose_r=.80, bridge=.66, nas=.16, ala=.64, mouth_y=-7.45, mouth_w=2.35, lip_up=.40, lip_lo=.56, mouth_curve=-.05, naso=.13, furrow=.05, neck=5.8),
  # 장비: 넓고 짧은 얼굴, 두꺼운 눈두덩과 턱, 뭉툭한 코
  zhangfei=dict(cran_w=7.75, cran_h=8.2, fore_w=6.7, fore_h=-.35, fore_z=.1, face_w=6.75, jaw_w=5.75, gon_x=6.1, gon_y=-7.2, gon=.72, chin_y=-11.3, chin_w=2.5, chin_z=7.35, chin_r=1.6, zyg=.50, zyg_x=5.15, arch=.24, hollow=.0, buccal=.16, temple=.14, brow_r=.58, brow_y=1.45, brow_tilt=.70, brow_in=.30, glab=.30,
    eye_x=3.28, eye_w=1.48, eye_up=.60, eye_lo=.47, eye_tilt=.13, lid_in=.34, hood=.34, fold=.26, bag=.12, nose_z=.0, nose_y=-4.0, nose_r=1.05, nose_w=1.30, bridge=.84, nas=-.06, ala=.92, mouth_y=-7.05, mouth_w=2.75, lip_up=.44, lip_lo=.60, open=.62, snarl=.34, muz=.10, naso=.30, furrow=.24, fore_wr=.09, neck=7.1),
  # 여포: 각진 턱과 높은 광대, 깊은 눈, 내리깐 눈꺼풀
  lvbu=dict(cran_w=7.3, cran_h=8.5, fore_w=6.35, face_w=6.05, jaw_w=4.85, gon_x=5.45, gon_y=-7.25, gon=.48, chin_y=-11.75, chin_w=2.05, chin_z=7.72, chin_r=1.42, cleft=.07, zyg=.46, zyg_x=4.95, zyg_y=-1.9, arch=.22, hollow=.30, temple=.28, brow_r=.50, brow_y=1.38, brow_tilt=.42, brow_in=.10, glab=.20,
    eye_x=3.15, eye_z=6.20, eye_w=1.50, eye_up=.40, eye_lo=.42, eye_tilt=.14, lid_in=.14, hood=.28, fold=.25, squint=.06, nose_z=.26, nose_y=-4.25, nose_r=.80, bridge=.70, nas=.10, hook=.10, ala=.66, mouth_y=-7.2, mouth_w=2.45, lip_up=.40, lip_lo=.58, mouth_curve=-.10, smirk=.10, naso=.08, furrow=.10, neck=6.5),
)
def params(name): return {**BASE, **FACES.get(name.replace('_ride', ''), {})}
def eye_c(P): return np.array([P['eye_x'], 0., P['eye_z'] + (1.24 - P['eye_r'])], F)
def sstep_(a, b, x): t = np.clip((x - a)/(b - a), 0, 1); return t*t*(3 - 2*t)
def br(q, c, r, a): return a*np.exp(-((q[0] - c[0])/r[0])**2 - ((q[1] - c[1])/r[1])**2 - ((q[2] - c[2])/r[2])**2)
def stroke(q, pts, w, a):
    d = None
    for i in range(len(pts) - 1): e, _ = seg(q, pts[i], pts[i+1]); d = e if d is None else np.minimum(d, e)
    return a*np.exp(-(d/w)**2)

def aperture(P, ax, y):
    """눈 트임: 안쪽은 둥글게 내려오고 바깥으로 길게 빠지는 꼴"""
    t = P['eye_tilt']; c, s = np.cos(t), np.sin(t); dx = ax - P['eye_x']; u = dx*c + y*s; v = -dx*s + y*c; w = P['eye_w']; k = np.clip(u/w, -1, 1); q = 1 - k*k
    yu = P['eye_up']*np.clip(q, 0, 1)**.62*(1 - .16*k)*(1 - P['lid_in']*np.clip(.15 - k, 0, 1)**1.2)*1.02; yl = -P['eye_lo']*np.clip(q, 0, 1)**.80*(1 + .22*k); yl = yl + .05*np.exp(-((k + .92)/.14)**2)*0
    return np.maximum(np.maximum(v - yu, yl - v), np.abs(u) - w), u, v, yu, yl
def mouth_lines(P, x, ax):
    """입술 가운데 선, 윗입술 아래선, 아랫입술 윗선, 바깥 가장자리"""
    mw = P['mouth_w']; u = np.clip(ax/mw, 0, 1.2); q = np.clip(1 - u*u, 0, 1); ym = P['mouth_y'] + P['mouth_curve']*u**2 + .05*np.cos(u*6.2)*q; op = P['open']
    if P['smirk']: ym = ym + P['smirk']*np.clip(x/mw, -1.1, 1.1)
    sn = P['snarl']*np.exp(-((ax - 1.5)/.7)**2); uy = ym + op*.50*q**.5 + sn*(q**.5); ly = ym - op*1.05*q**.55
    top = uy + P['lip_up']*(q**.75)*(1 + .24*np.exp(-((ax - .55)/.36)**2) - .20*np.exp(-(ax/.24)**2)) + .03; bot = ly - P['lip_lo']*(q**.70)*(1 - .06*np.exp(-(ax/.3)**2)) - .02
    return u, q, ym, uy, ly, top, bot
def mouth_in(P, q):
    """치열과 혀"""
    ax, y, z = q; op = P['open']; my = P['mouth_y']; d = np.full_like(ax, 9.); uy = my + op*.50 + .05; ly = my - op*1.05
    for i, w in enumerate((.43, .34, .39, .35, .36)):
        a = (.43, 1.18, 1.90, 2.58, 3.2)[i]/2.75; cx, cz = 2.75*np.sin(a), 5.45 + 2.65*np.cos(a); long = .07 if i == 2 else 0.
        d = np.minimum(d, box(q, (cx, uy - .02 - long, cz), (w*.96, .50 + long, .24), .17)); d = np.minimum(d, box(q, (cx*.90, ly + .02, cz - .30), (w*.86, .42, .22), .15))
    return np.minimum(d, ell(q, (0, ly - .15, 5.6), (1.7, .55, 2.0)))

def face_sdf(P, neck=True):
    E = eye_c(P); nz = P['nose_z']; nw = P['nose_w']; ny = P['nose_y']; op = P['open']; oj = op*.80; my = P['mouth_y']; mw = P['mouth_w']
    def f(p):
        x, y, z = p; y0 = y
        if P['skew']: x = x + P['skew']*np.sin(y*.35 + .6)*(z > 0)*np.clip(z/6, 0, 1); y = y - P['skew']*.9*np.clip(x/5, -1, 1)*np.exp(-((y - 1.9)/1.6)**2)*np.clip(z/6, 0, 1)
        ax = np.abs(x); q = (ax, y, z); zf = np.clip((z - 2.)/3., 0, 1)
        # 머리뼈
        d = ell(q, (0, 3.4 + P['fore_h']*.5, -1.5), (P['cran_w'], P['cran_h'], P['cran_z']))
        d = smin(d, ell(q, (0, 3.3 + P['fore_h'], 2.1 + P['fore_z']), (P['fore_w'], 7.0, 6.75)), 2.6)
        d = smin(d, ell(q, (0, -2.6, 2.35 + P['mid_z']), (P['face_w'], 6.8, 6.05)), 2.6)
        d = smin(d, ell(q, (0, -7.2 - oj*.5 + (P['chin_y'] + 11.2)*.4, 2.75), (P['jaw_w'], 4.5, 5.35)), 2.6)
        cy = P['chin_y'] - oj; d = smin(d, ell(q, (0, cy + 1.15, P['chin_z'] - .55), (P['chin_w'] + .75, P['chin_r'], 1.75)), 2.0)
        d = smin(d, path(q, [(P['gon_x'] - .9, P['gon_y'] + 1.2, .6), (P['gon_x'] - 1.25, P['gon_y'] - oj*.4, 1.3), (2.6, cy + 1.3, 5.6)], [.9, .95, .75], .8), 2.2)
        # 살과 근육
        d = d - br(q, (P['gon_x'] + .1, P['gon_y'] + 1.2, 1.9), (1.7, 2.6, 2.2), P['gon']) - br(q, (P['zyg_x'], P['zyg_y'], 5.5), (1.95, 1.35, 2.0), P['zyg']) - stroke(q, [(5.4, P['zyg_y'] + .35, 4.6), (6.9, -.9, .6)], 1.05, P['arch'])
        d = d + br(q, (6.7, 2.6, 3.9), (1.5, 2.5, 2.2), P['temple']) + br(q, (4.7, -5.3, 5.2), (1.5, 2.0, 2.3), P['hollow']) - br(q, (4.3, -5.0, 5.6), (1.9, 2.1, 2.0), P['buccal']) - br(q, (0, 5.2, 8.6), (3.2, 2.2, 2.0), .10)
        # 눈두덩과 미간
        by, bt = P['brow_y'], P['brow_tilt']; d = d - stroke(q, [(1.0 - P['brow_in']*.4, by - bt*.45, 8.35), (2.9, by + .12, 8.05), (5.2, by + bt*.35, 6.1)], .85, P['brow_r']) - br(q, (0, by - .2, 8.5), (1.0, .9, 1.4), P['glab'])
        # 눈구멍: 안쪽이 깊고 바깥으로 얕아진다
        d = smax(d, -ell(q, (E[0] - .15, .05, 9.0), (2.15, 1.30, 1.95)), 1.5) - P['socket']*0
        d = d + br(q, (1.75, .35, 7.6), (.65, .85, 1.2), .20) + stroke(q, [(1.9, -.9, 7.6), (2.7, -1.75, 7.5), (3.9, -2.05, 6.9)], .42, .07)
        # 코
        b = P['bridge']; dn = path(q, [(0, 1.5, 7.55 + P['nas']), (0, -.3, 8.05 + nz*.5 + P['nas']), (0, -2.1, 8.95 + nz + P['hook']), (0, ny + .1, 9.85 + nz)], [b*1.05, b*.86, b*.95, P['nose_r']*.78], .6)
        dn = smin(dn, ell(q, (0, ny, 9.85 + nz), (P['nose_r']*1.02, P['nose_r']*.84, P['nose_r']*.92)), .45); dn = dn - br(q, (.42, ny + .05, 10.5 + nz), (.34, .5, .6), .05)
        al = P['ala']; dn = smin(dn, ell(q, (1.14*nw, ny - .30, 8.95 + nz*.6), (al*.80, al*.86, al*1.20)), .42); dn = smin(dn, cone(q, (0, ny - .50, 9.9 + nz), (0, ny - .78, 8.85 + nz*.4), .30, .40), .4)
        dn = smin(dn, cone(q, (.1, -1.6, 7.9 + nz*.3), (.9*nw, ny + .2, 8.0 + nz*.3), .95, 1.15), 1.2)
        d = smin(d, dn, .95); d = smax(d, -ell(q, (.58*nw, ny - .86, 9.35 + nz*.8), (.30*nw, .34, .52)), .20)
        d = d + stroke(q, [(1.14*nw + al*.66, ny + .28, 8.75 + nz*.5), (1.2*nw + al*.82, ny - .35, 8.45 + nz*.4), (1.1*nw + al*.55, ny - .95, 8.5)], .24, .13)
        # 입 둘레
        d = smin(d, ell(q, (0, my + .1 - oj*.35, 6.2 + P['muz']), (2.95, 2.45 + oj*.5, 2.75)), 1.8)
        u, k, ym, uy, ly, top, bot = mouth_lines(P, x, ax); mz = np.clip((z - 6.)/1.2, 0, 1)*(ax < mw*1.25)
        tu = (y - uy)/np.maximum(top - uy, .05); tl = (ly - y)/np.maximum(ly - bot, .05)
        hu = np.where(tu > -.15, np.exp(-((tu - .42)/.55)**2), 0)*k**.55; hl = np.where(tl > -.15, np.exp(-((tl - .45)/.50)**2), 0)*k**.55
        d = d - mz*(P['lip_v']*hu*(1 + .30*np.exp(-(ax/.38)**2)) + P['lip_v']*1.18*hl*(1 + .12*np.exp(-((ax - .8)/.6)**2)))
        d = d - mz*.05*np.exp(-((y - top - .05)/.10)**2)*k**.5                       # 입술 경계
        d = d + stroke(q, [(0, ny - 1.05, 9.1), (0, my + op*.5 + P['lip_up'] + .25, 9.25)], .20, .09) - stroke(q, [(.36, ny - 1.05, 9.0), (.42, my + op*.5 + P['lip_up'] + .25, 9.2)], .15, .05)
        d = d + np.clip((z - 6.)/1.2, 0, 1)*.20*np.exp(-((y - bot + .55)/.50)**2)*np.clip(1.15 - u, 0, 1)**.7 + stroke(q, [(mw + .15, P['mouth_y'] + P['mouth_curve'], 7.9), (mw + .30, P['mouth_y'] + P['mouth_curve'] - .55, 7.7)], .40, .12)
        if op:
            d = smax(d, -np.maximum(np.maximum(np.maximum(y - uy, ly - y), ax - mw*.94), 4.3 - z), .16); d = np.minimum(d, mouth_in(P, q))
        else: d = d + mz*.20*np.exp(-((y - ym)/.10)**2)*np.clip((1.04 - u)*8, 0, 1)
        if P['cleft']: d = d + br(q, (0, cy + .9, 8.6), (.28, .75, 1.4), P['cleft'])
        # 눈꺼풀
        a, eu, ev, yu, yl = aperture(P, ax, y); ew = P['eye_w']; zz = np.clip((z - 5.2)/.6, 0, 1); in_ = np.clip(1.22 - np.abs(eu)/ew, 0, 1)**.5
        d = smin(d, sph(q, E, P['eye_r'] + P['lid']), .50)
        d = d - zz*P['hood']*np.exp(-((ev - yu - P['fold'] - .42)/.40)**2)*in_*(1 + .5*np.clip(eu/ew, -1, 1)) + zz*.085*np.exp(-((ev - yu - P['fold'])/.105)**2)*in_
        d = d - zz*.055*np.exp(-((ev - yu - .10)/.10)**2)*in_ - zz*.06*np.exp(-((ev - yl + .16)/.16)**2)*in_ + zz*P['bag']*np.exp(-((ev - yl + .78)/.20)**2)*in_ - zz*P['bag']*.9*np.exp(-((ev - yl + .48)/.24)**2)*in_
        d = smax(d, -np.maximum(a, 5.6 - z), .055)
        # 표정과 나이
        if P['naso']: d = d + stroke(q, [(1.5*nw + .35, ny + .35, 8.35), (2.35, ny - 1.1, 8.15), (mw + .40, my + .8, 7.75), (mw + .70, my - .5, 7.2)], .36, P['naso']) - stroke(q, [(2.6, ny + .5, 7.9), (3.3, my + 1.6, 7.6), (mw + 1.35, my + .1, 6.9)], .85, P['naso']*.9)
        if P['furrow']: d = d + stroke(q, [(.42, by - .75, 8.5), (.52, by + .9, 8.95)], .20, P['furrow']*.55) - br(q, (1.05, by - .25, 8.45), (.45, .7, .9), P['furrow']*.55) + stroke(q, [(0, .65, 8.35), (.5, .62, 8.25)], .16, P['furrow']*.35)
        if P['fore_wr']:
            for i, yy in enumerate((3.5, 4.5, 5.4)): d = d + P['fore_wr']*(1 - .2*i)*np.exp(-((y - yy - .22*np.cos(ax*.8 + i) - .05*np.sin(x*2.3 + i))/.20)**2)*np.clip((z - 6.0)/2, 0, 1)*(.7 + .3*np.sin(x*1.1 + i*2))
        # 귀
        ex, ey, ez = ax - 6.95*(P['face_w']*.5 + 3.2)/6.3, y + 1.2, z + .7; c, s = np.cos(.30), np.sin(.30); er = tuple(v/P['ear'] for v in (ex*c + ez*s - .50, ey + .18*ez, -ex*s + ez*c + 1.15))
        yy = er[1]; wz = 1.62 - .34*np.clip(-yy/3, 0, 1); ear = ell((er[0], yy, er[2]/wz*1.62), (0, 0, 0), (.34, 3.05, 1.66)); ear = smax(ear, -ell(er, (.50, .45, .05), (.40, 2.15, 1.12)), .34)
        ear = smin(ear, path(er, [(.10, -1.35, .55), (.16, -.9, -.45), (.17, .35, -.72), (.13, 1.25, -.25)], [.24, .24, .20, .13], .3), .40); ear = smax(ear, -ell(er, (.34, -.35, .55), (.42, .85, .55)), .3)
        ear = smin(ear, ell(er, (.05, -2.55, .42), (.28, .72, .62)), .5); ear = smin(ear, ell(er, (.10, -.35, 1.22), (.24, .48, .26)), .35); d = smin(d, ear, .55)
        if neck:
            N = P['neck']; nk = ell((ax, 0*y, z + 2.3 + (y + 10)*-.16), (0, 0, 0), (N, 9., N*.98)); nk = np.maximum(nk, y + 5.)
            d = smin(d, cone((ax, y, z), (0, -6.5, -2.2), (0, -19., -4.3), N*.98, N*1.06), 2.0)
            d = smin(d, cone(q, (N*.86, -20.5, -5.0), (N*.50, -9.5, -5.6), 2.6, 1.4), 2.6)                                   # 승모근
            d = d - stroke(q, [(5.3, -6.2, -1.6), (3.5, -12.5, 1.5), (1.25, -18.6, 2.1)], .95, .38) + br(q, (0, -18.8, 3.0), (1.0, 1.3, 1.6), .35)      # 목빗근, 복장뼈 위 오목
            d = d - br(q, (0, -14.1, 3.4), (.95, 1.7, 1.5), .22)                                                                # 후두: 살 아래로 완만하게
            d = d - stroke(q, [(2.2, -12.0, 4.2), (1.0, -13.0, 4.0)], .9, .12)
        return d
    return f
