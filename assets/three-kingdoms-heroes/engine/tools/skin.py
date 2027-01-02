"""얼굴 메시, 눈, 살결 그림. 색 1장과 (거칠기, 높이, 두께) 1장."""
import numpy as np
import face as FC, sdf as SD, kit
from kit import crv, srgb, sstep, unit
from headgear import value3, fbm, head_uv, UF, UU

def surf(f, size, rows, iters=34):
    S = size; uu, vv = np.meshgrid((np.arange(S)+.5)/S, (np.arange(*rows)+.5)/S); g = (uu.ravel() - .5)*2; t = np.abs(g); a = np.sign(g)*np.where(t < UU, t/UU*UF, UF + (t - UU)/(1 - UU)*(1 - UF))*np.pi; y = 13. - 36.*vv.ravel(); d = np.stack([np.sin(a), 0*a, np.cos(a)], 1).astype('f4'); o = np.stack([0*a, y, 0*a], 1).astype('f4'); T = np.full(len(a), 14., 'f4')
    for _ in range(iters): p = o + d*T[:, None]; T -= np.clip(f((p[:, 0], p[:, 1], p[:, 2])), -.8, 4)*.8; T = np.maximum(T, .2)
    return (o + d*T[:, None]).astype('f4')
def lap(f, p, e):      # 오목하면 음수, 볼록하면 양수
    s = np.zeros(len(p), 'f4')
    for i in range(3):
        for k in (-e, e): q = p.copy(); q[:, i] += k; s += f((q[:, 0], q[:, 1], q[:, 2]))
    return s/e

def bake(name, paint, size=1024, band=192):
    """메모리를 아끼려고 가로띠로 나눠 굽는다"""
    o = [_bake(name, paint, size, (a, min(a + band, size))) for a in range(0, size, band)]; return np.vstack([x[0] for x in o]), np.vstack([x[1] for x in o])
def _bake(name, paint, size, rows):
    P = FC.params(name); f = FC.face_sdf(P); p4 = surf(f, size, rows); cA, cB = lap(f, p4, .12), lap(f, p4, .45); p = p4.astype(float); x, y, z = p.T; ax = np.abs(x); fr = np.clip((z - 2.5)/1.5, 0, 1)
    sk = srgb(paint['skin']); C = np.tile(sk, (len(p), 1)); H = np.full(len(p), .5); Rg = np.full(len(p), .63); G = lambda cx, cy, sx, sy: np.exp(-((ax - cx)/sx)**2 - ((y - cy)/sy)**2)*fr
    def mul(w, c): nonlocal C; C = C*(1 - np.clip(w, 0, 1)[:, None]*(1 - np.asarray(c)))
    rd = paint.get('ruddy', .35); n0 = fbm(p, 5.0, 3, 3); n1 = fbm(p, 1.6, 4, 13); n2 = fbm(p, .40, 3, 9); n3 = value3(p, .13, 21)
    # 크고 작은 얼룩, 붉은 기와 누런 기
    mul(.55*np.clip(n0*1.6 - .45, 0, 1), [.88, .76, .70]); mul(.42*np.clip(n1*1.7 - .5, 0, 1), [.92, .76, .70]); mul(.30*n2, [.84, .78, .74]); C *= 1 + .10*(n3 - .5)[:, None]
    mul(rd*G(4.0, -2.7, 2.0, 1.6), [.93, .60, .52]); mul(rd*.9*G(0, P['nose_y'] - .1, 1.6, 1.0), [.93, .62, .54]); mul(rd*.8*(ax > 6.5)*np.exp(-((y + 1.5)/3.5)**2), [.95, .58, .50]); mul(rd*.5*G(0, P['chin_y'] + 1.2, 1.7, 1.2), [.95, .74, .68]); mul(.40*G(P['eye_x'], .1, 1.9, 1.0), paint.get('lidc', [.80, .62, .58])); mul(.35*G(2.6, -1.1, 1.5, .55), [.80, .66, .68]); mul(.20*G(0, 5.5, 7, 2.6), [1.06, 1.0, .92])
    spot = np.clip((value3(p, .55, 51) - .80)*9, 0, 1)*fr*np.clip(1 - np.abs(y + 1)/9, 0, 1); mul(spot*.30*paint.get('spots', 1.), [.62, .48, .42])
    # 골: 접힌 곳은 어둡고 붉다
    cv = np.clip(-cB*.55 - .03, 0, 1); mul(cv*.75, [.62, .44, .40]); mul(np.clip(-cA*.9 - .04, 0, 1)*.6, [.60, .42, .38]); C *= 1 + np.clip(cB*.22 - .05, 0, .10)[:, None]
    H += np.clip(cA*.35, -.22, .16)
    pore = value3(p, .085, 31)*.6 + value3(p, .15, 32)*.4; big = G(1.6, -3.0, 1.6, 1.6) + G(0, -3.6, 1.2, 1.4) + .6*G(0, 5, 4, 2); H += -(.10 + .10*big)*np.clip(pore*2.2 - 1.15, 0, 1)*fr + .05*(value3(p*[1, 2.2, 1], .22, 41) - .5) + .05*(n2 - .5)
    Rg += -.10*G(0, 5, 4.5, 2.6) - .13*G(0, -2.6, 1.3, 2.6) - .05*G(3.8, -2, 1.8, 1.4) + .12*(n1 - .5) + .05*np.clip(pore*2 - 1, 0, 1)
    # 입술
    mw = P['mouth_w']; u, k, ym, uy, ly, top, bot = FC.mouth_lines(P, x, ax); mz = z > 6.2; lip = sstep(.13, -.10, np.maximum(y - top, bot - y) + .05*(n2 - .5))*sstep(1.03, .93 - .28*P['soft'], u)*mz; lc = srgb(paint.get('lip', '#a0605a')); C = C*(1 - lip[:, None]*(.78 - .14*P['soft'])) + lc*lip[:, None]*(.78 - .14*P['soft'])*(.80 + .4*n2[:, None]); H += lip*(.09*np.sin(ax*30 + n2*9 + y*3)*np.clip(1 - u, 0, 1)**.3); Rg -= lip*.16
    if P['open']:
        hole = (y < uy + .02)*(y > ly - .02)*(ax < mw*.95)*(z > 3.8); dt = FC.mouth_in(P, tuple(v.astype('f4') for v in (ax, y, z))); tooth = hole & (dt < .09); tg = tooth & (y < ly + .42) & (z < 7.3) & (ax < 1.5); C[hole] = srgb('#34100d'); C[tooth] = srgb('#d8c9a6')*(.80 + .25*n2[tooth, None]); C[tg] = srgb('#8c3f3a'); Rg[hole] = .30; H[hole] = .5
        gum = tooth & (y > uy - .16); C[gum] = srgb('#8a3f3a')
    else: line = np.exp(-((y - ym)/.075)**2)*sstep(1.06, .98, u)*mz; C *= 1 - .74*line[:, None]*np.array([.9, 1, 1])
    # 눈 둘레: 눈꺼풀 가장자리, 속눈썹 뿌리, 눈물 언덕
    aa, eu, ev, yu, yl = FC.aperture(P, ax, y); ew = P['eye_w']; inx = np.abs(eu) < ew*1.02; lash = np.exp(-((ev - yu - .045)/.060)**2)*inx*fr; C *= 1 - .80*lash[:, None]; low = np.exp(-((ev - yl + .05)/.045)**2)*inx*fr; C *= 1 - .34*low[:, None]; rim = (aa < .03)*fr*(z > 5.4); C = C*(1 - .55*rim[:, None]) + srgb('#b0685a')*.55*rim[:, None]; Rg -= .25*rim; car = np.exp(-((eu + ew*.93)/.16)**2 - (ev/.14)**2)*fr; C = C*(1 - .6*car[:, None]) + srgb('#b4605a')*.6*car[:, None]; mul(.42*np.exp(-((ev - yu - P['fold'])/.07)**2)*(np.abs(eu) < ew*1.1)*fr, [.55, .42, .38])
    # 눈썹 밑그림(털은 따로 심는다)
    b = paint['brow']; c = crv(np.array(b['pts'], float), 60); i = np.clip(np.searchsorted(c[:, 0], ax), 0, 59); t = i/59.; cw = np.interp(t, np.linspace(0, 1, len(b['w'])), b['w']); ds = (y - c[i, 1])/cw; ins = (ax > c[0, 0] - .15)*(ax < c[-1, 0] + .1)*fr; hr = value3(np.stack([ax*3.2, (y - ax*.3)*7.5, x*0], 1), 1., 77); m = np.clip(np.clip(1.1 - np.abs(ds)**2, 0, 1)*1.35 - hr*.8, 0, 1)*sstep(-.15, .3, ax - c[0, 0])*ins*b.get('a', .70); C = C*(1 - m[:, None]) + srgb(b['col'])*m[:, None]
    # 수염 자리의 푸른 그늘
    st = paint.get('stubble', 0)
    if st:
        jw = sstep(-1.8, -4.6, y - 1.3*np.clip(ax - 4.9, 0, 2.2))*sstep(-16.0, -13, y)*fr; up = np.exp(-((y - top - .45)/.50)**2)*(ax < mw + .8); reg = np.maximum(up, jw*sstep(0, 1.3, np.maximum(ax - 3.0 - (y + 8)*.15, P['mouth_y'] - 1.3 - y)))*(1 - lip); C = C*(1 - .30*(reg*st)[:, None]*(1 - np.array([.60, .66, .74]))); dots = np.clip((value3(p*[1, .45, 1], .050, 5) - .50)*3.2, 0, 1); w = np.clip(reg*st*dots*.62*(.55 + .9*n1), 0, 1); C = C*(1 - w[:, None]) + srgb(paint.get('stubc', '#2a211d'))*w[:, None]; H += .05*w
    # 이마와 관자놀이 머리털 경계
    hl = paint.get('hairline')
    if hl is not None: a_ = np.degrees(np.abs(np.arctan2(x, z))); w = (1 - sstep(1.25, .95, np.sqrt(((y + 1.25)/3.15)**2 + ((z + 1.45 + .28*(y + 1.2))/2.1)**2))*sstep(5.6, 6.2, ax))*sstep(-1.0, .9, y - np.interp(a_, *hl) + 1.7*(value3(np.stack([a_*.55, y*.30, x*0], 1), .6, 3) - .5))*.92; C = C*(1 - w[:, None]) + srgb(paint['hairc'])*w[:, None]; Rg += .15*w
    # 목 아래로 갈수록 그늘지고 햇볕을 덜 받은 빛
    mul(.35*sstep(-12, -18, y), [.94, .86, .82])
    e = np.stack([x*0 + .0, y*0, z*0], 1); n = SD.grad(f, p4, .25); q = p4 - n*.9; th = np.clip(.5 + lap(f, q, .9)*.10, 0, 1); ear = sstep(6.55, 7.3, ax)*sstep(4.2, 2.6, np.abs(y + 1.3))*sstep(2.6, 1.2, z); th = np.maximum(th*.45, ear*.9)
    lin = np.clip(C, 0, 1); s8 = np.where(lin <= .0031308, lin*12.92, 1.055*lin**(1/2.4) - .055); r = lambda a: (np.clip(a, 0, 1)*255 + .5).astype('u1'); S = size
    return r(s8).reshape(-1, S, 3), np.stack([r(Rg), r(H), r(th)], 1).reshape(-1, S, 3)

def head(r, lv, lab=False):
    h = r.face; P = h.P; v, f = SD.mesh(h.f, (-9.8, -25.5, -12.2), (9.8, 13.2, 12.6), .105 if lv == 0 else .15); keep = r.headcut(v) & (v[:, 1] > -24.); f = f[keep[f].any(1)]; u, i = np.unique(f, return_inverse=True); vv = v[u]; ff = i.reshape(-1, 3); v2, f2 = SD.decimate(vv, ff, (20000, 5200, 1500)[lv])
    for _ in range(2): d = h.f((v2[:, 0], v2[:, 1], v2[:, 2])); g = SD.grad(h.f, v2, .05); v2 = v2 - g*np.clip(d, -.15, .15)[:, None]
    nr = SD.grad(h.f, v2, .045); uv = head_uv(v2); U = uv[f2, 0]; s = (U.max(1) - U.min(1)) > .5
    if s.any(): q = f2[s]; lo = U[s] < .5; ids = np.unique(q[lo]); mp = np.full(len(v2), -1); mp[ids] = len(v2) + np.arange(len(ids)); q = np.where(lo, mp[q], q); f2[s] = q; v2 = np.vstack([v2, v2[ids]]); nr = np.vstack([nr, nr[ids]]); uv = np.vstack([uv, uv[ids] + [1, 0]])
    E = FC.eye_c(P); ax = np.abs(v2[:, 0]); _, eu, ev, yu, yl = FC.aperture(P, ax, v2[:, 1]); R = np.linalg.norm(np.stack([ax - E[0], v2[:, 1] - E[1], v2[:, 2] - E[2]], 1), axis=1); k = np.clip(1 - (ev - yu + .02)/.95, 0, 1)*(ev > yu - .12)*(np.abs(eu) < P['eye_w'])*(v2[:, 2] > 5.6)*np.clip((P['eye_r'] + .75 - R)/.3, 0, 1); dy = (yl + .04 - yu)*k; nv = v2.copy(); nv[:, 1] += dy; zz = np.sqrt(np.maximum(np.maximum(R, P['eye_r'] + .09)**2 - (ax - E[0])**2 - (nv[:, 1] - E[1])**2, .1)) + E[2]; nv[:, 2] = np.where(k > .01, v2[:, 2]*(1-k) + zz*k, v2[:, 2])
    M = h.M; return dict(P=kit.xf(M, v2), N=kit.unit(nr @ M[:3, :3].T), UV=uv, F=f2, D=(nv - v2) @ M[:3, :3].T)
def eyes(r, lv):
    """두 눈과 눈물선. uv = 눈알 앞쪽 방향(가운데 .5), 왼눈은 u 에 2 를 더하고 눈물선은 v 에 2 를 더한다"""
    P = r.face.P; E = FC.eye_c(P); R = P['eye_r']; n = (20, 12, 7)[lv]; A = np.radians(80); el = np.linspace(0, A, n//2 + 2); az = np.linspace(0, 2*np.pi, n*2, endpoint=False); V, N, U, F = [], [], [], []; b = 0
    for sd in (-1, 1):
        d = np.stack([np.sin(el)[:, None]*np.cos(az), np.sin(el)[:, None]*np.sin(az), np.broadcast_to(np.cos(el)[:, None], (len(el), len(az)))], 2); G = E*[sd, 1, 1] + d*R; uv = .5 + .5*(el/A)[:, None, None]*np.stack(np.broadcast_arrays(np.cos(az)[None], np.sin(az)[None]), 2)*np.ones((len(el), 1, 1)); uv = uv + [2*(sd > 0), 0]; m = len(az)
        V.append(G.reshape(-1, 3)); N.append(d.reshape(-1, 3)); U.append(uv.reshape(-1, 2))
        for i in range(len(el)-1):
            for j in range(m): a, c = i*m + j, i*m + (j+1) % m; F += [[b+a, b+a+m, b+c], [b+c, b+a+m, b+c+m]]
        b += G.reshape(-1, 3).shape[0]
        if lv < 2:          # 아래 눈꺼풀에 고인 눈물
            q = np.linspace(-.94, .94, (22, 11)[lv]); w = P['eye_w']; c, s = np.cos(P['eye_tilt']), np.sin(P['eye_tilt']); uu = q*w; yl = -P['eye_lo']*(1 - q*q)**.80*(1 + .22*q) + .005; px = E[0] + uu*c - yl*s; py = uu*s + yl*c; rows = []
            for k, (dy, dr) in enumerate(((-.055, .030), (.000, .060), (.050, .016))): yy = py + dy; zz = E[2] + np.sqrt(np.maximum((R + dr)**2 - (px - E[0])**2 - yy**2, .05)); rows.append(np.stack([px*sd, yy, zz], 1))
            G = np.array(rows); nr = kit.unit(G - E*[sd, 1, 1]) + np.array([[0, -.55, .3]], float)[None]*0; nr[0] += [0, -.8, 0]; nr[2] += [0, .8, 0]; nr = kit.unit(nr); m = G.shape[1]; V.append(G.reshape(-1, 3)); N.append(nr.reshape(-1, 3)); U.append(np.stack([np.tile(np.linspace(0, 1, m), 3), np.repeat([2., 2.5, 3.], m)], 1))
            for i in range(2):
                for j in range(m-1): a = b + i*m + j; t = [[a, a+1, a+m], [a+1, a+m+1, a+m]]; F += t if sd > 0 else [x[::-1] for x in t]
            b += 3*m
    M = r.face.M; V = np.vstack(V); return dict(P=kit.xf(M, V), N=kit.unit(np.vstack(N) @ M[:3, :3].T), UV=np.vstack(U), F=np.array(F))
