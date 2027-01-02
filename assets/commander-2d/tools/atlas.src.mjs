// USAN ATLAS v1.0 메타 원본: 주요 항목(대륙 단계에서 먼저 나오는 것), 고증 등급, 3D 모형 연결
// 고증 등급은 근거의 종류를 적은 초안이다. 사람이 확인하기 전까지 REVIEWED 를 false 로 둔다
export const REVIEWED = false;
// A 실물이나 건물이 지금도 남아 있어 겉모습을 견줄 수 있다 · B 유구, 동전, 조각, 당대 그림, 사진으로 주요 특징을 견줄 수 있다
// C 글 기록과 그 시대의 일반 모습으로 미루어 그렸다 · D 전승이나 경전 속 모습이거나 근거가 거의 없다
// 장수는 어느 등급이든 모식이다. 인물 그림에는 A 를 주지 않는다
const set = (g, basis, ids) => ids.split(/\s+/).filter(Boolean).map(i => [i, [g, basis]]);
export const AUTH = Object.fromEntries([
  ...set('B', 'coin', 'alexander seleucus caesar constantine'), ...set('B', 'relief', 'trajan decebalus shapur1 hammurabi cyrus xerxes'), ...set('B', 'portrait', 'mehmed2 kublai napoleon nelson wellington blucher sobieski'), ...set('B', 'gear', 'ieyasu kato'), ...set('B', 'textile', 'william harold'),
  ...set('B', 'photo', 'hongbeomdo kimjwajin hindenburg joffre kemal petain brusilov jellicoe scheer eisenhower macarthur nimitz doolittle chuikov leclerc montgomery yamamoto manstein grant lee sherman jackson farragut meade johnston'),
  ...set('D', 'legend', 'joshua david ragnar yangmanchun ark tabernacle'),
  ...set('A', 'extant', 'ishtar-gate parthenon dome-of-rock krak hagia-sophia cairo-citadel pisa-tower belem-tower potosi machu-picchu jeongnimsa-pagoda balhae-lantern sungnyemun cheomseongdae dabotap seokgatap silla-crown lydian-coin florin florence-duomo nyse mount-washington baghdad-zumurrud dadu-white-stupa paiza pont-du-gard colosseum trajan-column pantheon constantine-arch theodosian-walls hammurabi-stele giza-pyramids great-bath shang-ding lion-gate latin-bridge eiffel-tower mark1-tank winter-palace statue-of-liberty versailles arc-de-triomphe big-ben spasskaya longues-battery brandenburg independence-gate runestone rosetta-stone hms-victory gribeauval-cannon vendome-column suleymaniye fort-sumter us-capitol war-locomotive sun-stone quipu sacsayhuaman longship-relic bigyeok-bomb'),
  ...set('B', 'remains', 'alx-aigai artemis-temple alx-persepolis ziggurat-ur herod-temple templo-mayor hwangnyongsa-pagoda samarkand-afrasiab quanzhou-ship jupiter-temple carthage-cothon serpent-column plague-cog great-bombard horn-chain wajo uss-monitor theriac-jar'),
  ...set('B', 'image', 'alexandria-lighthouse trebuchet east-indiaman bank-of-england u-boat carrier war-elephant trireme turtle-ship hwacha porcelain-tower tribute-giraffe')
]);
export const DEFAULT = ['C', 'text'];
export const MAJOR = new Set(`alexander darius3 david cyrus saladin richard1 mehmed2 columbus gama magellan gwanggaeto eulji kimyusin wanggeon gangamchan yiseonggye yisunsin genghis subutai kublai hannibal scipio caesar trajan constantine attila hammurabi hindenburg petain jellicoe eisenhower macarthur nimitz leonidas xerxes ragnar william napoleon nelson wellington timur sobieski kato grant lee marcopolo zhenghe cortes moctezuma atahualpa
  alexandria-lighthouse ishtar-gate solomon-temple parthenon dome-of-rock hagia-sophia nao-santa-maria machu-picchu templo-mayor hwangnyongsa-pagoda sungnyemun cheomseongdae turtle-ship florence-duomo nyse lydian-coin karakorum dadu-white-stupa colosseum pantheon theodosian-walls giza-pyramids hammurabi-stele shang-ding great-bath eiffel-tower statue-of-liberty versailles big-ben brandenburg spasskaya arc-de-triomphe war-elephant trireme longship-relic plague-cog hms-victory rosetta-stone suleymaniye great-bombard uss-monitor us-capitol treasure-ship porcelain-tower sun-stone quipu`.split(/\s+/));
// 3D 모형: 'mon' = 지금 저장소의 유적 모형(assets/monuments, assets/alexander-fx), 'era:이름' = feat/history-10-asset-kit 가 합쳐지면 쓸 모형, '/…html' = 따로 있는 3D 쪽. 없으면 2D 그림을 크게 보여 준다
export const MODEL = { cheomseongdae: '/cheomseongdae-3d.html', dabotap: '/dabotap-3d.html', seokgatap: '/seokgatap-3d.html', 'war-elephant': 'era:elephant', trireme: 'era:trireme', 'longship-relic': 'era:longship', 'treasure-ship': 'era:baochuan', 'great-bombard': 'era:bombard', 'gribeauval-cannon': 'era:cannon12', 'turtle-ship': 'era:turtle' };
