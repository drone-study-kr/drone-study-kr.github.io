#!/usr/bin/env python3
"""summary.json·rank.json → perf/charts/*.png"""
import json, os
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
H = os.path.dirname(os.path.abspath(__file__)) + '/../'
for f in fm.findSystemFonts():
    if 'NotoSansCJK-Regular' in f or 'NotoSansCJK-Bold' in f: fm.fontManager.addfont(f)
plt.rcParams.update({'font.family': ['Noto Sans CJK KR', 'Noto Sans CJK JP'], 'axes.unicode_minus': False, 'font.size': 12, 'axes.spines.top': False, 'axes.spines.right': False, 'axes.spines.left': False, 'axes.edgecolor': '#d0d0d0', 'text.color': '#191919', 'axes.labelcolor': '#666666', 'xtick.color': '#666666', 'ytick.color': '#191919', 'ytick.left': False, 'xtick.bottom': False})
GRAY, BLUE, ORANGE, AQUA = '#b4b4b4', '#257de0', '#f47230', '#00b894'
S = json.load(open(H + 'data/summary.json')); K = json.load(open(H + 'data/rank.json'))
NAME = {'index.html': '홈', 'alexander-map': '알렉산드로스', 'bible-map': '성경', 'crusades-map': '십자군', 'exploration-map': '대항해시대', 'history-map': '한국사', 'money-power-map': '돈의 권력', 'mongol-empire-map': '몽골', 'roman-empire-map': '로마', 'world-civ-map': '4대 문명', 'ww1-map': '1차 대전', 'ww2-map': '2차 대전',
 '100-inventions-3d': '100대 발명품', 'cosmic-zoom': '원자에서 우주까지', 'earth-at-night-3d': '전기가 바꾼 밤', 'earth-time-machine-3d': '지구 타임머신', 'first-ocean-crossings-3d': '첫 대양 횡단', 'human-migration-3d': '인류 대이동', 'impact-to-humans-3d': '충돌에서 인류까지', 'lost-cities-10-3d': '사라진 도시 10선', 'mass-extinctions-3d': '5대 대멸종', 'naval-battles-12-3d': '12대 해전', 'silkroad-trade-3d': '실크로드 교역', 'world-architecture-3d': '10대 건축물',
 'specials/index.html': '스페셜 목록', '20000-leagues-3d': '해저 2만 리', 'chibi-battle-3d': '적벽대전', 'divine-comedy-3d': '신곡', 'journey-to-the-west-3d': '서유기', 'mountaineering-3d': '등반의 역사', 'stardust-3d': '별의 먼지'}
def nm(p): return NAME.get(p) or NAME.get(p.split('/')[-1].replace('.html', ''), p)
C = [p for p in S if 'patch' in S[p]]
def head(fig, t, sub): fig.text(.02, .985, t, size=17, weight='bold', va='top'); fig.text(.02, .955, sub, size=11.5, color='#666666', va='top')
def dumb(ax, P, a, b, unit, fmt='%.1f'):
    for i, p in enumerate(P):
        ax.plot([b[p], a[p]], [i, i], color='#dcdcdc', lw=3, zorder=1, solid_capstyle='round'); ax.scatter(a[p], i, s=62, color=GRAY, zorder=2, edgecolor='white', lw=1.5); ax.scatter(b[p], i, s=62, color=BLUE, zorder=3, edgecolor='white', lw=1.5)
        hi = max(a[p], b[p]); ax.text(hi, i, '   ' + (fmt + ' → ' + fmt) % (a[p], b[p]), va='center', size=10, color='#444444')
    ax.set_yticks(range(len(P)), [nm(p) for p in P]); ax.invert_yaxis(); ax.set_ylim(len(P) - .4, -.6); ax.set_xlim(0, max(a.values()) * 1.27); ax.grid(axis='x', color='#eeeeee'); ax.set_axisbelow(True); ax.set_xlabel(unit)
    ax.scatter([], [], s=62, color=GRAY, label='지금'); ax.scatter([], [], s=62, color=BLUE, label='패치 시험본')
a = {p: S[p]['base']['kb_hi'] / 1024 for p in C}; b = {p: S[p]['patch']['kb_hi'] / 1024 for p in C}; P = sorted(C, key=lambda p: -a[p])
fig, ax = plt.subplots(figsize=(11, 13)); dumb(ax, P, a, b, 'MB (gzip 전송 크기)', '%.2f'); fig.subplots_adjust(left=.17, right=.97, top=.90, bottom=.05); ax.legend(loc='lower right', frameon=False)
head(fig, '초기 전송량: 31쪽 합계 %.1f MB → %.1f MB' % (sum(a.values()), sum(b.values())), '한국어로 처음 들어온 방문자가 아무것도 누르지 않고 받는 양. GA·Clarity 제외'); fig.savefig(H + 'charts/01-transfer.png', dpi=130); plt.close()
a = {p: S[p]['base']['ready'] / 1000 for p in C}; b = {p: S[p]['patch']['ready'] / 1000 for p in C}; P = sorted(C, key=lambda p: -a[p])
fig, ax = plt.subplots(figsize=(11, 13)); dumb(ax, P, a, b, '초'); fig.subplots_adjust(left=.17, right=.97, top=.90, bottom=.05); ax.legend(loc='lower right', frameon=False)
head(fig, '작품이 보일 때까지 걸린 시간: 명작관은 절반, 지도는 거의 그대로', 'Slow 4G · CPU 4배 감속 · 로딩 화면이 걷히는 때(홈과 목록은 load). 2회 평균'); fig.savefig(H + 'charts/02-ready.png', dpi=130); plt.close()
TY = {'fonts:쓰지 않는 글꼴': ('명작관 12편: 안 쓰는 언어의 글꼴', '글꼴'), 'inline:510451c1': ('명작관 지구본 음영 4096 (HTML 안)', '텍스처'), 'inline:014c54c1': ('충돌에서 인류까지: 높이 PNG', '텍스처'), 'inline:3e470288': ('충돌에서 인류까지: 기울기 JPEG', '텍스처'), 'inline:6f4e4c76': ('명작관 지구본 색 4096 (HTML 안)', '텍스처'), 'inline:6f4b84e4': ('지구 타임머신: 색 8192 (HTML 안)', '텍스처')}
def lab(u):
    if u in TY: return TY[u]
    return u.split('/')[-1] if 'inline' not in u else u, 'JS·CSS' if u.endswith(('.js', '.css')) and 'earth' not in u else '모형·지형' if u.endswith(('.bin', '.alp')) else '소리' if u.endswith('.mp3') else '텍스처'
T = K['rank'][:15]; COL = {'텍스처': BLUE, 'JS·CSS': ORANGE, '글꼴': AQUA, '모형·지형': '#6a4ce2', '소리': '#ee7fac'}
fig, ax = plt.subplots(figsize=(11, 7.6)); seen = set()
for i, (u, n, kb, tot) in enumerate(T):
    l, k = lab(u); ax.barh(i, tot / 1024, height=.62, color=COL[k], label=None if k in seen else k); seen.add(k); ax.text(tot / 1024, i, '  %.1f MB  (%s%d쪽)' % (tot / 1024, '' if u.startswith('fonts') else '%s KB × ' % format(round(kb), ','), n), va='center', size=10.5, color='#444444')
ax.set_yticks(range(15), [lab(x[0])[0] for x in T]); ax.invert_yaxis(); ax.set_xlim(0, T[0][3] / 1024 * 1.38); ax.grid(axis='x', color='#eeeeee'); ax.set_axisbelow(True); ax.set_xlabel('MB (크기 × 쓰는 쪽 수)'); ax.legend(loc='lower right', frameon=False)
fig.subplots_adjust(left=.32, right=.97, top=.86, bottom=.08); fig.text(.02, .985, '전송 병목 Top 15', size=17, weight='bold', va='top'); fig.text(.02, .935, '31쪽을 저마다 처음 열 때 받는 양의 합. 여러 쪽이 함께 쓰는 파일은 쪽 수만큼 더했다', size=11.5, color='#666666', va='top'); fig.savefig(H + 'charts/03-top15.png', dpi=130); plt.close()
P = sorted([p for p in C if S[p]['gl']['vram'] > 5], key=lambda p: -S[p]['gl']['vram']); a = {p: S[p]['gl']['vram'] for p in P}; b = {p: S[p]['patchGl']['vram'] for p in P}
fig, ax = plt.subplots(figsize=(11, 12)); dumb(ax, P, a, b, 'MB (텍스처 + 렌더 대상 + 버퍼, 추정)', '%.0f'); fig.subplots_adjust(left=.17, right=.97, top=.90, bottom=.05); ax.legend(loc='lower right', frameon=False)
head(fig, '그래픽 메모리 추정: 회색 그림을 RGBA로 올리는 편이 가장 무겁다', 'WebGL 호출을 가로채 더한 값. 밉맵 포함, 압축 없음'); fig.savefig(H + 'charts/04-vram.png', dpi=130); plt.close()
P = sorted([p for p in C if S[p]['gl']['draw'] > 1], key=lambda p: -S[p]['gl']['tri'])
fig, ax = plt.subplots(1, 2, figsize=(13, 11), sharey=True)
for x, k, d, u, t in ((ax[0], 'tri', 1000, '천 개', '삼각형 (프레임당)'), (ax[1], 'draw', 1, '회', 'draw call (프레임당)')):
    for i, p in enumerate(P): v = S[p]['gl'][k] / d; x.barh(i, v, height=.6, color=BLUE); x.text(v, i, '  ' + format(round(v), ','), va='center', size=10, color='#444444')
    x.set_title(t, loc='left', size=13, weight='bold'); x.set_xlabel(u); x.grid(axis='x', color='#eeeeee'); x.set_axisbelow(True); x.margins(x=.14)
ax[0].set_yticks(range(len(P)), [nm(p) for p in P]); ax[0].invert_yaxis(); fig.subplots_adjust(left=.145, right=.98, top=.88, bottom=.05, wspace=.06); head(fig, '그리는 양: 서유기만 삼각형 100만 개를 넘는다', '첫 장면이 멈춰 선 뒤 60프레임의 가운데 값. 그림자 그리기 포함'); fig.savefig(H + 'charts/05-draw.png', dpi=130); plt.close()
a = {p: S[p]['base']['tbt'] / 1000 for p in S if S[p]['base']['tbt'] > 1000}; P = sorted(a, key=lambda p: -a[p])
E3 = {'bible': '성경', 'crusades': '십자군', 'discovery': '대항해시대', 'korea': '한국사', 'moneypower': '돈의 권력', 'roman-empire': '로마', 'worldciv': '4대 문명', 'ww1': '1차 대전', 'ww2': '2차 대전'}
n3 = lambda p: '3D 영상 · ' + E3[p.replace('-3d.html', '')] if p not in C else nm(p)
fig, ax = plt.subplots(figsize=(11, 13.5)); sa = set()
for i, p in enumerate(P):
    c, l = (ORANGE, '3D 영상 9편 (부록, 1회)') if p not in C else (BLUE, '31쪽 (2회 평균)'); ax.barh(i, a[p], height=.62, color=c, label=None if l in sa else l); sa.add(l); ax.text(a[p], i, '  %.1f' % a[p], va='center', size=10, color='#444444')
ax.set_yticks(range(len(P)), [n3(p) for p in P]); ax.invert_yaxis(); ax.set_ylim(len(P) - .4, -.6); ax.grid(axis='x', color='#eeeeee'); ax.set_axisbelow(True); ax.set_xlabel('초'); ax.margins(x=.1); ax.legend(loc='lower right', frameon=False)
fig.subplots_adjust(left=.19, right=.97, top=.90, bottom=.05); head(fig, 'TBT(화면이 멎어 있던 시간): 3D 영상 9편이 가장 심하다', 'FCP부터 작품이 보인 뒤 5초까지, 50ms를 넘긴 작업의 초과분 합. 기준은 0.2초 이하'); fig.savefig(H + 'charts/06-tbt.png', dpi=130); plt.close()
