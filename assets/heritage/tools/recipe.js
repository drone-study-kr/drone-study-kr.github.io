/* 우산노트 · 유물 도해 규격 v2.0 — 조명, 재질 짝, 전시대, 액자의 값은 이 파일 한 곳에서만 바꾼다
   조명 · 톤   USAN_ENGINE: 유적 팩(assets/monuments/aaa)의 golden 해 + 다크 아틀라스 남색 하늘빛, ACES Filmic
   재질        공용 PBR(assets/usan-materials) 7종 + 마모 프리셋(WEAR)
   전시대·액자 모든 도해가 같은 카메라 높이, 같은 받침, 같은 남색 바탕과 금선 액자 */
export const VERSION = '2.0.0';
export const OUT = { w: 1280, h: 800, ss: globalThis.HERITAGE_DRAFT ? 1 : 2 };                                   // 팝업 그림 칸(16:10)을 화소비 3까지 채운다
export const LIGHT = { sun: [-.70, .62, .62], sunC: [1, .80, .58], sunI: 4.6, env: .95, exp: .92, soft: .030, rays: globalThis.HERITAGE_DRAFT ? 8 : 20, sky: globalThis.HERITAGE_DRAFT ? 36 : 72 };
export const VIEW = { fov: 21, pitch: .30, yaw: .62, foot: .90, tall: 1.16, dist: 4.95, look: .285 };     // 바닥 반지름 1 인 전시대 위에서: 모형의 바닥 반지름과 키의 한도

/* 🔒 사람이 2027-01-02 에 확정한 색: 하기아 소피아·판테온 = 납빛 지붕(T.lead), 자유의 여신상 = 녹청(T.copper), 황룡사 9층 목탑 = 회색 기와(T.giwa). 다시 승인받기 전에는 바꾸지 않는다 */
/* 모형 팔레트의 금색·청록은 '장식 색'이라 그대로 두면 지붕까지 금이 된다. 넓은 금색 면을 어떤 재료로 볼지 유적마다 적는다
   roof  지붕·윗면의 금색이 뜻하는 재료   dome 둥근 지붕의 금색   wall 벽 쌓기   wear 마모   unit 장면 한 칸(전시대 반지름)이 몇 m 로 보이나 */
export const MAT = {
  stone: { kind: 'stone' }, ashlar: { kind: 'stone', pattern: 'ashlar' }, block: { kind: 'stone', pattern: 'megalith' }, rubble: { kind: 'stone', pattern: 'rubble' },
  brick: { kind: 'stone', pattern: { from: 'brick', h: .16, w: .46, gap: .016 } }, marble: { kind: 'stone', rough: .62, bump: .45 }, plaster: { kind: 'stone', bump: .35, tile: 5 },
  rock: { kind: 'stone', tile: 5, bump: 1.5 }, soil: { kind: 'soil' }, sand: { kind: 'sand' }, wood: { kind: 'wood' }, plank: { kind: 'wood', pattern: { from: 'plank', h: .30 } },
  tile: { kind: 'stone', bump: .5, tiles: 1 }, glaze: { kind: 'stone', bump: .2, rough: .34, tiles: 1 }, gold: { kind: 'metal', rust: 0, rough: .72 }, iron: { kind: 'metal', rust: .35 }, steel: { kind: 'metal', rust: .22, rough: 1.05 },
  bronze: { kind: 'metal', rust: .25 }, lead: { kind: 'metal', rust: .06, rough: 1.5, bump: .35 }, cloth: { kind: 'cloth', tile: .8 }, dark: { kind: 'stone', bump: .2 }, water: { kind: 'water' },
};
const T = { marble: ['tile', [.70, .64, .53]], terra: ['tile', [.44, .175, .085]], giwa: ['tile', [.175, .185, .192]], amber: ['glaze', [.58, .30, .055]], lead: ['lead', [.30, .33, .35]], slate: ['tile', [.13, .15, .18]], stone: ['stone', [.62, .54, .40]], copper: ['lead', [.16, .36, .30]], gold: ['gold', [.95, .62, .20]], thatch: ['wood', [.42, .30, .15]] };
export const SITE = {
  _: { roof: T.stone, dome: T.gold, wall: 'ashlar', wear: 'old', unit: 15 },
  'alexandria-lighthouse': { unit: 30 }, 'alx-aigai': { roof: T.terra, unit: 22 }, 'alx-alexandria': { roof: T.terra, wall: 'plaster', unit: 40, wear: 'desert' }, 'alx-library': { roof: T.terra, dome: T.lead, unit: 20 },
  'alx-persepolis': { roof: T.stone, unit: 26, wear: 'desert' }, 'alx-tyre': { unit: 30 }, 'arc-de-triomphe': { unit: 20 }, ark: { wall: 'marble', unit: 2, wear: 'used', metal: 1 }, 'artemis-temple': { roof: T.marble, wall: 'marble', unit: 28 },
  'baghdad-zumurrud': { wall: 'brick', unit: 12, wear: 'desert' }, 'balhae-lantern': { wall: 'rubble', plain: 1, unit: 5, wear: 'ruin' }, 'bank-of-england': { roof: T.lead, dome: T.copper, unit: 22, wear: 'used' }, 'belem-tower': { dome: T.stone, unit: 18 }, 'big-ben': { roof: T.stone, unit: 34, wear: 'used', trim: 1 },
  brandenburg: { roof: T.stone, unit: 22, wear: 'used' }, 'cairo-citadel': { wall: 'block', dome: T.stone, unit: 24, wear: 'desert' }, caravel: { ship: 1, unit: 9 }, 'nao-santa-maria': { ship: 1, unit: 10 }, 'nao-victoria': { ship: 1, unit: 10 }, 'east-indiaman': { ship: 1, unit: 13 }, 'quanzhou-ship': { ship: 1, unit: 12 },
  carrier: { ship: 2, unit: 40, wear: 'war' }, 'u-boat': { ship: 2, unit: 24, wear: 'war' }, 'mark1-tank': { ship: 2, unit: 4, wear: 'war' }, colosseum: { unit: 40 }, 'constantine-arch': { unit: 13 }, 'dadu-white-stupa': { wall: 'plaster', unit: 18, wear: 'used' },
  'dome-of-rock': { wall: 'marble', unit: 20, wear: 'used' }, 'eiffel-tower': { iron: 1, unit: 60, wear: 'used' }, 'florence-duomo': { roof: T.terra, dome: T.terra, wall: 'marble', unit: 40 }, florin: { yaw: -.38, unit: 1.6, metal: 1, wear: 'used' }, 'lydian-coin': { yaw: -.38, unit: 1.6, metal: 1, wear: 'used' },
  'forbidden-city': { land: 1, roof: T.amber, dome: T.amber, unit: 26, wear: 'used' }, gyeongbokgung: { land: 1, roof: T.giwa, dome: T.giwa, unit: 24, wear: 'used' }, 'hwangnyongsa-pagoda': { roof: T.giwa, wall: 'plank', unit: 18 }, sungnyemun: { roof: T.giwa, unit: 16 },
  'giza-pyramids': { wall: 'block', unit: 60, wear: 'desert' }, 'great-bath': { wall: 'brick', unit: 16, wear: 'desert' }, 'hagia-sophia': { roof: T.lead, dome: T.lead, wall: 'plaster', unit: 32 }, 'hammurabi-stele': { yaw: -.30, stele: 1, unit: 1.6, wear: 'used' }, 'herod-temple': { roof: T.gold, wall: 'marble', unit: 40 },
  'independence-gate': { unit: 9 }, 'ishtar-gate': { wall: 'brick', unit: 13, wear: 'desert' }, 'jeongnimsa-pagoda': { unit: 6 }, jiaozi: { yaw: -.38, unit: 1.4, wear: 'used', paper: 1 }, 'jupiter-temple': { roof: T.terra, unit: 20 }, karakorum: { wall: 'plaster', unit: 30, wear: 'desert' }, krak: { unit: 30 }, 'latin-bridge': { turf: 1, unit: 14 },
  'lion-gate': { wall: 'block', dome: T.stone, gilt: 0, unit: 8, wear: 'ruin' }, 'longues-battery': { wall: 'plaster', turf: 1, unit: 9, wear: 'war' }, 'machu-picchu': { land: 1, wall: 'rubble', unit: 34, wear: 'ruin' }, 'mount-washington': { wall: 'plaster', roof: T.slate, unit: 24, wear: 'used' }, 'notre-dame': { roof: T.lead, unit: 34 }, nyse: { roof: T.stone, unit: 18, wear: 'used' },
  pantheon: { roof: T.marble, dome: T.lead, wall: 'brick', unit: 24 }, parthenon: { roof: T.marble, wall: 'marble', unit: 28 }, petra: { land: 1, yaw: -.34, rock: 1, unit: 22, wear: 'desert' }, 'pisa-tower': { wall: 'marble', unit: 16, wear: 'used' }, 'pont-du-gard': { wall: 'block', unit: 26 }, potosi: { rock: 1, unit: 34 },
  'samarkand-afrasiab': { wall: 'brick', unit: 26, wear: 'desert' }, 'shang-ding': { unit: 1.2, bronze: 1, wear: 'used' }, 'solomon-temple': { roof: T.stone, brass: 1, unit: 20 }, spasskaya: { wall: 'brick', roof: T.copper, unit: 24, wear: 'used' }, 'statue-of-liberty': { figure: T.copper, unit: 26, wear: 'used' },
  tabernacle: { cloth: 1, unit: 14, wear: 'desert' }, 'taj-mahal': { roof: T.marble, dome: ['marble', [.78, .75, .68]], wall: 'marble', unit: 40, wear: 'used' }, 'templo-mayor': { unit: 26 }, 'terracotta-army': { clay: 1, unit: 12, wear: 'desert' }, 'theodosian-walls': { unit: 16, wear: 'ruin' }, 'trajan-column': { wall: 'marble', roof: ['marble', [.66, .60, .48]], dome: ['marble', [.66, .60, .48]], unit: 15 }, trebuchet: { wood: 1, unit: 7, wear: 'used' },
  versailles: { roof: T.slate, unit: 30, wear: 'used' }, 'winter-palace': { wall: 'plaster', roof: T.copper, unit: 28, wear: 'used' }, 'ziggurat-ur': { wall: 'brick', unit: 24, wear: 'desert' }, 'angkor-wat': { land: 1, unit: 40, wear: 'ruin' },
};
export const siteOf = id => ({ ...SITE._, ...SITE[id] });
/* 근경용 모형이 따로 있는 유적(assets/monuments/aaa) */
/* 기자는 그 팩에 대피라미드 한 기만 있어, 세 피라미드가 모두 서는 원래 모형을 쓴다.
   파르테논은 그 팩이 지붕 없는 지금의 모습이라, 설명(바울이 연설하던 때)에 맞는 온전한 원래 모형을 쓴다 */
export const AAA = { colosseum: 'colosseum', 'forbidden-city': 'taihe', gyeongbokgung: 'geunjeong', 'angkor-wat': 'angkor', 'machu-picchu': 'machu', petra: 'petra', 'notre-dame': 'notredame' };
