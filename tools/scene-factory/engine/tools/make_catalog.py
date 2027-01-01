#!/usr/bin/env python3
"""자산 목록(catalog.json)과 입력 규격(scene.schema.json)의 자산 ID 칸을 함께 만든다 (개발자용).
   새 자산은 여기에 한 줄 더하고  python3 tools/scene-factory/engine/tools/make_catalog.py  를 돌린다.
   size = [길이, 폭, 높이] m · speed = [최소, 최대] m/s · era = [시작, 끝] 연도(기원전은 음수) · max = 한 부대의 최대 수"""
import hashlib, json
from pathlib import Path
F = Path(__file__).resolve().parents[2]; REP = json.loads((F / 'assets/models/_report.json').read_text()); A = {}
def a(id, ko, domain, biome, size, speed, mx, spacing, era, **k): A[id] = dict(ko=ko, domain=domain, biome=biome, size=size, speed=speed, max=mx, spacing=spacing, era=era, **k)
ANY = [-9999, 9999]
# ── 배 ──
def ship(id, ko, size, sp, mx, era, **k): a(id, ko, 'sea', 'sea', size, [0, sp], mx, round(size[0] * 1.75), era, file=k.pop('file', id), parts=k.pop('parts', ['body']), double=k.pop('double', True), jitter=size[0] * .12, **k)
ship('ship-trireme', '삼단노선(고대 지중해 군선)', [42, 14, 8], 5, 10, [-600, 50], hull=[18.5, 2.9], deck=.3, mat='sail')
ship('ship-louchuan', '누선(고대 중국의 다락배)', [42, 18, 18], 3, 8, [-200, 1279], hull=[18, 5], deck=.25, mat='sail')
ship('ship-galley', '갤리선(지중해 노선)', [57, 23, 21], 5, 10, [1300, 1750], hull=[23, 3.4], deck=.14, mat='sail', cannon=dict(kind='deck', at=[[22.5, 3.3, 0]], guns=3, r=1.5, reload=6, splash=12, hit=2))
ship('ship-galleon', '갤리온(대항해시대 범선)', [65, 20, 40], 6, 10, [1540, 1750], hull=[23, 5], deck=.13, mat='sail', cannon=dict(kind='broadside', guns=11, x=[-13, 12], y=[3.4, 4.8], z=5, r=1.5, reload=6, splash=12, hit=2))
ship('ship-line', '전열함(3층 포갑판 범선)', [98, 29, 62], 6, 10, [1650, 1860], hull=[32, 7.6], deck=.15, mat='sail', cannon=dict(kind='broadside', guns=15, x=[-23, 23], y=[4, 6, 7.8], z=7.7, r=1.9, reload=6.5, splash=15, hit=2.4))
ship('ship-panokseon', '판옥선(조선 수군)', [32, 17, 18], 4, 12, [1555, 1800], hull=[15, 5], deck=.33, mat='sail', cannon=dict(kind='broadside', guns=6, x=[-7.2, 9], y=[5.1], z=5.5, r=1.3, reload=6, splash=10, hit=1.8))
ship('ship-turtle', '거북선(조선 수군)', [35, 17, 17], 4, 4, [1592, 1800], hull=[15, 5.2], deck=.34, mat='sail', cannon=dict(kind='broadside', guns=6, x=[-7.9, 7.9], y=[3.6], z=5.7, r=1.3, reload=6, splash=10, hit=1.8))
ship('ship-atakebune', '아타케부네(일본 전국시대 대형 군선)', [39, 16, 19], 4, 12, [1550, 1640], hull=[17, 5], deck=.35, mat='sail')
ship('ship-ironclad', '전함(1900년 전후 강철 전함)', [137, 32, 57], 9, 6, [1890, 1920], hull=[65, 11], deck=.14, mat='sail', smoke=[[6, 26, 0], [-12, 26, 0]], cannon=dict(kind='broadside', guns=6, x=[-24, 24], y=[8], z=10.5, r=2.2, reload=5, splash=24, hit=3.2, v=420, glow=1))
ship('ship-destroyer', '구축함(2차 세계대전)', [98, 10, 30], 17, 8, [1938, 1955], file='destroyer', hull=[48, 5], deck=.2, double=False, smoke=[[4, 15, 0]], speedFoam=9, cannon=dict(kind='deck', at=[[33, 8.2, 0], [25, 10.5, 0], [-31, 8.5, 0]], guns=3, r=1.9, reload=4, splash=20, hit=2.6, v=480, glow=1))
ship('ship-carrier', '항공모함(2차 세계대전)', [255, 47, 43], 16, 4, [1938, 1955], file='carrier', hull=[122, 13], deck=.48, double=False, speedFoam=10)
ship('boat-landing', '상륙정(2차 세계대전)', [12, 3.5, 3], 6, 14, [1941, 1955], file='lcvp', parts=['body', 'ramp'], hull=[5.6, 1.7], deck=.5, double=False)
ship('boat-yacht', '작은 요트(20세기 초)', [14, 4, 12], 4, 12, [1900, 1960], file='littleships', parts=['yacht'], hull=[6.5, 1.8], deck=.1)
ship('boat-drifter', '증기 어선(20세기 초)', [24, 6, 12], 5, 8, [1900, 1960], file='littleships', parts=['drifter'], hull=[11.5, 3], deck=.2)
# ── 비행기 ──
for id, ko, f, s in (('plane-dauntless', '던틀리스 급강하폭격기', 'dauntless', [9.5, 12.7, 3]), ('plane-spitfire', '스핏파이어 전투기', 'spitfire', [9.6, 11.2, 2.5]), ('plane-stuka', '슈투카 급강하폭격기', 'stuka', [11, 14, 4.2])): a(id, ko, 'air', None, s, [30, 120], 9, 24, [1938, 1950], file=f, rig='plane', altitude=[15, 400])
# ── 전차 · 차량 · 진지 ──
CN = dict(kind='turret', guns=1, r=1.5, reload=4, hit=2.6, v=520, glow=1)
a('tank-t34', 'T-34 전차', 'land', 'plain', [6.8, 3.1, 3.5], [0, 10], 9, 12, [1940, 1955], file='t34', rig='tank', jitter=1.6, cannon=CN)
a('tank-pz4', '4호 전차', 'land', 'plain', [6.9, 2.9, 3.5], [0, 9], 9, 12, [1940, 1950], file='pz4', rig='tank', jitter=1.6, cannon=CN)
a('truck-army', '군용 트럭', 'land', 'plain', [5.9, 2.3, 2.9], [0, 12], 12, 10, [1935, 1955], file='truck', parts=['body'])
a('bunker', '콘크리트 포대', 'land', 'plain', [15, 25, 6], [0, 0], 3, 40, [1935, 1950], file='bunker', parts=['body'], landmark=1, sink=-.3)
for id, ko, p, s in (('ruin-block-a', '무너진 건물(큰 것)', 'blockA', [14, 27, 17]), ('ruin-corner', '무너진 건물 모퉁이', 'corner', [15, 15, 14]), ('ruin-chimney', '홀로 남은 굴뚝', 'chimney', [7, 7, 34])): a(id, ko, 'land', 'plain', s, [0, 0], 4, 34, [1915, 1950], file='ruins', parts=[p], landmark=1, sink=-.3)
# ── 사람과 짐승 ──
a('soldier-marching', '행군하는 병사(2차 세계대전 미군)', 'land', 'plain', [.7, .7, 1.85], [0, 1.6], 60, 1.7, [1941, 1953], file='person-gi', rig='person', gait='march', files=3, jitter=.5)
a('soldier-standing', '서 있는 병사(2차 세계대전 영국군)', 'land', 'plain', [1, 1, 1.8], [0, 0], 60, 2, [1939, 1950], file='soldiers', parts=['ukA', 'ukB', 'ukW', 'ukS'], people=1, files=4, jitter=.9)
a('camel-caravan', '낙타 대상(짐을 실은 쌍봉낙타, 네 마리마다 한 명이 탄다)', 'land', 'desert', [3.3, 1.4, 2.9], [0, 1.6], 30, 4.6, [-200, 1930], file='camel', rig='camel', jitter=.25)
a('caravan-walker', '대상을 이끄는 사람(걷기)', 'land', 'desert', [.6, .6, 1.8], [0, 1.5], 20, 2.6, [-200, 1930], file='walker', rig='walker', jitter=.5)
for id, ko, f, e in (('climber-guide', '18세기 산악 안내인', 'guide1786', [1750, 1850]), ('climber-1924', '1920년대 등반가', 'climber1924', [1900, 1940]), ('climber-1953', '1950년대 산소통 등반가', 'climber1953', [1945, 1975]), ('explorer', '20세기 중반 탐험가', 'explorer1950', [1930, 1970]), ('explorer-lantern', '등불을 든 탐험가', 'lantern', [1850, 1970])): a(id, ko, 'land', 'mountain', [.8, .8, 1.85], [0, .9], 12, 3.2, e, file='person-' + f, rig='person', gait='climb', jitter=.5)
# ── 건축 ──
def bld(id, ko, size, era, **k): a(id, ko, 'land', k.pop('biome', None), size, [0, 0], k.pop('max', 1), round(max(size[:2]) * 1.6), era, file=k.pop('file', id), parts=['body'], landmark=1, **k)
bld('city-changan', '당나라 장안의 성문과 문루', [28, 151, 38], [582, 907], sink=.4)
bld('city-samarkand', '사마르칸트의 푸른 돔 건축', [80, 104, 55], [1370, 9999], sink=.5)
bld('palace-korea', '조선 궁궐의 정전', [28, 36, 25], [1395, 9999])
bld('fortress-korea', '조선 후기 성문', [11, 32, 18], [1600, 9999])
bld('pagoda-korea', '신라 삼층석탑', [4.4, 4.4, 8.2], [650, 9999], max=2)
bld('dolmen', '탁자식 고인돌', [4.1, 4.2, 2.6], [-1500, 9999], max=6)
# ── 우주 · 서재 ──
for id, ko, kd, s, m, sp in (('planet-earth', '지구', 'earth', 120, 1, 3), ('planet-moon', '달', 'moon', 34, 1, 3), ('planet-mars', '화성', 'mars', 70, 1, 3), ('planet-saturn', '고리 달린 행성(토성)', 'saturn', 90, 1, 3), ('asteroid', '소행성', 'asteroid', 9, 40, 12)): a(id, ko, 'space', 'space', [s * (2.3 if kd == 'saturn' else 1)] * 2 + [s], [0, sp], m, 26, ANY, rig='planet', kind=kd, altitude=[-150, 150], jitter=16 if kd == 'asteroid' else 0, files=5 if kd == 'asteroid' else 1, **({'spin0': 3.9} if kd == 'earth' else {}))
A['planet-saturn']['size'] = [90, 90, 90]; A['planet-saturn']['ring'] = 2.3
a('library-room', '밤의 서재(책장 · 책상 · 촛불 · 아치 창)', 'indoor', 'library', [9.2, 7.2, 4.3], [0, 0], 1, 1, ANY, rig='library')

LAY = {'planet': [6, 7], 'library': [1, 2, 5, 7, 10, 14]}
for id, x in A.items():
    f = x.get('file'); x['tex'] = sorted(set(REP[f]['layers'] if f else LAY[x['rig']]))
    if f: p = F / 'assets/models' / (f + '.bin'); x['sha256'] = hashlib.sha256(p.read_bytes()).hexdigest(); x['tri'] = int(REP[f]['tri'])
    if x.get('rig') == 'walker': x['rig'] = 'walker'
    if x.get('biome') is None: x['biome'] = None
TEX = {p.stem: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((F / 'assets/tex').glob('*.webp'))}
(F / 'catalog.json').write_text(json.dumps({'_': '공장이 쓸 수 있는 검증된 자산의 전부. engine/tools/make_catalog.py 가 만든다. 손으로 고치지 않는다', 'version': 1, 'assets': A, 'textures': TEX}, ensure_ascii=False, indent=1) + '\n', 'utf8')
S = F / 'scene.schema.json'
if S.exists(): s = json.loads(S.read_text('utf8')); s['$defs']['unit']['properties']['id']['enum'] = list(A); S.write_text(json.dumps(s, ensure_ascii=False, indent=2) + '\n', 'utf8')
used = {x.get('file') for x in A.values()}; print(len(A), '개 자산 · 안 쓰는 모형:', [p.stem for p in (F / 'assets/models').glob('*.bin') if p.stem not in used])
