"""8인 정의: 자세, 복식, 무기, 머리. 사람마다 함수 하나."""
import numpy as np
from kit import *
from body import *
from headgear import *
import face as FC

def M_(c, pat='plain', metal=0., rough=.6, sheen=0., tile=1.): return Mat(c, metal, rough, pat, sheen, tile)
GOLD = M_('#d9a441', 'emboss', .95, .32); GOLDP = M_('#e0b050', 'plain', .95, .28); STEEL = M_('#c9d0d8', 'blade', .96, .22); IRON = M_('#3a3c42', 'hammered', .85, .46); BLACKCLOTH = M_('#17161a', 'linen', 0, .85); LACQ = M_('#1b1412', 'wood', .05, .28)
def put_head(h, cut): h.r.headcut = cut; h.r.face = h

# ═════════ 관우
def guanyu(r):
    green = M_('#1f5a38', 'brocade', .0, .50, .8); greend = M_('#174a2e', 'silk', 0, .55, .7); gold, gp = GOLD, GOLDP; arm = M_('#c08a34', 'scale', .88, .36); trim = M_('#c99a3c', 'brocade', .55, .42, .3, .5); hair = M_('#15110f', 'hair', .0, .42); skin = M_('#96412e', 'plain', 0, .5); red = M_('#8e1f1c', 'silk', 0, .5, .6)
    t = Torso(r, .01); h = Head(r, 'guanyu'); sk = Skirt(r, t, hem=.10, flare=.10)
    legs(r, M_('#2b2622', 'linen', 0, .8), arm.but(pat='hammered'), gp, M_('#1c1a1a', 'leather', 0, .5))
    sk.cloth(M_('#e2d6bd', 'silk', 0, .6, .4), -46, 46, f1=.97, off=-.036, fold=.009, nf=9, n=40, seed=2.); sk.cloth(green, 14, 346, f1=1., off=.004, fold=.022, nf=8, trim=trim, rim=gp, seed=.4, n=100)
    for a, b in ((20, 84), (-84, -20)): sk.plate(a, b, .02, .46, arm, gp, off=.030, flare=.002, shape='round', band=gold)
    for a, b in ((98, 168), (192, 262)): sk.plate(a, b, .02, .40, arm, gp, off=.028, flare=.002)
    sk.plate(-15, 15, .03, .56, green, gp, off=.040, shape='point', flare=.014, band=gold)
    r.T(t.shell(-.06, .535, arm, .010, m=26, n=60)); r.T(t.strip([(0, .50), (0, .30), (0, .09)], [.050, .062, .074], gold, .018))
    for x in (-.088, .088): mirror_plate(r, Torso(r, .01, .012), x, .335, .068, gp.but(pat='emboss'), gp)
    belt(r, t, M_('#4a1d17', 'leather', 0, .5), gp, buckle=gp, bsc=.0122); sash(r, sk, red, -1, .66, 17, .07); sash(r, sk, red, -1, .56, 23, .06, 2)
    # 오른팔은 갑옷, 왼쪽 어깨와 팔은 비단 전포
    sleeve(r, 'R', greend, fold=.05); pauldron(r, 'R', arm, gp, 5, beast=(gp, .0115, .35)); bracer(r, 'R', gold, gp)
    sleeve(r, 'L', green, trim, ([0, .15, .35, .55, .8, 1.], [.100, .102, .090, .084, .080, .080]), .05, .93, drop=([0, .3, .55, .8, .93], [0, .01, .09, .21, .25]), cuff=.014)
    r.T(t.strip([(-1.9, .470), (-.55, .455), (.25, .40), (.80, .26), (1.15, .06)], [.02, .12, .19, .22, .20], green, .024, k=9, bulge=.010)); r.T(t.strip([(-1.9, .455), (-.72, .405), (-.05, .315), (.42, .17), (.72, .05)], .030, trim, .034))
    r.T(t.strip([(1.15, .06), (1.75, .30), (2.5, .45), (3.3, .50), (4.2, .50)], [.2, .30, .28, .18, .04], green, .026, k=9, bulge=.012))
    collar(r, t, greend, trim, .045, .016, .30); scarf(r, M_('#245f3d', 'silk', 0, .5, .8), turns=1, rad=.022)
    cape(r, t, green.but('#1b5233'), greend.but('#8e2a20'), trim, gp, hem=.10, width=.46, clasp=gp)
    hand(r, 'R', skin); hand(r, 'L', skin)
    a = Arms(r, r.hm['R_w']); a.shaft(-1.14, .78, .0172, M_('#123a2a', 'wood', .1, .28), gp, ((-.52, -.47), (-.20, -.17), (.20, .23), (.50, .55))); a.butt(-1.07, .0172, gp); glaive(a, .80, STEEL, gp, M_('#2f8f6a', 'plain', .3, .25), M_('#2aa27c', 'scale', .75, .30, 0, .35)); tassel(r, r.hm['R_w'] @ frame([-.030, .735, 0]), M_('#b0201c', 'hair', 0, .55), .20, 60, .022, 'tas', cap=gp)
    # 녹색 두건과 금장식
    h.hair(hair, off=.28); G, tt, th = h.wrap(([0, 30, 60, 90, 130, 180], [5.3, 5.0, 3.8, 2.2, -.6, -2.4]), (0, 1, -.55), lambda q, a: .75 + .9*np.sin(np.pi*np.clip(q, 0, 1)*.9) + .22*np.sin(np.radians(a)*6 + q*5)*np.sin(np.pi*q), 14, 56); h.add(grid(G, green.but('#1f6340', pat='silk'), closed=True, ref=h.O))
    G2, _, _ = h.wrap(([0, 30, 60, 90, 130, 180], [5.3, 5.0, 3.8, 2.2, -.6, -2.4]), (0, 1, -.55), lambda q, a: 1.25 + 1.1*q, 10, 56, t1=.24); h.add(grid(G2, gold, closed=True, ref=h.O)); h.rimtube(G2[0], .22, gp); h.rimtube(G2[-1], .20, gp)
    z = h.front(0, 6.6) + 1.3; h.add(beast_mask(gp).move(frame([0, 7.3, z], rot('x', -12), .46))); h.add(lathe([(0, .55), (.5, .45), (.85, .0)], M_('#b3261e', 'plain', .1, .15), seg=16).move(frame([0, 10.1, z - .55], rot('x', 78))))
    hump = lathe([(0, 3.4), (2.2, 3.0), (3.5, 1.5), (3.7, -.2), (3.2, -1.6)], green.but('#1f6340', pat='silk'), seg=nq(26, 10)); hump.P[:, 0] *= 1.25; h.add(hump.move(frame([0, 11.0, -4.2], rot('x', -32))))
    for s in (-1, 1): tails(r, h, 'head', [(s*5.2, 4., -7.6), (s*6.6, -2, -10.2), (s*7.2, -11, -12), (s*7.8, -22, -12.5), (s*8.5, -33, -14)], [3.4, 4.6, 5.4, 6.2, 6.6], green.but('#236b45', pat='silk'), 'tail' + 'RL'[s > 0], rim=gp)
    h.brows([(1.05, 1.55), (2.6, 2.35), (4.3, 3.25), (5.9, 4.15)], hair, n=90, L=1.35, w=.075, rise=.5, lift=.2)
    moustache(h, hair, 30, 15., .55, .95, .12, 2.5, n_pts=11, keep=.35); w = long_beard(h, t, hair, .66, n=150, zoff=.072)
    put_head(h, lambda v: (v[:, 1] < 6.2) & ~((v[:, 1] > 1.) & (v[:, 2] < -4)))
guanyu.cfg = dict(height=1.98, bulk=1.10, hand_b=1.05, pose=dict(hip=(0, 1.0, 0), pel=(0, -4, 0), chest=(-3, 5, 0), head=(3, -2, 0), handR=dict(kind='grip', rs=1.6, pos=(-.47, 1.14, .20), axis=(0, 1, 0)), handL=dict(kind='cradle', pos=(.085, 1.215, .285), axis=(-.35, .93, .1), ref=(-.2, .35, -1)), elbR=(-.7, -.6, -.35), elbL=(.8, -.7, .1), footR=(-.17, .03, -26), footL=(.17, .05, 24)),
  paint=dict(skin='#9a4936', ruddy=.30, lip='#6e2a22', stubble=.35, stubc='#2a1310', brow=dict(pts=[(1.0, 1.45), (2.5, 2.35), (4.2, 3.2), (5.8, 4.0)], w=[.34, .46, .40, .12], col='#140d0b', flow=.3), hairline=([0, 30, 60, 75, 90, 180], [6.2, 5.8, 3.8, -1.5, -1, -4]), hairc='#171210'), iris='#2b160c', weapon_ref=(0, 0, 1))


# ═════════ 장비
def zhangfei(r):
    iron = M_('#2c2e35', 'lamellar', .88, .40); ironp = M_('#3b3e46', 'hammered', .9, .38); br = M_('#a8702e', 'emboss', .92, .36); brp = M_('#b87c34', 'plain', .92, .32); cloth = M_('#23262f', 'linen', 0, .8, .2); mar = M_('#6a1c18', 'silk', 0, .55, .6); hair = M_('#120e0d', 'hair', 0, .5); skin = M_('#8a583d', 'plain', 0, .5); fur = M_('#b8722c', 'fur', 0, .85, .3); trim = M_('#7c5526', 'brocade', .5, .45, .2, .5)
    t = Torso(r, .050); h = Head(r, 'zhangfei'); sk = Skirt(r, t, hem=.30, flare=.06, rl=.125)
    legs(r, M_('#2a211c', 'linen', 0, .85), ironp, brp, M_('#241a14', 'leather', 0, .5))
    sk.cloth(mar.but('#4c1714'), -46, 46, f1=.97, off=-.036, fold=.010, nf=10, n=40, seed=2.); sk.cloth(cloth, 20, 340, off=.006, fold=.018, nf=8, trim=trim, rim=brp, seed=.9, n=96, hemwave=.05)
    for a, b in ((18, 88), (-88, -18), (100, 172), (188, 260)): sk.plate(a, b, .02, .60, iron, brp, off=.030, flare=.006, shape='flat', band=br if abs(a) < 90 else None)
    r.T(t.shell(-.06, .535, iron, .012, m=26, n=60)); tt = Torso(r, .05, .014)
    for x in (-.100, .100): mirror_plate(r, tt, x, .345, .078, ironp, brp)
    r.T(t.strip([(0, .49), (0, .30), (0, .17)], [.05, .06, .05], br, .020)); belt(r, t, M_('#3b2417', 'leather', 0, .5), brp, y0=-.01, y1=.08, buckle=brp, bsc=.0165); sash(r, sk, mar, 1, .70, 30, .08); sash(r, sk, mar, 1, .55, 38, .07, 3)
    for k in 'RL': sleeve(r, k, cloth, fold=.06, rad=([0, .12, .3, .5, .7, .9, 1.], [.088, .088, .078, .070, .064, .054, .046])); pauldron(r, k, iron, brp, 4, r0=.106, L=.17, beast=(br, .0155, .45)); bracer(r, k, ironp, brp, sc=1.06); hand(r, k, skin)
    # 호피 목도리
    a_ = np.linspace(np.pi, 3*np.pi, nq(60, 18)); c = np.stack([.155*r.bulk*np.sin(a_), .520 - .035*np.cos(a_) + .010*np.sin(a_*5), .118*np.cos(a_) + .012], 1); p = tube(c, .050 + .006*np.sin(a_*9), fur, sides=nq(16, 8), caps=False, ry=.034); ang = np.repeat(a_, nq(16, 8)+1); st = sstep(.35, .62, np.abs(((ang*26/6.283 + .25*np.sin(np.tile(np.arange(nq(16, 8)+1), len(a_))*1.1)) % 1) - .5)*2); p.C = p.C*st[:, None] + srgb('#15100d')*(1-st[:, None]); r.T(p, 'chest')
    cape(r, t, mar.but('#3a1512', pat='linen', sheen=.2), None, None, None, hem=.34, width=.44, wind=(-.06, .04, -.16), fold=.036, top=.46)
    a = Arms(r, r.hm['R_w']); a.shaft(-.70, 1.06, .0178, M_('#2a1510', 'wood', .1, .3), brp, ((-.34, -.30), (.28, .32), (.72, .78))); a.butt(-.66, .0178, brp); snake(a, 1.10, STEEL, brp); tassel(r, r.hm['R_w'] @ frame([0, 1.00, 0]), M_('#a31d18', 'hair', 0, .55), .20, 64, .024, 'tas', cap=brp)
    h.hair(hair, rim=([0, 25, 45, 60, 74, 84, 98, 135, 180], [5.6, 5.2, 4.0, 1.6, -3.4, -2.4, -3.6, -7.0, -9.0]), off=.5, vol=.9); M = h.knot(hair, (0, 12.4, -2.6), 2.5, 3.2, -10, M_('#a31d18', 'cord', 0, .6)); R = np.random.default_rng(4); n = nt(70, 14)
    th = R.uniform(-np.pi, np.pi, n); ph = R.uniform(-.3, 1.35, n); d = np.stack([np.sin(th)*np.cos(ph), np.sin(ph), np.cos(th)*np.cos(ph)*.6 - .5], 1); d = unit(d); rt = h.O + d*(ray(h.f, h.O, d) + .2)[:, None]; kp = (rt[:, 2] < 3.5) & ((rt[:, 1] > 1) | (rt[:, 2] < -3)); h.add(cards(h.paths(rt[kp], d[kp] + [0, .25, -.5], R.uniform(3.5, 7, kp.sum()), n=6, grav=.25, curl=.18, seed=6, keep=.3), .34/Q.q**.3, hair, 'head', sides=4 if Q.lv == 0 else 3))
    d = unit(np.stack([np.sin(th)*.8, .9 + .5*R.uniform(0, 1, n), np.cos(th)*.8 - .2], 1)); h.add(cards(h.paths(np.array([0, 14.6, -3.2]) + d*.8, d, R.uniform(3, 6, n), n=6, grav=.7, curl=.15, seed=9), .30/Q.q**.3, hair, 'head', sides=3))
    G, _, _ = h.wrap(([0, 30, 60, 90, 130, 180], [5.6, 5.3, 4.0, 2.6, 1.0, .2]), (0, 1, -.35), 1.0, 9, 56, t1=.24); h.add(grid(G, ironp, closed=True, ref=h.O)); h.rimtube(G[0], .2, brp); h.rimtube(G[-1], .2, brp); z = h.front(0, 6.6) + 1.15; h.add(beast_mask(brp).move(frame([0, 7.2, z], rot('x', -14), .44)))
    h.brows([(.95, 1.35), (2.4, 2.5), (4.2, 3.9), (6.1, 5.2)], hair, n=130, L=1.9, w=.10, rise=1.2, lift=.5)
    moustache(h, hair, 40, 7.5, 1.3, .10, .12, 2.7, up=.30, lift=.35, n_pts=8); jaw_beard(h, hair, 250, 6.2, .125, .95, 1.05, .16, .10, 6.2, 8.6, 1.25, side=.35)
    put_head(h, lambda v: (v[:, 1] < 6.6) & ~((v[:, 1] > 1.) & (v[:, 2] < -4)))
zhangfei.cfg = dict(height=1.90, bulk=1.26, hand_b=1.16, head_s=1.02, pose=dict(hip=(0, .955, 0), pel=(0, -8, 0), chest=(4, 6, 3), head=(-3, -2, -2), handR=dict(kind='grip', rs=1.65, pos=(-.30, .97, .33), axis=(.47, .50, .04)), handL=dict(kind='grip', rs=1.65, pos=(.092, 1.387, .363), axis=(.47, .50, .04)), elbR=(-.8, -.3, -.5), elbL=(.9, -.7, -.1), footR=(-.30, -.04, -38), footL=(.30, .10, 34)),
  paint=dict(skin='#925f43', ruddy=.45, lip='#7c3a2e', stubble=.95, stubc='#1c1412', brow=dict(pts=[(.9, 1.3), (2.4, 2.45), (4.2, 3.8), (6.0, 5.0)], w=[.5, .62, .55, .2], col='#0f0a08', flow=.6), hairline=([0, 30, 60, 75, 90, 180], [5.6, 5.2, 2.6, -3, -3, -5]), hairc='#14100e'), iris='#4a2408')

# ═════════ 조운
def zhaoyun(r):
    sil = M_('#cfd6de', 'scale', .93, .27); sp = M_('#d6dde6', 'plain', .95, .22); se = M_('#cdd5de', 'emboss', .94, .28); white = M_('#e6e9ee', 'silk', 0, .5, .7); blue = M_('#2f5f96', 'silk', 0, .5, .8); trim = M_('#4a7db4', 'brocade', .35, .42, .4, .5); hair = M_('#14110f', 'hair', 0, .42); skin = M_('#d9a98a', 'plain', 0, .5)
    t = Torso(r, 0); h = Head(r, 'zhaoyun'); sk = Skirt(r, t, hem=.36, flare=.05, rl=.105)
    legs(r, M_('#dfe2e6', 'linen', 0, .75), se, sp, M_('#e4e6ea', 'leather', 0, .45), M_('#2a2c30'))
    sk.cloth(blue, -58, 58, f1=.99, off=-.034, fold=.018, nf=8, n=72, seed=2.); sk.cloth(white, 30, 330, off=.006, fold=.022, nf=8, trim=trim, rim=sp, seed=.9, n=96, hemwave=.06)
    for a, b in ((16, 86), (-86, -16), (98, 170), (190, 262)): sk.plate(a, b, .02, .62, sil, sp, off=.026, flare=.004, shape='point', band=se if abs(a) < 90 else None)
    r.T(t.shell(-.06, .535, sil, .010, m=26, n=60)); tt = Torso(r, 0, .012)
    for x in (-.084, .084): mirror_plate(r, tt, x, .335, .066, sp, se.but(pat='plain'))
    r.T(t.strip([(0, .49), (0, .30), (0, .10)], [.036, .048, .05], se, .018)); belt(r, t, M_('#28466e', 'leather', 0, .45), sp, buckle=sp, bsc=.0112); sash(r, sk, blue, -1, .62, 26, .06); 
    for k in 'RL': sleeve(r, k, white, fold=.05); pauldron(r, k, sil, sp, 5, r0=.094, L=.19, beast=(sp, .0105, .3)); bracer(r, k, se, sp); hand(r, k, skin)
    scarf(r, blue, turns=2, rad=.022); cape(r, t, white.but('#eef0f4'), blue, trim, sp, hem=.50, width=.52, wind=(-.34, .26, -.42), fold=.040, clasp=sp)
    a = Arms(r, r.hm['R_w']); a.shaft(-.62, 1.42, .0160, M_('#dfe4ea', 'hammered', .9, .26), sp, ((-.30, -.26), (.24, .27), (.95, 1.0))); a.butt(-.58, .0160, sp); spear(a, 1.46, STEEL.but('#dfe6ee', rough=.16), sp, .36, .034); tassel(r, r.hm['R_w'] @ frame([0, 1.38, 0]), M_('#e9edf3', 'hair', 0, .5), .19, 70, .024, 'tas', cap=sp)
    h.hair(hair); rim = ([0, 22, 42, 58, 70, 84, 100, 135, 180], [5.0, 5.3, 4.4, 1.4, -4.8, -6.2, -5.6, -8.2, -9.2]); o = lambda q, a: .95 + .5*np.sin(np.pi*np.clip(q, 0, 1)) + np.clip(.28 - q, 0, 1)*np.clip((np.abs(a) - 90)/50, 0, 1)*9.
    G, _, _ = h.wrap(rim, (0, 1, -.18), o, 16, 64); h.add(grid(G, M_('#cfd6de', 'hammered', .94, .25), closed=True, ref=h.O)); h.rimtube(G[0], .24, sp)
    G2, _, _ = h.wrap(([0, 22, 42, 58, 70, 84, 180], [5.0, 5.3, 4.4, 3.6, 3.4, 3.4, 3.0]), (0, 1, -.18), lambda q, a: 1.45 + .5*q, 7, 60, t1=.20); h.add(grid(G2, se, closed=True, ref=h.O)); h.rimtube(G2[0], .18, sp); h.rimtube(G2[-1], .18, sp)
    for s in (-1, 1):        # 날개 장식
        for i in range(4): n = nq(12, 5); u = np.linspace(0, 1, n); L = 8.5 - i*1.3; c = np.stack([s*(8.6 + 1.6*u + i*.25), 3.5 - i*1.25 + u*L*.72, -1.0 - u*L*.62 - i*.3], 1); w = smooth_prof(u, [0, .3, .8, 1], [.6, 1.15, .75, .02]); q = unit(np.array([s*.80, -.42, .25])); h.add(blade(c + q*w[:, None], c - q*w[:, None], .16*(1-u) + .03, sp, nrm=tuple(unit([s*.45, .35, .82]))))
    z = h.front(0, 6.4) + 1.9; h.add(blade(np.array([[-.9, 5.6, z], [-1.5, 8.0, z-.1], [-.8, 10.4, z-.9], [0, 13.2, z-2.0]]), np.array([[.9, 5.6, z], [1.5, 8., z-.1], [.8, 10.4, z-.9], [0, 13.2, z-2.0]]), [.25, .35, .25, .05], sp)); h.add(lathe([(0, .5), (.45, .4), (.7, 0)], M_('#2f6fb8', 'plain', .1, .1), seg=14).move(frame([0, 7.7, z + .3], rot('x', 82))))
    h.add(lathe([(2.0, 10.9), (1.5, 11.6), (.9, 12.6), (.75, 14.2), (1.1, 14.8), (.5, 15.6), (0, 15.8)], sp, seg=nq(18, 8)).move(frame([0, 0, -1.6], rot('x', -6))))
    top = np.array([0, 14.9, -3.2]); R = np.random.default_rng(3); n = nt(90, 16); u = R.uniform(-1, 1, n); P = np.array([crv(np.array([top, top + [e*1.2, 3.2, -2.5], top + [e*2.6, 2.0 + .8*f, -9], top + [e*3.4, -4.5 + f, -15], top + [e*3.0, -13 - 3*f, -18]]), 9) for e, f in zip(u, R.uniform(-1, 1, n))]); W_ = xf(h.M, P.reshape(-1, 3)).reshape(P.shape); c0 = xf(h.M, crv(np.array([top, top + [0, 3.2, -2.5], top + [0, 2, -9], top + [0, -4.5, -15], top + [0, -13, -18]]), 5)); nm = r.spring('plume', list(c0), 'head', stiff=.09, drag=.2, grav=.3, wind=1.3); p = cards(W_, .0042/Q.q**.35, M_('#eef2f7', 'hair', 0, .5), None, sides=3, tips=.4); p.skin = r.chainW(np.tile(np.repeat(np.linspace(0, 1, 9), 4), n), [0, .25, .5, .75], nm, 'head'); r.add(p)
    h.brows([(1.2, 1.75), (2.7, 2.3), (4.2, 2.55), (5.3, 2.2)], hair, n=46, L=.8, w=.05, rise=.5, lift=.12)
    put_head(h, lambda v: (v[:, 1] < 6.4) & ~((v[:, 1] > 1.) & (v[:, 2] < -3)))
zhaoyun.cfg = dict(height=1.88, bulk=1.0, hand_b=.98, pose=dict(hip=(0, .855, .02), pel=(6, 30, 0), chest=(17, 22, 0), head=(4, 4, -3), handR=dict(kind='grip', rs=1.5, pos=(-.31, 1.03, .00), axis=(.60, .09, .56)), handL=dict(kind='grip', rs=1.5, pos=(.110, 1.093, .392), axis=(.60, .09, .56)), elbR=(-.9, .1, -.7), elbL=(.8, -.9, .1), footR=(-.27, -.37, 62), footL=(.25, .43, 32)),
  paint=dict(skin='#dcae8e', ruddy=.35, lip='#b4655a', brow=dict(pts=[(1.15, 1.7), (2.7, 2.3), (4.2, 2.55), (5.3, 2.15)], w=[.26, .34, .28, .08], col='#1a1310', flow=.5), hairline=([0, 30, 60, 75, 90, 180], [6.2, 5.8, 2.6, -2, -3, -5]), hairc='#181210'), iris='#3a1f10')

# ═════════ 여포
def lvbu(r):
    gold, gp = GOLD.but('#e0a83a'), GOLDP.but('#eab648'); arm = M_('#8a1b18', 'mountain', .72, .34); blk = M_('#1d1a1c', 'scale', .8, .36); red = M_('#a3120f', 'silk', 0, .48, .9); cloth = M_('#1c171b', 'silk', 0, .55, .5); trim = M_('#d09a34', 'brocade', .6, .4, .3, .5); hair = M_('#120e0e', 'hair', 0, .42); skin = M_('#bf8a67', 'plain', 0, .5)
    t = Torso(r, .0); h = Head(r, 'lvbu'); sk = Skirt(r, t, hem=.24, flare=.06, rl=.118)
    legs(r, M_('#1d181a', 'linen', 0, .8), gold, gp, M_('#1a1415', 'leather', .1, .42))
    sk.cloth(red.but('#7c100e'), -46, 46, f1=.97, off=-.036, fold=.010, nf=10, n=40, seed=2.); sk.cloth(cloth, 22, 338, off=.006, fold=.020, nf=8, trim=trim, rim=gp, seed=.3, n=96, hemwave=.05)
    for a, b in ((20, 90), (-90, -20), (102, 172), (188, 258)): sk.plate(a, b, .02, .58, arm, gp, off=.032, flare=.010, shape='ruyi', band=gold, rr=.0065)
    sk.plate(-17, 17, .03, .50, gold, gp, off=.040, flare=.016, shape='point'); r.T(t.shell(-.06, .535, arm, .012, m=26, n=60)); tt = Torso(r, 0, .016)
    p = beast_mask(gold); p.move(frame([0, .34, t.zf(np.array(0.), np.array(.34)) + .012], rot('x', -4), .0190)); r.T(p); 
    for x in (-.128, .128): mirror_plate(r, tt, x, .385, .046, gp, gp)
    belt(r, t, blk, gp, y0=-.01, y1=.075, buckle=gp, bsc=.0140); sash(r, sk, red, 1, .72, 28, .07); sash(r, sk, red, -1, .72, 28, .07, 2)
    for k in 'RL': sleeve(r, k, cloth, fold=.05, rad=([0, .12, .3, .5, .7, .9, 1.], [.088, .088, .076, .068, .062, .052, .045])); pauldron(r, k, arm, gp, 5, r0=.108, L=.20, flare=.026, beast=(gold, .0140, .4)); bracer(r, k, gold, gp, sc=1.05); hand(r, k, skin)
    scarf(r, red, turns=2, rad=.025); cape(r, t, red, M_('#5d0d0c', 'silk', 0, .6, .5), trim, gp, hem=.07, width=.62, wind=(.20, .05, -.26), fold=.046, nf=7.5, clasp=gp, chains=4)
    a = Arms(r, r.hm['R_w']); a.shaft(-1.15, .86, .0178, M_('#6a1512', 'wood', .15, .25), gp, ((-.60, -.54), (-.22, -.18), (.22, .26), (.55, .60))); a.butt(-1.08, .0178, gp); halberd(a, .90, STEEL, gp, red); tassel(r, r.hm['R_w'] @ frame([0, .70, .0]), M_('#b5140f', 'hair', 0, .5), .22, 70, .026, 'tas', cap=gp)
    h.hair(hair); rim = ([0, 20, 40, 56, 68, 84, 100, 135, 180], [4.6, 5.3, 4.6, 1.6, -4.4, -6.0, -5.4, -8.2, -9.2]); o = lambda q, a: 1.0 + .6*np.sin(np.pi*np.clip(q, 0, 1)) + np.clip(.26 - q, 0, 1)*np.clip((np.abs(a) - 90)/50, 0, 1)*10.; G, _, _ = h.wrap(rim, (0, 1, -.18), o, 16, 64); h.add(grid(G, gold.but(pat='hammered'), closed=True, ref=h.O)); h.rimtube(G[0], .27, gp)
    G2, _, _ = h.wrap(([0, 20, 40, 56, 180], [4.7, 5.5, 5.0, 4.2, 3.4]), (0, 1, -.18), lambda q, a: 1.55 + .6*q, 7, 60, t1=.26); h.add(grid(G2, gold, closed=True, ref=h.O)); h.rimtube(G2[0], .2, gp); h.rimtube(G2[-1], .22, gp)
    z = h.front(0, 6.4) + 2.2
    for i, (x, w, H_) in enumerate(((0, 1.5, 9.5), (-2.9, 1.15, 7.2), (2.9, 1.15, 7.2), (-5.4, .9, 5.2), (5.4, .9, 5.2))): u = np.linspace(0, 1, nq(12, 5)); b0 = np.array([x, 6.4, z - .11*x*x]); c = b0 + np.stack([x*.16*u, H_*u, -1.6*u + .0*u], 1); ww = smooth_prof(u, [0, .35, .8, 1], [.6, 1, .5, .02])*w; h.add(blade(c - np.array([1., 0, 0])*ww[:, None], c + np.array([1., 0, 0])*ww[:, None], .32*(1-u) + .04, gp))
    h.add(beast_mask(gold).move(frame([0, 6.7, z + .35], rot('x', -10), .42))); h.add(lathe([(0, .6), (.5, .5), (.8, 0)], M_('#c01512', 'plain', .1, .08), seg=14).move(frame([0, 11.2, z - .5], rot('x', 80))))
    h.add(lathe([(2.4, 10.8), (1.9, 11.8), (1.0, 12.8), (.9, 14.0), (1.5, 14.6), (.9, 15.8), (0, 16.6)], gp, seg=nq(18, 8)).move(frame([0, 0, -1.6], rot('x', -6))))
    for s in (-1, 1): h.add(lathe([(.95, -1.6), (.75, .2), (1.1, 1.0), (.8, 1.8), (.5, 2.0)], gp, seg=nq(14, 6)).move(frame([s*3.6, 12.0, -2.2], rot('z', -s*22)))); plume(r, h, [(s*4.0, 13, -2.4), (s*7.2, 25, -4), (s*12, 41, -9), (s*19, 56, -18), (s*29, 66, -31), (s*41, 67, -47), (s*52, 58, -62), (s*59, 43, -72)], M_('#c8843a', 'feather', 0, .5, .5), 'chimi' + 'RL'[s > 0], w=5.0)
    h.brows([(.95, 1.25), (2.5, 2.25), (4.3, 3.35), (5.6, 3.6)], hair, n=80, L=1.1, w=.07, rise=.5, lift=.18); moustache(h, hair, 16, 2.6, 1.0, .35, .075, 1.9, n_pts=5); jaw_beard(h, hair, 46, 1.5, .08, .1, .4, .5, .05, 1.3, .6, 1.6, seed=8, soul=True)
    put_head(h, lambda v: (v[:, 1] < 6.6) & ~((v[:, 1] > 1.) & (v[:, 2] < -3)))
lvbu.cfg = dict(height=2.02, bulk=1.16, hand_b=1.10, pose=dict(hip=(0, .965, 0), pel=(0, 6, 0), chest=(-5, -6, -1), head=(7, 3, 2), handR=dict(kind='grip', rs=1.65, pos=(-.53, 1.165, .16), axis=(-.10, 1, .03), on='weapon'), handL=dict(kind='grip', rs=.75, pos=(.44, .96, .16), axis=(-.35, .25, .9), on='free'), elbR=(-.8, -.5, -.5), elbL=(.9, .1, -.5), footR=(-.25, .08, -34), footL=(.25, -.02, 38)),
  paint=dict(skin='#c48f6c', ruddy=.35, lip='#93524a', stubble=.38, stubc='#2a1d1a', lidc=[.50, .36, .36], brow=dict(pts=[(.9, 1.15), (2.5, 2.2), (4.3, 3.3), (5.7, 3.5)], w=[.34, .46, .38, .08], col='#120c0b', flow=.4), hairline=([0, 30, 60, 75, 90, 180], [6.2, 5.8, 2.6, -2, -3, -5]), hairc='#15100f'), iris='#5a2a0c')

# ═════════ 제갈량
def zhugeliang(r):
    white = M_('#e9e7e1', 'silk', 0, .55, .6); cr = M_('#efeeea', 'feather', 0, .6, .5, 2.2); blk = M_('#1a1c22', 'brocade', .1, .5, .5, .6); blue = M_('#4a6680', 'silk', 0, .55, .7); inn = M_('#b9c6cf', 'silk', 0, .55, .6); gp = GOLDP.but('#c7a25a'); hair = M_('#1b1715', 'hair', 0, .45); skin = M_('#d6ab8c', 'plain', 0, .52); jade = M_('#5f9c84', 'plain', .0, .18)
    t = Torso(r, 0); h = Head(r, 'zhugeliang'); sk = Skirt(r, t, hem=.035, flare=.05, rl=.10)
    legs(r, M_('#cfd2d4', 'linen', 0, .8), None, None, M_('#20222a', 'silk', 0, .6)); sk.cloth(inn, off=-.016, f1=.99, fold=.014, nf=11, n=84, seed=2.); sk.cloth(blue.but('#56738c'), -19, 19, .0, .80, off=.014, fold=.006, nf=8, n=18, trim=blk, seed=1.)
    r.T(t.shell(-.05, .535, inn, .010, m=22, n=54, fold=.004)); collar(r, t, white, blk, .052, .018, .10); belt(r, t, blue.but('#33475a'), blk.but(pat='silk'), y0=.05, y1=.125, off=.022); sash(r, sk, blue, -1, .74, 8, .05); sash(r, sk, blue, 1, .66, 7, .045, 2); r.T(lathe([(.018, -.006), (.030, -.004), (.034, 0), (.030, .004), (.018, .006)], jade, seg=nq(24, 8)).move(frame([.0, -.02, t.zf(np.array(0.), np.array(.0)) + .045], rot('x', 90))))
    # 학창의: 앞이 열린 넓은 겉옷, 검은 깃과 단
    t2 = Torso(r, 0, .020); sk2 = Skirt.__new__(Skirt); sk2.__dict__.update(sk.__dict__); sk2.t = t2; sk2.top = .03
    sk2.cloth(cr, 27, 333, f1=.985, off=.030, fold=.026, nf=8, n=110, trim=blk, seed=.5, tw=.085); th = np.radians(27)
    r.T(t2.shell(.0, .50, cr, .012, m=22, n=56, th0=th, th1=2*np.pi - th, fold=.003))
    for s in (-1, 1): r.T(t2.strip([(s*2.6, .548), (s*1.75, .548), (s*.98, .50), (s*.60, .38), (s*.50, .20), (s*.47, .01)], .070, blk, .020)); 
    for k in 'RL': sleeve(r, k, cr, blk, ([0, .15, .35, .55, .8, 1.], [.092, .094, .088, .084, .084, .086]), .035, .95, drop=([0, .25, .5, .8, .95], [0, .02, .13, .33, .40]), cuff=.010); limb_in = limb(r, k, .55, .99, ([.55, .8, 1.], [.058, .050, .046]), inn, m=8, n=16, fold=.04); r.add(limb_in[0]); hand(r, k, skin)
    a = Arms(r, r.hm['R_w']); fan(a, M_('#f4f2ec', 'feather', 0, .6, .5), '#3a3e46', M_('#3a2317', 'wood', .05, .3), gp); tassel(r, r.hm['R_w'] @ frame([0, -.112, 0]), blue.but(pat='hair'), .11, 30, .010, 'tas', w=.0028, cap=gp)
    # 윤건
    h.hair(hair, rim=([0, 25, 45, 60, 74, 84, 98, 135, 180], [6.9, 6.5, 5.2, 3.0, -1.6, -.4, -2.2, -6.0, -8.0])); th = np.linspace(-np.pi, np.pi, nq(72, 20), endpoint=False); yb = smooth_prof(np.abs(np.degrees(th)), [0, 60, 110, 180], [6.3, 5.4, 3.6, 2.6]); rows = []
    for q in np.linspace(0, 1, nq(16, 7)):
        R_ = smooth_prof(q, [0, .12, .5, .82, .95, 1], [8.4, 8.7, 8.3, 7.9, 6.8, .4]); hh = smooth_prof(q, [0, .5, .82, .95, 1], [0, .55, .95, 1.03, .98]); pl = 1 + .030*np.abs(np.sin(th*7))*np.sin(np.pi*min(q*1.1, 1)); rows.append(np.stack([R_*pl*np.sin(th)*(.90 + .05*hh), yb*(1-hh) + (15.2 - 2.0*np.cos(th)*-.6)*hh, R_*pl*np.cos(th)*1.06 - .8 - 1.4*hh], 1))
    G = np.array(rows); h.add(grid(G, blue.but('#5b7690'), closed=True, ref=np.array([0, 9, -1.]))); 
    for j0, j1, m in ((0, max(2, len(G)//5), blue.but('#2f4052', pat='brocade')),): Z = G[j0:j1+1]; c = np.array([0, 0, -1.]); Z2 = (Z - c)*np.array([1.045, 1, 1.045]) + c; h.add(grid(Z2, m, closed=True, ref=np.array([0, 9, -1.]))); h.rimtube(Z2[0], .13, gp); h.rimtube(Z2[-1], .13, gp)
    z = 8.4*1.06 - .8 + .6; h.add(lathe([(0, .5), (.75, .4), (1.05, 0)], jade, seg=18).move(frame([0, 7.9, z], rot('x', 84) @ np.diag([1., 1, 1.3]))))
    for s in (-1, 1): tails(r, h, 'head', [(s*3.2, 5., -9.0), (s*4.4, -2, -11.5), (s*5.0, -13, -13), (s*5.6, -27, -13.5), (s*6.4, -41, -15)], [3.0, 3.6, 4.2, 4.6, 5.0], blue.but('#5b7690'), 'tail' + 'RL'[s > 0], stiff=.04)
    h.brows([(1.25, 1.95), (2.8, 2.45), (4.3, 2.35), (5.4, 1.75)], hair, n=36, L=.85, w=.05, rise=.25, lift=.1)
    moustache(h, hair, 15, 6.6, .75, .95, .075, 1.9, n_pts=9, keep=.25); long_beard(h, t, hair, .235, (.020, .024, .019, .011, .003), n=64, sw=.0030, zoff=.07, sides=False, seed=5, tri=1., tc=3, follow=0., stiff=.12)
    put_head(h, lambda v: (v[:, 1] < 9.0) & ~((v[:, 1] > 1.) & (v[:, 2] < -4)))
zhugeliang.cfg = dict(height=1.88, bulk=.95, hand_b=.94, pose=dict(hip=(0, 1.0, 0), pel=(0, 6, 1), chest=(-1, 8, 0), head=(2, -5, -2), handR=dict(kind='grip', rs=1.05, pos=(-.215, 1.185, .31), axis=(-.30, .95, .02), wref=(.25, 0, 1)), handL=dict(kind='cradle', pos=(.085, 1.055, .25), axis=(-.1, .9, .35), ref=(-.1, .5, -1)), elbR=(-.9, -.8, -.1), elbL=(.9, -.6, -.2), footR=(-.13, .06, -20), footL=(.13, .0, 20)),
  paint=dict(skin='#dab090', ruddy=.22, lip='#a8685c', brow=dict(pts=[(1.2, 1.95), (2.8, 2.45), (4.3, 2.3), (5.4, 1.65)], w=[.20, .28, .24, .08], col='#211915', flow=.35), hairline=([0, 30, 60, 75, 90, 180], [7.0, 6.6, 3.4, -1.6, -2, -5]), hairc='#1d1714', stubble=.10), iris='#2a1810')

# ═════════ 조조
def caocao(r):
    gold, gp = GOLD.but('#c9993c'), GOLDP.but('#d3a344'); blk = M_('#1b1a1f', 'mountain', .82, .34); bl = M_('#18171c', 'scale', .8, .34); crim = M_('#6e0f1a', 'brocade', 0, .5, .8); crs = M_('#7d1220', 'silk', 0, .5, .8); cloth = M_('#1a181d', 'silk', 0, .55, .5); trim = M_('#c0923a', 'brocade', .6, .4, .3, .5); hair = M_('#1a1716', 'hair', 0, .42); skin = M_('#c59a76', 'plain', 0, .52); fur = M_('#1d1a1a', 'fur', 0, .8, .3)
    t = Torso(r, .016); h = Head(r, 'caocao'); sk = Skirt(r, t, hem=.10, flare=.07)
    legs(r, M_('#191619', 'linen', 0, .8), gold, gp, M_('#151214', 'leather', .1, .4)); sk.cloth(crs, -46, 46, off=-.036, f1=.97, fold=.010, nf=10, n=40, seed=2.); sk.cloth(cloth, 20, 340, off=.006, fold=.020, nf=8, trim=trim, rim=gp, seed=.8, n=96)
    for a, b in ((20, 86), (-86, -20), (100, 172), (188, 260)): sk.plate(a, b, .02, .46, blk, gp, off=.030, flare=.006, shape='round', band=gold)
    sk.plate(-16, 16, .03, .62, crim, gp, off=.040, flare=.012, shape='point', band=gold); r.T(t.shell(-.06, .535, blk, .012, m=26, n=60)); tt = Torso(r, .016, .014)
    for x in (-.088, .088): mirror_plate(r, tt, x, .335, .068, gold, gp)
    r.T(t.strip([(0, .49), (0, .30), (0, .09)], [.045, .055, .062], gold, .020)); belt(r, t, M_('#2c1214', 'leather', .1, .4), gp, buckle=gp, bsc=.0124); sash(r, sk, crs, -1, .6, 26, .06)
    for k in 'RL': sleeve(r, k, cloth, fold=.05); pauldron(r, k, bl, gp, 5, r0=.100, beast=(gp, .0125, .35)); bracer(r, k, gold, gp); hand(r, k, skin)
    a_ = np.linspace(np.pi, 3*np.pi, nq(60, 18)); c = np.stack([.140*np.sin(a_), .530 - .035*np.cos(a_), .112*np.cos(a_) + .006], 1); p = tube(c, .040 + .004*np.sin(a_*8), fur, sides=nq(14, 8), caps=False, ry=.030); r.T(p, 'chest')
    cape(r, t, crim, M_('#17141a', 'silk', 0, .6, .5), trim, gp, hem=.05, width=.60, wind=(-.14, .02, -.18), fold=.042, nf=7, clasp=gp, chains=4, top=.49)
    a = Arms(r, r.hm['R_w']); jian(a, STEEL.but('#d7dde4', rough=.15), gp, M_('#191416', 'cord', .1, .5), L=.84, w=.0245, gem=M_('#a01420', 'plain', .1, .08)); tassel(r, r.hm['R_w'] @ frame([0, -.155, 0]), M_('#8e1420', 'hair', 0, .5), .15, 40, .012, 'tas', w=.003, cap=gp); scabbard(r, t, M_('#1c1214', 'leather', .2, .35), gp, 1)
    h.hair(hair, off=.3, widow=.5); h.knot(hair, (0, 11.4, -3.4), 2.3, 2.6, -16); M = frame([0, 11.2, -3.2], rot('x', -14)); n = nq(40, 14); th = np.linspace(-np.pi, np.pi, n, endpoint=False); G = np.array([np.stack([R_*np.sign(np.sin(th))*np.abs(np.sin(th))**.75*.92, np.full(n, y_) + (np.cos(th) > .2)*q*1.0*np.cos(th), R_*np.sign(np.cos(th))*np.abs(np.cos(th))**.75], 1) for q, R_, y_ in ((0, 3.5, -1.2), (.2, 3.3, .2), (.5, 3.2, 1.8), (.8, 3.5, 3.0), (1, 3.7, 3.6))]); h.add(grid(G, gold, closed=True, ref=np.array([0, 1, 0])).move(M)); h.add([ring_tube(G[0], .24, gp, 'head').move(M), ring_tube(G[-1], .22, gp, 'head').move(M)])
    for x in (-2.0, -1.0, 0, 1.0, 2.0): h.add(tube(np.array([[x*.9, -1, 3.55 - abs(x)*.16], [x*.95, 2, 3.45 - abs(x)*.14], [x, 4.4, 3.3 - abs(x)*.15], [x*.9, 5.0, .5], [x*.8, 4.2, -2.4]]), .22, gp, sides=6).move(M))
    h.add(tube(np.array([[-7.2, 1.2, .2], [0, 1.0, .2], [7.2, 1.2, .2]]), [.28, .34, .28], gp, sides=8).move(M)); h.add([beast_mask(gp).move(M @ frame([s*7.2, 1.2, .2], rot('y', s*90), .16)) for s in (-1, 1)]); h.add(lathe([(0, .55), (.55, .45), (.85, 0)], M_('#a01420', 'plain', .1, .08), seg=14).move(M @ frame([0, 1.1, 3.55], rot('x', 90))))
    h.brows([(1.0, 1.35), (2.5, 2.05), (4.1, 2.55), (5.3, 2.35)], hair, n=54, L=.85, w=.055, rise=.4, lift=.14); moustache(h, hair, 26, 2.7, 1.0, .50, .075, 2.3, n_pts=6); jaw_beard(h, hair, 150, 1.9, .085, .12, .30, .6, .06, 4.9, 4.2, 1.75, seed=14)
    put_head(h, lambda v: (v[:, 1] < 9.0) & ~((v[:, 1] > 2.) & (v[:, 2] < -3)))
caocao.cfg = dict(height=1.78, bulk=1.06, hand_b=1.0, pose=dict(hip=(0, .985, 0), pel=(0, 2, 0), chest=(-2, 12, 1), head=(0, 6, 1), handR=dict(kind='grip', rs=1.35, pos=(-.44, 1.06, .20), axis=(-.34, .90, .22), on='weapon', wref=(.5, .3, 1)), handL=dict(kind='point', pos=(.50, 1.475, .47), axis=(-.12, 1, 0), ref=(-.8, 0, .5)), elbR=(-.9, -.5, -.5), elbL=(.6, -1, -.1), footR=(-.19, -.10, -30), footL=(.17, .15, 18)),
  paint=dict(skin='#c99f7b', ruddy=.30, lip='#8f5046', stubble=.72, stubc='#241b19', lidc=[.52, .38, .36], brow=dict(pts=[(.95, 1.3), (2.5, 2.0), (4.1, 2.5), (5.4, 2.25)], w=[.26, .36, .30, .08], col='#191210', flow=.35), hairline=([0, 30, 60, 75, 90, 180], [6.4, 6.2, 3.2, -2, -2.5, -5]), hairc='#1a1513', hl_up=.9), iris='#24130a')

# ═════════ 손권
def sunquan(r):
    gold, gp = GOLD.but('#d8a640'), GOLDP; teal = M_('#0f6a66', 'scale', .62, .34); tc = M_('#0e5a5c', 'brocade', 0, .5, .8); ts = M_('#10605f', 'silk', 0, .5, .8); trim = M_('#cfa040', 'brocade', .6, .4, .3, .5); hair = M_('#3a1710', 'hair', 0, .42); bd = M_('#7a2a16', 'hair', 0, .42); skin = M_('#cf9672', 'plain', 0, .5); red = M_('#8c2018', 'silk', 0, .5, .7)
    t = Torso(r, .012); h = Head(r, 'sunquan'); sk = Skirt(r, t, hem=.10, flare=.07); legs(r, M_('#20302f', 'linen', 0, .8), gold, gp, M_('#17201f', 'leather', .1, .42)); sk.cloth(M_('#d9c9a0', 'silk', 0, .6, .4), -46, 46, off=-.036, f1=.97, fold=.010, nf=10, n=40, seed=2.); sk.cloth(tc, 18, 342, off=.006, fold=.020, nf=8, trim=trim, rim=gp, seed=.2, n=96)
    for a, b in ((20, 86), (-86, -20), (100, 172), (188, 260)): sk.plate(a, b, .02, .48, teal, gp, off=.030, flare=.006, shape='ruyi', band=gold)
    sk.plate(-16, 16, .03, .56, gold, gp, off=.040, flare=.012, shape='point'); r.T(t.shell(-.06, .535, teal, .012, m=26, n=60)); tt = Torso(r, .012, .014)
    r.T(t.strip([(-.62, .47), (-.35, .41), (0, .385), (.35, .41), (.62, .47)], .075, gold, .020)); r.T(t.strip([(0, .36), (0, .24), (0, .09)], [.085, .070, .062], gold, .020))
    for x in (-.090, .090): mirror_plate(r, tt, x, .285, .052, gp, gp)
    belt(r, t, M_('#3a1a12', 'leather', .1, .4), gp, buckle=gp, bsc=.0126); sash(r, sk, red, 1, .64, 26, .065); scabbard(r, t, M_('#10312f', 'leather', .2, .35), gp, 1)
    for k in 'RL': sleeve(r, k, ts, fold=.05); pauldron(r, k, teal, gp, 5, r0=.100, flare=.022, beast=(gp, .0125, .35)); bracer(r, k, gold, gp); hand(r, k, skin)
    collar(r, t, red, trim, .040, .018, .40); cape(r, t, tc.but('#0c4a50'), red.but('#6c1812'), trim, gp, hem=.06, width=.52, wind=(.08, .0, -.12), fold=.036, clasp=gp)
    a = Arms(r, r.hm['R_w']); jian(a, STEEL, gp, M_('#0f3c3a', 'cord', .1, .5), L=.86, w=.0250, down=True, gl=.275, gem=M_('#12a08c', 'plain', .1, .08)); tassel(r, r.hm['R_w'] @ frame([.0, .168, .018]), M_('#0f7a70', 'hair', 0, .5), .17, 40, .012, 'tas', w=.003, cap=gp)
    h.hair(hair, off=.32); h.knot(hair, (0, 11.6, -3.0), 2.3, 2.6, -12); M = frame([0, 9.0, -1.9], rot('x', -10)); n = nq(48, 16); th = np.linspace(-np.pi, np.pi, n, endpoint=False); pk = np.clip(np.cos(th*3), 0, 1)**1.5*np.where(np.abs(th) < 1.6, 1, .35)*(1 + .6*np.exp(-(th/.4)**2)); G = np.array([np.stack([R_*np.sin(th), y_ + q*q*pk*3.6, R_*np.cos(th)*1.08], 1) for q, R_, y_ in ((0, 6.5, -.6), (.2, 6.3, .5), (.5, 6.2, 2.2), (.8, 6.3, 3.6), (1, 6.5, 4.4))]); h.add(grid(G, gold, closed=True, ref=np.array([0, 1, 0])).move(M)); h.add([ring_tube(G[0], .30, gp, 'head').move(M), ring_tube(G[-1], .22, gp, 'head').move(M)])
    for an, sc in ((0, 1.), (42, .7), (-42, .7), (84, .6), (-84, .6)): q = np.radians(an); h.add(lathe([(0, .8*sc), (.8*sc, .65*sc), (1.2*sc, 0)], M_('#12a08c', 'plain', .1, .08), seg=16).move(M @ frame([6.25*np.sin(q), 2.2, 6.25*np.cos(q)*1.08], rot('y', an) @ rot('x', 90))))
    h.add(tube(np.array([[-9.5, 2.6, -1.], [0, 2.4, -1.], [9.5, 2.6, -1.]]), [.22, .3, .22], gp, sides=8).move(M))
    h.brows([(1.0, 1.45), (2.6, 2.3), (4.4, 2.95), (5.7, 2.75)], bd.but('#4a1c10'), n=84, L=1.05, w=.065, rise=.5, lift=.16); moustache(h, bd, 34, 4.2, 1.15, .45, .095, 2.7, n_pts=7); jaw_beard(h, bd, 260, 3.3, .105, .25, .45, .55, .10, 5.9, 6.6, 1.55, seed=17)
    put_head(h, lambda v: (v[:, 1] < 9.0) & ~((v[:, 1] > 2.) & (v[:, 2] < -3)))
sunquan.cfg = dict(height=1.84, bulk=1.10, hand_b=1.04, pose=dict(hip=(0, .975, -.01), pel=(0, 0, 0), chest=(-1, 0, 0), head=(1, 0, 0), handR=dict(kind='grip', rs=1.35, pos=(0, 1.015, .362), axis=(0, 1, 0), on='weapon'), handL=dict(kind='grip', rs=1.35, pos=(0, 1.108, .362), axis=(0, 1, 0), on='weapon'), elbR=(-1, -.5, -.1), elbL=(1, -.5, -.1), footR=(-.22, .02, -30), footL=(.22, .02, 30)),
  paint=dict(skin='#d29a76', ruddy=.5, lip='#a05a4c', stubble=.75, stubc='#4a1d12', brow=dict(pts=[(.95, 1.4), (2.6, 2.25), (4.4, 2.9), (5.8, 2.65)], w=[.32, .42, .36, .10], col='#3c170e', flow=.4), hairline=([0, 30, 60, 75, 90, 180], [6.5, 6.2, 3.2, -2.4, -2.5, -5]), hairc='#35150f', hl_up=.9), iris='#3f7f66')

# ═════════ 주유
def zhouyu(r):
    sil = M_('#9fbdd2', 'scale', .86, .28); sp = M_('#d3dde8', 'plain', .95, .22); se = M_('#c4d3e0', 'emboss', .93, .28); blue = M_('#2b5d86', 'brocade', 0, .5, .8); bs = M_('#35709c', 'silk', 0, .5, .9); navy = M_('#15283f', 'silk', 0, .55, .6); trim = M_('#a9c4d8', 'brocade', .5, .4, .4, .5); hair = M_('#100d0d', 'hair', 0, .38); skin = M_('#e5bfa4', 'plain', 0, .48); red = M_('#a32a1c', 'silk', 0, .5, .8); gp = GOLDP.but('#d2ad62')
    t = Torso(r, 0); h = Head(r, 'zhouyu'); sk = Skirt(r, t, hem=.12, flare=.07, rl=.105); legs(r, M_('#1b2a3c', 'linen', 0, .8), se, sp, M_('#16212e', 'leather', .1, .42)); sk.cloth(M_('#dfe7ee', 'silk', 0, .6, .5), -46, 46, off=-.036, f1=.97, fold=.010, nf=10, n=40, seed=2.); sk.cloth(blue, 20, 340, off=.006, fold=.024, nf=8, trim=trim, rim=sp, seed=.6, n=96)
    for a, b in ((20, 84), (-84, -20), (100, 170), (190, 260)): sk.plate(a, b, .02, .46, sil, sp, off=.026, flare=.004, shape='point', band=se)
    sk.plate(-13, 13, .03, .58, bs, sp, off=.036, flare=.010, shape='point', band=se); r.T(t.shell(-.06, .535, sil, .010, m=26, n=60)); tt = Torso(r, 0, .012)
    r.T(t.strip([(-.75, .455), (-.4, .375), (0, .335), (.4, .375), (.75, .455)], [.05, .075, .095, .075, .05], se, .018)); r.T(t.strip([(0, .31), (0, .2), (0, .09)], [.05, .045, .05], se, .018)); mirror_plate(r, Torso(r, 0, .018), 0, .345, .040, bs.but('#3b82b8', pat='plain', metal=.3, rough=.1), sp)
    belt(r, t, navy.but(pat='leather'), sp, buckle=sp, bsc=.0104); sash(r, sk, red, -1, .70, 26, .055); sash(r, sk, red, -1, .58, 32, .05, 2); scabbard(r, t, M_('#1a2c44', 'leather', .2, .3), sp, 1)
    for k in 'RL': sleeve(r, k, navy.but('#1c3550'), fold=.05); pauldron(r, k, sil, sp, 4, r0=.092, L=.16, flare=.020, beast=(sp, .0095, .3)); bracer(r, k, se, sp); hand(r, k, skin)
    collar(r, t, M_('#dfe7ee', 'silk', 0, .6, .5), trim, .036, .016, .44); cape(r, t, bs, navy, trim, sp, hem=.07, width=.54, wind=(-.22, .06, -.24), fold=.042, clasp=sp, chains=4)
    a = Arms(r, r.hm['R_w']); jian(a, STEEL.but('#dfe7f0', rough=.14), sp, M_('#16304c', 'cord', .1, .5), L=.82, w=.0210, gem=M_('#2f7fc0', 'plain', .1, .08), wing=.055); tassel(r, r.hm['R_w'] @ frame([0, -.155, 0]), M_('#b0301e', 'hair', 0, .5), .16, 40, .012, 'tas', w=.003, cap=sp); r.flame = torch(r, r.hm['L_w'], M_('#3a2317', 'wood', .05, .5), M_('#3a3c42', 'hammered', .85, .4), M_('#2a1a10', 'linen', 0, .9), 'handL')
    h.hair(hair, rim=([0, 12, 28, 46, 60, 74, 84, 98, 135, 180], [7.0, 7.6, 7.5, 5.6, 3.4, -2.8, -.8, -2.4, -6.0, -8.0]), off=.42, vol=.55); h.knot(hair, (0, 11.8, -3.0), 2.0, 2.4, -12); M = frame([0, 11.8, -2.9], rot('x', -12)); n = nq(36, 14); th = np.linspace(-np.pi, np.pi, n, endpoint=False); pk = np.clip(np.cos(th), 0, 1)**4; G = np.array([np.stack([R_*np.sin(th), y_ + q*q*pk*2.8, R_*np.cos(th)], 1) for q, R_, y_ in ((0, 2.9, -1.1), (.3, 2.65, .1), (.7, 2.6, 1.6), (1, 2.9, 2.6))]); h.add(grid(G, se, closed=True, ref=np.array([0, 1, 0])).move(M)); h.add([ring_tube(G[0], .2, sp, 'head').move(M), ring_tube(G[-1], .16, sp, 'head').move(M)]); h.add(tube(np.array([[-6.4, .9, 0], [0, .7, 0], [6.4, .9, 0]]), [.16, .24, .16], sp, sides=8).move(M)); h.add(lathe([(0, .55), (.5, .45), (.8, 0)], M_('#2f7fc0', 'plain', .1, .06), seg=14).move(M @ frame([0, 1.0, 2.75], rot('x', 90))))
    for i, x in enumerate((-5.6, -3.0, 0, 3.0, 5.6)):   # 등으로 흘러내린 머리
        e = abs(x)/5.6; tails(r, h, 'head', [(x*.9, 3 - e, -8.9 + e*2.6), (x*1.15, -4, -10.6 + e*2.2), (x*1.3, -13, -12.0 + e*2.5), (x*1.25, -25, -12.5 + e*2), (x*1.0, -40 + e*6, -14.5 + e)], [4.2, 4.8, 4.6, 3.6, .5], hair, f'lock{i}', stiff=.07, wind=1.0, bow=.28, n=12)
    for s in (-1, 1): P = h.paths(h.roots(np.stack([s*np.linspace(6.3, 6.9, nt(14, 5)), np.linspace(3.4, .2, nt(14, 5))], 1)), np.tile([s*.45, -.6, .5], (nt(14, 5), 1)), 19., n=12, grav=.9, seed=7 + s, keep=.45); h.add(cards(P, .13/Q.q**.3, hair, 'head', sides=3))
    for s in (-1, 1): tails(r, h, 'head', [(s*2.6, 11.5, -5.6), (s*5.6, 6, -11), (s*7.0, -4, -15), (s*8.2, -18, -17), (s*9.4, -32, -20)], [1.6, 2.2, 2.6, 2.8, 3.0], red, 'rib' + 'RL'[s > 0], stiff=.04, wind=1.6)
    h.brows([(1.3, 1.85), (2.8, 2.45), (4.4, 2.75), (5.6, 2.35)], hair, n=40, L=.75, w=.045, rise=.35, lift=.08)
    put_head(h, lambda v: (v[:, 1] < 9.0) & ~((v[:, 1] > 2.) & (v[:, 2] < -3)))
zhouyu.cfg = dict(height=1.86, bulk=.98, hand_b=.95, pose=dict(hip=(.015, .985, 0), pel=(0, -6, -2), chest=(-4, -8, 2), head=(-1, 6, -3), handR=dict(kind='grip', rs=1.35, pos=(-.40, 1.50, .24), axis=(-.20, .97, -.05), on='weapon', wref=(.3, 0, 1)), handL=dict(kind='grip', rs=1.5, pos=(.40, 1.17, .32), axis=(.14, .98, .10), on='free'), elbR=(-.8, -.9, -.1), elbL=(.8, -.9, -.2), footR=(-.15, -.07, -28), footL=(.17, .11, 16)),
  paint=dict(skin='#e8c3a8', ruddy=.34, lip='#bd6a60', brow=dict(pts=[(1.25, 1.8), (2.8, 2.45), (4.4, 2.75), (5.7, 2.25)], w=[.20, .28, .24, .05], col='#17100e', flow=.3), hairline=([0, 30, 60, 75, 90, 180], [6.5, 6.5, 3.6, -2.6, -2.5, -5]), hairc='#130f0e', hl_up=.9), iris='#3b2412')


# ═════════ 유비
def liubei(r):
    gold, gp = GOLD.but('#c79a4a'), GOLDP.but('#cfa452'); arm = M_('#8a7342', 'lamellar', .78, .42); cl = M_('#c9b27a', 'silk', 0, .55, .6); ol = M_('#5f6236', 'brocade', 0, .55, .6); ols = M_('#575a33', 'silk', 0, .58, .6); wh = M_('#e6dcc4', 'silk', 0, .6, .5); trim = M_('#b08d48', 'brocade', .45, .45, .3, .5); hair = M_('#191412', 'hair', 0, .42); skin = M_('#d4a482', 'plain', 0, .5); lea = M_('#5a3a22', 'leather', 0, .5)
    t = Torso(r, .0); h = Head(r, 'liubei'); sk = Skirt(r, t, hem=.14, flare=.06); legs(r, M_('#4a4230', 'linen', 0, .8), lea, gp, M_('#2c2018', 'leather', 0, .5))
    sk.cloth(wh, -46, 46, off=-.036, f1=.97, fold=.010, nf=10, n=40, seed=2.); sk.cloth(ol, 20, 340, off=.006, fold=.020, nf=8, trim=trim, rim=gp, seed=.5, n=96)
    for a, b in ((22, 84), (-84, -22), (102, 168), (192, 258)): sk.plate(a, b, .02, .40, arm, gp, off=.026, flare=.002, shape='flat')
    r.T(t.shell(-.06, .535, arm, .010, m=26, n=60)); r.T(t.strip([(0, .49), (0, .30), (0, .09)], [.040, .046, .05], lea, .016)); tt = Torso(r, 0, .012)
    for x in (-.086, .086): mirror_plate(r, tt, x, .335, .054, gp.but(pat='hammered'), gp)
    belt(r, t, lea, gp, buckle=gp, bsc=.0096); sash(r, sk, cl, -1, .66, 25, .055); scabbard(r, t, lea.but('#3c2617'), gp, 1); scabbard(r, t, lea.but('#3c2617'), gp, -1)
    for k in 'RL': sleeve(r, k, ols, fold=.055); pauldron(r, k, arm, gp, 4, r0=.092, L=.16, flare=.012); bracer(r, k, lea, gp); hand(r, k, skin)
    collar(r, t, wh, trim, .044, .016, .34); cape(r, t, cl.but('#b39a5e'), ols, trim, gp, hem=.14, width=.46, wind=(-.06, .0, -.12), fold=.034)
    for k, nm in (('R', 'weapon'), ('L', 'weapon2')):
        a = Arms(r, r.hm[k + '_w'], nm); jian(a, STEEL, gp, M_('#4a2f1a', 'cord', .1, .55), L=.80, w=.0225, wing=.050, gem=M_('#c9a24a', 'plain', .2, .1)); tassel(r, r.hm[k + '_w'] @ frame([0, -.155, 0]), M_('#b8872e', 'hair', 0, .55), .12, 30, .010, 'tas' + k, nm, w=.0028, cap=gp)
    h.hair(hair, off=.30); h.knot(hair, (0, 11.4, -3.0), 2.1, 2.5, -14); M = frame([0, 11.4, -3.0], rot('x', -12)); n = nq(36, 14); th = np.linspace(-np.pi, np.pi, n, endpoint=False); G = np.array([np.stack([R_*np.sin(th), np.full(n, y_) + q*q*.9*np.clip(np.cos(th), 0, 1)**3, R_*np.cos(th)], 1) for q, R_, y_ in ((0, 2.9, -1.1), (.3, 2.7, .1), (.7, 2.75, 1.5), (1, 3.0, 2.3))]); h.add(grid(G, gold, closed=True, ref=np.array([0, 1, 0])).move(M)); h.add([ring_tube(G[0], .2, gp, 'head').move(M), ring_tube(G[-1], .16, gp, 'head').move(M)]); h.add(tube(np.array([[-6.2, .8, 0], [0, .6, 0], [6.2, .8, 0]]), [.18, .24, .18], gp, sides=8).move(M))
    for s in (-1, 1): tails(r, h, 'head', [(s*2.4, 11.2, -5.6), (s*4.6, 6, -10), (s*5.6, -3, -13), (s*6.2, -14, -14.5)], [1.5, 2.0, 2.3, 2.6], cl, 'rib' + 'RL'[s > 0], stiff=.05)
    h.brows([(1.2, 1.8), (2.8, 2.35), (4.3, 2.35), (5.5, 1.85)], hair, n=46, L=.85, w=.052, rise=.3, lift=.1); moustache(h, hair, 18, 3.6, .9, .75, .070, 2.1, n_pts=7); jaw_beard(h, hair, 90, 2.0, .075, .08, .25, .6, .05, 2.6, 1.4, 2.2, seed=19)
    put_head(h, lambda v: (v[:, 1] < 9.0) & ~((v[:, 1] > 2.) & (v[:, 2] < -3)))
liubei.cfg = dict(height=1.84, bulk=1.0, hand_b=1.0, pose=dict(hip=(0, .99, 0), pel=(0, 4, 0), chest=(-1, 4, 0), head=(2, -4, 0), handR=dict(kind='grip', rs=1.35, pos=(-.42, 1.06, .24), axis=(-.34, .88, .34), on='weapon', wref=(.5, .3, 1)), handL=dict(kind='grip', rs=1.35, pos=(.42, 1.04, .24), axis=(.34, .88, .34), on='weapon2', wref=(-.5, .3, 1)), elbR=(-.9, -.5, -.5), elbL=(.9, -.5, -.5), footR=(-.16, -.05, -26), footL=(.16, .08, 20)),
  paint=dict(skin='#d8a986', ruddy=.34, lip='#a8645a', stubble=.42, stubc='#2a201c', brow=dict(pts=[(1.15, 1.75), (2.8, 2.35), (4.3, 2.3), (5.5, 1.75)], w=[.24, .32, .28, .08], col='#1b1310', flow=.35), hairline=([0, 30, 60, 75, 90, 180], [6.5, 6.2, 3.2, -2, -2.5, -5]), hairc='#1a1411', hl_up=.9), iris='#321c10')

ALL = dict(guanyu=guanyu, zhangfei=zhangfei, zhaoyun=zhaoyun, zhugeliang=zhugeliang, caocao=caocao, lvbu=lvbu, sunquan=sunquan, zhouyu=zhouyu, liubei=liubei)
# ───────── 말을 탄 자세(삼영전여포). 안장은 골반 아래, 발은 등자에 둔다
def ride(name, **pose):
    f = ALL[name]; g = lambda r: f(r); base = dict(f.cfg['pose']); base.update(hip=(0, 1.0, 0), pel=(-4, 0, 0), footR=(-.345, .10, -16, .30), footL=(.345, .10, 16, .30)); base.update(pose); g.cfg = dict(f.cfg, pose=base, ride=True); ALL[name + '_ride'] = g
two = lambda p, ax, gap, rs=1.6: dict(handR=dict(kind='grip', rs=rs, pos=p, axis=ax, on='weapon'), handL=dict(kind='grip', rs=rs, pos=tuple(np.array(p) + unit(ax)*gap), axis=ax, on='weapon'))
ride('lvbu', chest=(4, -4, 0), head=(3, 2, 0), **two((-.34, 1.16, .26), (.52, .46, .34), .56, 1.65), elbR=(-.9, -.4, -.4), elbL=(.9, -.6, -.1))
ride('guanyu', chest=(3, 4, 0), head=(2, -2, 0), **two((-.34, 1.12, .28), (.46, .58, .26), .54), elbR=(-.9, -.4, -.4), elbL=(.9, -.6, -.1))
ride('zhangfei', pel=(8, 0, 0), chest=(20, 4, 0), head=(4, -2, 0), **two((-.30, 1.06, .18), (.56, .16, .62), .46, 1.65), elbR=(-.9, .0, -.6), elbL=(.9, -.6, 0))
ride('liubei', chest=(6, 0, 0), head=(2, 0, 0), handR=dict(kind='grip', rs=1.35, pos=(-.42, 1.14, .30), axis=(-.30, .78, .52), on='weapon', wref=(1, .2, .3)), handL=dict(kind='grip', rs=1.35, pos=(.42, 1.14, .30), axis=(.30, .78, .52), on='weapon2', wref=(-1, .2, .3)))

# ───────── 병사(군중용). 단순한 찰갑과 전포, 창
def soldier(r):
    arm = M_('#6a5f50', 'lamellar', .55, .5); cl = M_('#ffffff', 'linen', 0, .8); dk = M_('#2b2420', 'leather', 0, .6); skin = M_('#b98868', 'plain', 0, .6)
    t = Torso(r, 0); h = Head(r, 'zhaoyun'); sk = Skirt(r, t, hem=.42, flare=.05); legs(r, dk, None, None, dk); sk.cloth(cl, off=.0, fold=.012, nf=7, n=40, m=8, seed=1.)
    r.T(t.shell(-.04, .53, arm, .012, m=10, n=28)); belt(r, t, dk, dk)
    for k in 'RL': sleeve(r, k, cl, fold=.03); pauldron(r, k, arm, dk, 2, r0=.090, L=.14, dome=True); hand(r, k, skin)
    G, _, _ = h.wrap(([0, 40, 62, 84, 110, 180], [4.8, 4.4, .0, -3.5, -5, -7]), (0, 1, -.2), .9, 8, 24); h.add(grid(G, M_('#4b4a4c', 'hammered', .8, .5), closed=True, ref=h.O)); h.add(lathe([(.5, 12.4), (.35, 15), (0, 17.5)], M_('#4b4a4c', 'hammered', .8, .5), seg=8))
    a = Arms(r, r.hm['R_w']); a.shaft(-1.10, 1.20, .016, M_('#4a3220', 'wood', 0, .6), dk); spear(a, 1.22, STEEL, M_('#55504a', 'plain', .7, .5), .24, .026, False)
    put_head(h, lambda v: (v[:, 1] < 6.) & (v[:, 2] > -3))
soldier.cfg = dict(height=1.72, bulk=1., hand_b=1., pose=dict(hip=(0, 1.0, 0), pel=(0, 0, 0), chest=(0, 0, 0), head=(0, 0, 0), handR=dict(kind='grip', rs=1.5, pos=(-.34, 1.10, .22), axis=(0, 1, 0)), handL=dict(kind='cradle', pos=(.26, .92, .10), axis=(0, .5, 1), ref=(-1, 0, 0)), elbR=(-.6, -.8, -.4), elbL=(.7, -.5, -.5), footR=(-.12, 0, -18), footL=(.12, .04, 18)), paint=zhaoyun.cfg['paint'], iris='#201008')
