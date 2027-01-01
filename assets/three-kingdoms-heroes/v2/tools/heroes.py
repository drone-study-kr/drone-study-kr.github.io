"""개선판 인물: 여포, 관우, 장비. 복식과 무기의 꼴은 원본을 따르고 얼굴, 털, 속깃을 새로 만든다."""
import numpy as np
import v1
from kit import *
from body import *
from headgear import *
import face as FC
from paints import PAINT

def M_(c, pat='plain', metal=0., rough=.6, sheen=0., tile=1.): return Mat(c, metal, rough, pat, sheen, tile)
GOLD = M_('#c2934a', 'emboss', .95, .32); GOLDP = M_('#cfa258', 'plain', .95, .27); STEEL = M_('#c9d0d8', 'blade', .96, .22); IRON = M_('#3a3c42', 'hammered', .85, .46); BLACKCLOTH = M_('#17161a', 'linen', 0, .85); LACQ = M_('#1b1412', 'wood', .05, .28)
def put_head(h, cut): h.r.headcut = cut; h.r.face = h

def guanyu(r):
    green = M_('#245443', 'brocade', .0, .50, .8); greend = M_('#1b4536', 'silk', 0, .55, .7); gold, gp = GOLD, GOLDP; arm = M_('#c08a34', 'scale', .88, .36); trim = M_('#c99a3c', 'brocade', .55, .42, .3, .5); hair = M_('#15110f', 'hair', .0, .42); skin = M_('#a3634f', 'plain', 0, .64); red = M_('#8e1f1c', 'silk', 0, .5, .6)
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
    collar(r, t, greend, trim, .045, .016, .30); scarf(r, M_('#2b5f4c', 'silk', 0, .55, .6), turns=1, rad=.016, R=.080)
    cape(r, t, green.but('#1b5233'), greend.but('#8e2a20'), trim, gp, hem=.10, width=.46, clasp=gp)
    hand(r, 'R', skin); hand(r, 'L', skin)
    a = Arms(r, r.hm['R_w']); a.shaft(-1.14, .78, .0172, M_('#123a2a', 'wood', .1, .28), gp, ((-.52, -.47), (-.20, -.17), (.20, .23), (.50, .55))); a.butt(-1.07, .0172, gp); glaive(a, .80, STEEL, gp, M_('#2f8f6a', 'plain', .3, .25), M_('#2aa27c', 'scale', .75, .30, 0, .35)); tassel(r, r.hm['R_w'] @ frame([-.030, .735, 0]), M_('#b0201c', 'hair', 0, .55), .20, 60, .022, 'tas', cap=gp)
    # 녹색 두건과 금장식
    h.hair(hair, off=.28); G, tt, th = h.wrap(([0, 30, 60, 90, 130, 180], [5.3, 5.0, 3.8, 2.2, -.6, -2.4]), (0, 1, -.55), lambda q, a: .75 + .9*np.sin(np.pi*np.clip(q, 0, 1)*.9) + .22*np.sin(np.radians(a)*6 + q*5)*np.sin(np.pi*q), 14, 56); h.add(grid(G, green.but('#28604c', pat='silk'), closed=True, ref=h.O))
    G2, _, _ = h.wrap(([0, 30, 60, 90, 130, 180], [5.3, 5.0, 3.8, 2.2, -.6, -2.4]), (0, 1, -.55), lambda q, a: 1.25 + 1.1*q, 10, 56, t1=.24); h.add(grid(G2, gold, closed=True, ref=h.O)); h.rimtube(G2[0], .22, gp); h.rimtube(G2[-1], .20, gp)
    z = h.front(0, 6.6) + 1.3; h.add(beast_mask(gp).move(frame([0, 7.3, z], rot('x', -12), .46))); h.add(lathe([(0, .55), (.5, .45), (.85, .0)], M_('#b3261e', 'plain', .1, .15), seg=16).move(frame([0, 10.1, z - .55], rot('x', 78))))
    hump = lathe([(0, 3.4), (2.2, 3.0), (3.5, 1.5), (3.7, -.2), (3.2, -1.6)], green.but('#28604c', pat='silk'), seg=nq(26, 10)); hump.P[:, 0] *= 1.25; h.add(hump.move(frame([0, 11.0, -4.2], rot('x', -32))))
    for s in (-1, 1): tails(r, h, 'head', [(s*5.2, 4., -7.6), (s*6.6, -2, -10.2), (s*7.2, -11, -12), (s*7.8, -22, -12.5), (s*8.5, -33, -14)], [3.4, 4.6, 5.4, 6.2, 6.6], green.but('#2a6450', pat='silk'), 'tail' + 'RL'[s > 0], rim=gp)
    HC = '#1b1512'; gorget(r, h, t, M_('#d8ccb4', 'linen', 0, .75, .2), trim, y0=.45)
    h.rimhair(([0, 30, 60, 75, 90, 180], [6.0, 5.6, 3.4, -1.7, -1.5, -4]), HC, 60, 1.5)
    h.brows([(1.0, 1.50), (2.6, 2.32), (4.2, 3.02), (5.8, 3.45)], '#241b17', n=86, L=1.55, w=.40, th=.30, rise=.45, flare=.25); h.lashes()
    long_beard2(h, t, HC, hair, .56, zoff=.060); tash(h, HC, (12, 22, 10), L=13.5, out=.50, droop=1.15, w=(.95, .55, .5), x1=2.3, lift=.34, keep=.35, pts=11)
    put_head(h, lambda v: (v[:, 1] < 7.0) & ~((v[:, 1] > 1.) & (v[:, 2] < -4)))
guanyu.cfg = dict(height=1.98, bulk=1.10, hand_b=1.05, pose=dict(hip=(0, 1.0, 0), pel=(0, -4, 0), chest=(-3, 5, 0), head=(3, -2, 0), handR=dict(kind='grip', rs=1.6, pos=(-.47, 1.14, .20), axis=(0, 1, 0)), handL=dict(kind='cradle', pos=(.085, 1.215, .285), axis=(-.35, .93, .1), ref=(-.2, .35, -1)), elbR=(-.7, -.6, -.35), elbL=(.8, -.7, .1), footR=(-.17, .03, -26), footL=(.17, .05, 24)),
 **PAINT['guanyu'])

def zhangfei(r):
    iron = M_('#2c2e35', 'lamellar', .88, .40); ironp = M_('#3b3e46', 'hammered', .9, .38); br = M_('#a8702e', 'emboss', .92, .36); brp = M_('#b87c34', 'plain', .92, .32); cloth = M_('#23262f', 'linen', 0, .8, .2); mar = M_('#6a1c18', 'silk', 0, .55, .6); hair = M_('#120e0d', 'hair', 0, .5); skin = M_('#a07454', 'plain', 0, .62); fur = M_('#b8722c', 'fur', 0, .85, .3); trim = M_('#7c5526', 'brocade', .5, .45, .2, .5)
    t = Torso(r, .050); h = Head(r, 'zhangfei'); sk = Skirt(r, t, hem=.30, flare=.06, rl=.125)
    legs(r, M_('#2a211c', 'linen', 0, .85), ironp, brp, M_('#241a14', 'leather', 0, .5))
    sk.cloth(mar.but('#4c1714'), -46, 46, f1=.97, off=-.036, fold=.010, nf=10, n=40, seed=2.); sk.cloth(cloth, 20, 340, off=.006, fold=.018, nf=8, trim=trim, rim=brp, seed=.9, n=96, hemwave=.05)
    for a, b in ((18, 88), (-88, -18), (100, 172), (188, 260)): sk.plate(a, b, .02, .60, iron, brp, off=.030, flare=.006, shape='flat', band=br if abs(a) < 90 else None)
    r.T(t.shell(-.06, .535, iron, .012, m=26, n=60)); tt = Torso(r, .05, .014)
    for x in (-.100, .100): mirror_plate(r, tt, x, .345, .078, ironp, brp)
    r.T(t.strip([(0, .49), (0, .30), (0, .17)], [.05, .06, .05], br, .020)); belt(r, t, M_('#3b2417', 'leather', 0, .5), brp, y0=-.01, y1=.08, buckle=brp, bsc=.0165); sash(r, sk, mar, 1, .70, 30, .08); sash(r, sk, mar, 1, .55, 38, .07, 3)
    for k in 'RL': sleeve(r, k, cloth, fold=.06, rad=([0, .12, .3, .5, .7, .9, 1.], [.088, .088, .078, .070, .064, .054, .046])); pauldron(r, k, iron, brp, 4, r0=.106, L=.17, beast=(br, .0155, .45)); bracer(r, k, ironp, brp, sc=1.06); hand(r, k, skin)
    # 호피 목도리
    a_ = np.linspace(np.pi, 3*np.pi, nq(60, 18)); c = np.stack([.128*r.bulk*np.sin(a_), .548 - .040*np.cos(a_) + .010*np.sin(a_*5), .104*np.cos(a_) + .008], 1); p = tube(c, .050 + .006*np.sin(a_*9), fur, sides=nq(16, 8), caps=False, ry=.034); ang = np.repeat(a_, nq(16, 8)+1); st = sstep(.35, .62, np.abs(((ang*26/6.283 + .25*np.sin(np.tile(np.arange(nq(16, 8)+1), len(a_))*1.1)) % 1) - .5)*2); p.C = p.C*st[:, None] + srgb('#15100d')*(1-st[:, None]); r.T(p, 'chest')
    cape(r, t, mar.but('#3a1512', pat='linen', sheen=.2), None, None, None, hem=.34, width=.44, wind=(-.06, .04, -.16), fold=.036, top=.46)
    a = Arms(r, r.hm['R_w']); a.shaft(-.70, 1.06, .0178, M_('#2a1510', 'wood', .1, .3), brp, ((-.34, -.30), (.28, .32), (.72, .78))); a.butt(-.66, .0178, brp); snake(a, 1.10, STEEL, brp); tassel(r, r.hm['R_w'] @ frame([0, 1.00, 0]), M_('#a31d18', 'hair', 0, .55), .20, 64, .024, 'tas', cap=brp)
    HC = '#171210'; H0 = h.hair(hair, rim=([0, 25, 45, 60, 74, 84, 98, 135, 180], [6.1, 5.7, 4.4, 1.9, -3.0, -2.0, -3.4, -7.0, -9.0]), off=.25, vol=.45); h.scalp(H0, HC, (110, 90), (1.5, 1.0)); h.rimhair(([0, 30, 60, 75, 90, 180], [5.9, 5.4, 3.0, -2.6, -2.6, -5]), HC, 110, 2.1, up=.8)
    M = h.knot(hair, (0, 12.0, -2.8), 2.1, 2.6, -10, M_('#8a2a20', 'cord', 0, .7)); K = 150; R = np.random.default_rng(4); th = R.uniform(-np.pi, np.pi, K); d = unit(np.stack([np.sin(th)*.75, .75 + .5*R.uniform(0, 1, K), np.cos(th)*.75 - .25], 1)); h.groom(np.array([0, 13.3, -3.1]) + d*[1.5, 1.2, 1.5], d, R.uniform(3.2, 6.0, K), HC, (26, 40, 26), (1.3, .8, .6), 7, .9, .16, .2, .2, np.array([0, 12.5, -3.]), 9, (.4, .2))
    K = 160; th = R.uniform(-np.pi, np.pi, K); ph = R.uniform(-.25, .9, K); d = unit(np.stack([np.sin(th)*np.cos(ph), np.sin(ph), np.cos(th)*np.cos(ph)*.6 - .5], 1)); rt = h.O + d*(ray(h.f, h.O, d) + .25)[:, None]; kp = (rt[:, 2] < 2.5) & ((rt[:, 1] > 1) | (rt[:, 2] < -3)); h.groom(rt[kp], d[kp]*.8 + [0, -.1, -.6], R.uniform(2.5, 5.5, kp.sum()), HC, (0, 30, 34), (1., .7, .6), 7, .55, .2, .25, .2, None, 6, (.6, .2))
    G, _, _ = h.wrap(([0, 30, 60, 90, 130, 180], [5.6, 5.3, 4.0, 2.6, 1.0, .2]), (0, 1, -.35), 1.45, 9, 56, t1=.24); h.add(grid(G, ironp, closed=True, ref=h.O)); h.rimtube(G[0], .2, brp); h.rimtube(G[-1], .2, brp); z = h.front(0, 6.6) + 1.15; h.add(beast_mask(brp).move(frame([0, 7.2, z], rot('x', -14), .44)))
    gorget(r, h, t, M_('#8a5a42', 'linen', 0, .8, .2), M_('#4b2a1e', 'silk', 0, .6), y0=.44); h.brows([(.75, 1.05), (2.4, 1.95), (4.3, 3.05), (6.1, 3.45)], '#241b17', n=120, L=1.75, w=.52, th=.44, rise=.9, lift=.34, flare=.45); h.lashes()
    jawbeard(h, HC, (64, 120, 60), L=6.2, chinL=1.30, out=.55, spread=.42, grav=.62, curl=.17, hi=2.1, springs=dict(stiff=.16, drag=.26, grav=.35, wind=.8)); tash(h, HC, (16, 30, 18), L=5.6, out=1.1, droop=.75, w=(1.0, .62, .55), x1=2.6, lift=.38, up=.18, pts=8, thick=.45)
    put_head(h, lambda v: (v[:, 1] < 7.2) & ~((v[:, 1] > 1.) & (v[:, 2] < -4)))
zhangfei.cfg = dict(height=1.90, bulk=1.26, hand_b=1.16, head_s=1.02, pose=dict(hip=(0, .955, 0), pel=(0, -8, 0), chest=(4, 6, 3), head=(-3, -2, -2), handR=dict(kind='grip', rs=1.65, pos=(-.30, .97, .33), axis=(.47, .50, .04)), handL=dict(kind='grip', rs=1.65, pos=(.092, 1.387, .363), axis=(.47, .50, .04)), elbR=(-.8, -.3, -.5), elbL=(.9, -.7, -.1), footR=(-.30, -.04, -38), footL=(.30, .10, 34)),
 **PAINT['zhangfei'])

def lvbu(r):
    gold, gp = GOLD.but('#c9973f'), GOLDP.but('#d6a84e'); arm = M_('#7a231d', 'mountain', .78, .36); blk = M_('#1d1a1c', 'scale', .8, .36); red = M_('#8f1f17', 'silk', 0, .5, .8); cloth = M_('#1c171b', 'silk', 0, .55, .5); trim = M_('#d09a34', 'brocade', .6, .4, .3, .5); hair = M_('#120e0e', 'hair', 0, .42); skin = M_('#c4957a', 'plain', 0, .62)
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
    G2, _, _ = h.wrap(([0, 20, 40, 56, 180], [4.7, 5.5, 5.0, 4.2, 3.4]), (0, 1, -.18), lambda q, a: 1.75 + 1.0*q + 1.5*np.clip((np.abs(a) - 75)/50, 0, 1), 7, 60, t1=.26); G2 = h.over(G2, G, .42); h.add(grid(G2, gold, closed=True, ref=h.O)); h.rimtube(G2[0], .2, gp); h.rimtube(G2[-1], .22, gp)
    z = h.front(0, 6.4) + 2.2
    for i, (x, w, H_) in enumerate(((0, 1.5, 9.5), (-2.9, 1.15, 7.2), (2.9, 1.15, 7.2), (-5.4, .9, 5.2), (5.4, .9, 5.2))): u = np.linspace(0, 1, nq(12, 5)); b0 = np.array([x, 6.4, z - .11*x*x]); c = b0 + np.stack([x*.16*u, H_*u, -1.6*u + .0*u], 1); ww = smooth_prof(u, [0, .35, .8, 1], [.6, 1, .5, .02])*w; h.add(blade(c - np.array([1., 0, 0])*ww[:, None], c + np.array([1., 0, 0])*ww[:, None], .32*(1-u) + .04, gp))
    h.add(beast_mask(gold).move(frame([0, 6.7, z + .35], rot('x', -10), .42))); h.add(lathe([(0, .6), (.5, .5), (.8, 0)], M_('#c01512', 'plain', .1, .08), seg=14).move(frame([0, 11.2, z - .5], rot('x', 80))))
    h.add(lathe([(2.4, 10.8), (1.9, 11.8), (1.0, 12.8), (.9, 14.0), (1.5, 14.6), (.9, 15.8), (0, 16.6)], gp, seg=nq(18, 8)).move(frame([0, 0, -1.6], rot('x', -6))))
    for s in (-1, 1): h.add(lathe([(.95, -1.6), (.75, .2), (1.1, 1.0), (.8, 1.8), (.5, 2.0)], gp, seg=nq(14, 6)).move(frame([s*3.6, 12.0, -2.2], rot('z', -s*22)))); plume(r, h, [(s*4.0, 13, -2.4), (s*7.2, 25, -4), (s*12, 41, -9), (s*19, 56, -18), (s*29, 66, -31), (s*41, 67, -47), (s*52, 58, -62), (s*59, 43, -72)], M_('#c8843a', 'feather', 0, .5, .5), 'chimi' + 'RL'[s > 0], w=5.0)
    HC = '#15100f'; gorget(r, h, t, M_('#5c1512', 'silk', 0, .55, .5), trim, y0=.45); h.rimhair(([0, 30, 60, 75, 90, 180], [5.9, 5.5, 3.3, -1.9, -2.0, -5]), HC, 60, 1.4)
    h.brows([(.95, 1.20), (2.6, 2.00), (4.2, 2.66), (5.6, 2.52)], '#241b17', n=84, L=1.15, w=.36, th=.27, rise=.5, lift=.16); h.lashes()
    tash(h, HC, (7, 16, 7), L=2.3, out=1.0, droop=.55, w=(.55, .42, .4), x1=1.9, lift=.14, pts=6, thick=.18, keep=.07); K = 60; R_ = np.random.default_rng(9); xs = R_.normal(0, .55, K).clip(-1.3, 1.3); rt = h.roots(np.stack([xs, h.P['chin_y'] + .2 + R_.uniform(0, 1.3, K)*(1 - .4*np.abs(xs))], 1)); h.groom(rt, np.stack([xs*.10, -1 + 0*xs, .42 + 0*xs], 1), R_.uniform(1.7, 2.7, K), HC, (0, 40, 24), (.7, .34, .36), 6, .45, .06, .08, .1, np.array([0, h.P['chin_y'] + 1, 5.5]), 12, (.4, .25)); ms = R_.uniform(-.5, .5, 16); h.groom(h.roots(np.stack([ms, h.P['mouth_y'] - 1.35 - R_.uniform(0, .5, 16)], 1)), np.stack([ms*.1, -1 + 0*ms, .3 + 0*ms], 1), R_.uniform(.6, 1.1, 16), HC, (0, 12, 7), (.5, .24, .26), 4, .4, .05, .04, .06, None, 15, (.6, .2))
    put_head(h, lambda v: (v[:, 1] < 7.2) & ~((v[:, 1] > 1.) & (v[:, 2] < -3)))
lvbu.cfg = dict(height=2.02, bulk=1.16, hand_b=1.10, pose=dict(hip=(0, .965, 0), pel=(0, 6, 0), chest=(-5, -6, -1), head=(7, 3, 2), handR=dict(kind='grip', rs=1.65, pos=(-.53, 1.165, .16), axis=(-.10, 1, .03), on='weapon'), handL=dict(kind='grip', rs=.75, pos=(.44, .96, .16), axis=(-.35, .25, .9), on='free'), elbR=(-.8, -.5, -.5), elbL=(.9, .1, -.5), footR=(-.25, .08, -34), footL=(.25, -.02, 38)),
 **PAINT['lvbu'])
ALL = dict(guanyu=guanyu, zhangfei=zhangfei, lvbu=lvbu)
# ───────── 말을 탄 자세(삼영전여포). 안장은 골반 아래, 발은 등자에 둔다
def ride(name, **pose):
    f = ALL[name]; g = lambda r: f(r); base = dict(f.cfg['pose']); base.update(hip=(0, 1.0, 0), pel=(-4, 0, 0), footR=(-.345, .10, -16, .30), footL=(.345, .10, 16, .30)); base.update(pose); g.cfg = dict(f.cfg, pose=base, ride=True); ALL[name + '_ride'] = g
two = lambda p, ax, gap, rs=1.6: dict(handR=dict(kind='grip', rs=rs, pos=p, axis=ax, on='weapon'), handL=dict(kind='grip', rs=rs, pos=tuple(np.array(p) + unit(ax)*gap), axis=ax, on='weapon'))
ride('lvbu', chest=(4, -4, 0), head=(3, 2, 0), **two((-.34, 1.16, .26), (.52, .46, .34), .56, 1.65), elbR=(-.9, -.4, -.4), elbL=(.9, -.6, -.1))
ride('guanyu', chest=(3, 4, 0), head=(2, -2, 0), **two((-.34, 1.12, .28), (.46, .58, .26), .54), elbR=(-.9, -.4, -.4), elbL=(.9, -.6, -.1))
ride('zhangfei', pel=(8, 0, 0), chest=(20, 4, 0), head=(4, -2, 0), **two((-.30, 1.06, .18), (.56, .16, .62), .46, 1.65), elbR=(-.9, .0, -.6), elbL=(.9, -.6, 0))
