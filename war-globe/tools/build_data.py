#!/usr/bin/env python3
"""USAN WAR GLOBE · 사건, 편제(OOB), 무기 제원, 재활용 훅 → data/normandy-1944.json · weapons.json · hooks.json · ops.json
글과 숫자는 이 파일 한 곳에서만 고친다. 다섯 언어의 차례는 언제나 ko · en · ja · zh-TW · zh-CN.
c(확실함): src = 아래 SRC 의 문서에서 확인 · est = 자리나 시기를 어림한 것. 화면에 [추정]으로 나온다
ask = 1 : 잘 알려진 사실이지만 이번에 문서를 펴서 확인하지 못했다. 공개 전에 사람이 확인한다(tools/check_data.mjs --ask 로 모아 본다)"""
import json, os
D = os.path.join(os.path.dirname(__file__), '../data'); W = lambda f, o: json.dump(o, open(os.path.join(D, f), 'w'), ensure_ascii=False, indent=1)
H = 'https://www.ibiblio.org/hyperwar/USA/'; WK = 'https://en.wikipedia.org/wiki/'
SRC = {
 'XC': ['G. A. Harrison, Cross-Channel Attack (U.S. Army CMH, 1951)', H + 'USA-E-XChannel/index.html'],
 'XC25': ['Cross-Channel Attack, Map XXV: The Advance Inland, 6 June – 1 July 1944', H + 'USA-E-XChannel/maps/USA-E-XChannel-XXV.jpg'],
 'WP': ['U.S. Military Academy, The War in Western Europe, Part 1 (1952)', H + 'USMA/WEurope1/WEurope1-3.html'],
 'WP5': ['The War in Western Europe, Map 5: The Capture of Cherbourg, 13 – 30 June 1944', H + 'USMA/WEurope1/maps/WEurope1-5.jpg'],
 'WP6': ['The War in Western Europe, Map 6: Expanding the Beachhead, 1 – 24 July 1944', H + 'USMA/WEurope1/maps/WEurope1-6.jpg'],
 'BP': ['M. Blumenson, Breakout and Pursuit (U.S. Army CMH, 1961)', H + 'USA-E-Breakout/index.html'],
 'BPc': ['Breakout and Pursuit, Chapter XI: COBRA Preparations', 'https://ibiblio.org/hyperwar/USA/USA-E-Breakout/USA-E-Breakout-11.html'],
 'BP7': ['Breakout and Pursuit, Map VII: Exploitation, 30 – 31 July 1944', H + 'USA-E-Breakout/maps/USA-E-Breakout-VII.jpg'],
 'BP8': ['Breakout and Pursuit, Map VIII: Breakout into Brittany, 1 – 12 August 1944', H + 'USA-E-Breakout/maps/USA-E-Breakout-VIII.jpg'],
 'BP11': ['Breakout and Pursuit, Map XI: Closing the Argentan-Falaise Pocket, 17 – 19 August 1944', H + 'USA-E-Breakout/maps/USA-E-Breakout-XI.jpg'],
 'BP12': ['Breakout and Pursuit, Map XII: Drive to the Seine, 16 – 25 August 1944', H + 'USA-E-Breakout/maps/USA-E-Breakout-XII.jpg'],
 'BP15': ['Breakout and Pursuit, Map XV: Pursuit to the German Border, 26 August – 10 September 1944', H + 'USA-E-Breakout/maps/USA-E-Breakout-XV.jpg'],
 'XC7': ['Cross-Channel Attack, Chapter VII: The Enemy', H + 'USA-E-XChannel/USA-E-XChannel-7.html'],
 'XC9': ['Cross-Channel Attack, Chapter IX', H + 'USA-E-XChannel/USA-E-XChannel-9.html'],
 'XC10': ['Cross-Channel Attack, Chapter X', H + 'USA-E-XChannel/USA-E-XChannel-10.html'],
 'BP24': ['Breakout and Pursuit, Chapter XXIV', H + 'USA-E-Breakout/USA-E-Breakout-24.html'],
 'BP27': ['Breakout and Pursuit, Chapter XXVII', H + 'USA-E-Breakout/USA-E-Breakout-27.html'],
 'LO3': ['H. M. Cole, The Lorraine Campaign, Chapter III (U.S. Army CMH, 1950)', H + 'USA-E-Lorraine/USA-E-Lorraine-3.html'],
 'SL9': ['C. B. MacDonald, The Siegfried Line Campaign, Chapter IX (U.S. Army CMH, 1963)', H + 'USA-E-Siegfried/USA-E-Siegfried-9.html'],
 'VC13': ['C. P. Stacey, The Victory Campaign, Chapter XIII (Canadian Army, 1960)', 'https://ibiblio.org/hyperwar/UN/Canada/CA/Victory/Victory-13.html'],
 'MBB': ['SHAEF G-4, MULBERRY "B", D+4 – D+147 (1944)', 'https://www.ibiblio.org/hyperwar/ETO/Overlord/MulberryB/index.html'],
 'BP1': ['Breakout and Pursuit, Chapter I', H + 'USA-E-Breakout/USA-E-Breakout-1.html'],
 'BP18': ['Breakout and Pursuit, Chapter XVIII', H + 'USA-E-Breakout/USA-E-Breakout-18.html'],
 'BPp': ['Breakout and Pursuit, Chapter XXXII', H + 'USA-E-Breakout/USA-E-Breakout-32.html'],
 'VC6': ['The Victory Campaign, Chapter VI', 'https://ibiblio.org/hyperwar/UN/Canada/CA/Victory/Victory-6.html'],
 'VC8': ['The Victory Campaign, Chapter VIII', 'https://ibiblio.org/hyperwar/UN/Canada/CA/Victory/Victory-8.html'],
 'WL': ['Wikipedia, List of Allied forces in the Normandy campaign', WK + 'List_of_Allied_forces_in_the_Normandy_campaign'],
 'WN': ['Wikipedia, Normandy landings', WK + 'Normandy_landings'],
 'USN8': ['usannote.com — WW2 map, scene 8', '../ww2-map.html?scene=8'],
 'M4': ['Wikipedia, M4 Sherman', WK + 'M4_Sherman'], 'PV': ['Wikipedia, Panther tank', WK + 'Panther_tank'], 'P4': ['Wikipedia, Panzer IV', WK + 'Panzer_IV'], 'LC': ['Wikipedia, LCVP (United States)', WK + 'LCVP_(United_States)'], 'TX': ['Wikipedia, USS Texas (BB-35)', WK + 'USS_Texas_(BB-35)'], 'BF': ['Wikipedia, HMS Belfast', WK + 'HMS_Belfast'], 'C47': ['Wikipedia, Douglas C-47 Skytrain', WK + 'Douglas_C-47_Skytrain'], 'P47': ['Wikipedia, Republic P-47 Thunderbolt', WK + 'Republic_P-47_Thunderbolt'], 'FW': ['Wikipedia, Focke-Wulf Fw 190', WK + 'Focke-Wulf_Fw_190'],
}
# ───── 사건 ───── cam = [경도, 위도, 거리]. 카드가 가리키는 날보다 뒤의 일은 적지 않는다(T03)
EV = [
 dict(id='dday', day=0, cam=[-.72, 49.36, .036], src=['USN8', 'XC25'], sfx='sea_shore_wave', hooks=['ww2map8', 'ww2film9', 'narr8'],
  t=['다섯 해변에 상륙', 'Landings on five beaches', '5つの海岸に上陸', '登陸五處海灘', '登陆五个海滩'],
  d=['밤사이 미 82·101공수사단과 영 6공수사단 약 23,400명이 해변 뒤편에 내렸다. 06시 30분 유타와 오마하부터 상륙이 시작됐고, 이날 바다와 하늘로 약 156,000명이 들어왔다. 저녁의 교두보는 아직 서로 떨어져 있었다.',
     'Overnight, about 23,400 troops of the US 82nd and 101st and the British 6th Airborne Divisions dropped behind the beaches. The landings began at 06:30 on Utah and Omaha, and about 156,000 troops arrived by sea and air that day. By evening the beachheads were still separate.',
     '夜のうちに米第82・第101空挺師団と英第6空挺師団の約23,400人が海岸の背後に降下した。06時30分、ユタとオマハから上陸が始まり、この日は海と空から約156,000人が到着した。夕方の橋頭堡はまだ互いに離れていた。',
     '夜間，美軍第82、101空降師與英軍第6空降師約23,400人降落在海灘後方。06時30分，登陸從猶他與奧馬哈開始，當天約156,000人由海上和空中抵達。到了傍晚，各處灘頭陣地仍彼此分離。',
     '夜间，美军第82、101空降师与英军第6空降师约23,400人降落在海滩后方。06时30分，登陆从犹他和奥马哈开始，当天约156,000人从海上和空中抵达。到傍晚，各处滩头阵地仍彼此分离。']),
 dict(id='carentan', day=6, cam=[-1.0, 49.3, .034], src=['WP', 'WP5'], sfx='ww2_distant_artillery', hooks=['ww2map8'],
  t=['카랑탕 확보, 이어진 교두보', 'Carentan taken, beachheads joined', 'カランタン確保、つながる橋頭堡', '奪下卡朗唐，灘頭連成一線', '夺下卡朗唐，滩头连成一线'],
  d=['미 101공수사단이 아침에 카랑탕에 들어가면서 유타와 오마하 사이의 틈이 메워졌다. 다섯 해변의 교두보가 하나의 전선으로 이어졌다.',
     'The US 101st Airborne Division entered Carentan in the morning, closing the gap between Utah and Omaha. The beachheads now formed one continuous front.',
     '米第101空挺師団が朝にカランタンへ入り、ユタとオマハの間のすき間が埋まった。5つの海岸の橋頭堡は1本の戦線につながった。',
     '美軍第101空降師早上進入卡朗唐，填補了猶他與奧馬哈之間的缺口。五處灘頭陣地連成一條戰線。',
     '美军第101空降师早上进入卡朗唐，填补了犹他与奥马哈之间的缺口。五处滩头阵地连成一条战线。']),
 dict(id='cotentin', day=12, cam=[-1.5, 49.42, .036], src=['WP', 'WP5'], sfx='ww2_tracked_vehicle', hooks=['ww2map8'],
  t=['코탕탱 반도 차단', 'The Cotentin Peninsula is cut', 'コタンタン半島の分断', '切斷科唐坦半島', '切断科唐坦半岛'],
  d=['미 7군단이 서쪽 해안의 바른빌에 닿아 반도를 가로지르는 폭 약 8km의 통로를 만들었다. 셰르부르 쪽의 독일군은 남쪽의 본대와 끊겼다.',
     'US VII Corps reached Barneville on the west coast, opening a corridor about 8 km wide across the peninsula. The German troops toward Cherbourg were cut off from the main force to the south.',
     '米第7軍団が西海岸のバルヌヴィルに達し、半島を横切る幅約8kmの回廊をつくった。シェルブール側のドイツ軍は南の本隊から切り離された。',
     '美軍第7軍抵達西海岸的巴訥維爾，打通一條橫貫半島、寬約8公里的走廊。瑟堡方面的德軍與南方主力的聯繫被切斷。',
     '美军第7军抵达西海岸的巴讷维尔，打通一条横贯半岛、宽约8公里的走廊。瑟堡方面的德军与南方主力的联系被切断。']),
 dict(id='cherbourg', day=20, cam=[-1.55, 49.58, .03], src=['USN8', 'WP'], sfx='ww2_distant_artillery', hooks=['ww2map8'],
  t=['셰르부르 점령', 'Cherbourg falls', 'シェルブール占領', '攻占瑟堡', '攻占瑟堡'],
  d=['셰르부르의 독일군 지휘부가 항복했다. 항구 시설이 이미 파괴되어 있어 보급은 해변과 인공항구(멀베리)에 기댔다.',
     'The German command in Cherbourg surrendered. The harbor had already been wrecked, so supplies kept coming over the beaches and through the artificial harbor (Mulberry).',
     'シェルブールのドイツ軍司令部が降伏した。港の施設はすでに破壊されており、補給は海岸と人工港（マルベリー）に頼った。',
     '瑟堡的德軍指揮部投降。港口設施早已遭破壞，補給仍依靠海灘與人工港（桑樹港）。',
     '瑟堡的德军指挥部投降。港口设施早已被破坏，补给仍依靠海滩和人工港（桑树港）。']),
 dict(id='caen', day=33, cam=[-.42, 49.19, .026], src=['WP', 'WP6'], sfx='ww2_distant_artillery', hooks=['ww2map8'],
  t=['캉 북쪽 시가 진입', 'Into northern Caen', 'カーン北側の市街へ', '進入康城北部', '进入卡昂北部'],
  d=['영국 1군단이 8일 북쪽에서 공격을 시작해 이날 오른강 서쪽의 캉 시가를 확보했다. 강 건너편은 독일군이 지켰다.',
     'British I Corps attacked from the north on the 8th and by this day held the part of Caen west of the Orne. German troops still held the far bank.',
     '英第1軍団は8日に北から攻撃を始め、この日までにオルヌ川西側のカーン市街を確保した。対岸はドイツ軍が守っていた。',
     '英軍第1軍8日從北面發動攻擊，到這天已控制奧恩河以西的康城市區。對岸仍由德軍防守。',
     '英军第1军8日从北面发起进攻，到这天已控制奥恩河以西的卡昂市区。对岸仍由德军防守。']),
 dict(id='stlo', day=42, cam=[-.8, 49.13, .036], src=['WP', 'WP6'], sfx='ww2_distant_artillery', hooks=['ww2map8'],
  t=['생로 점령, 캉 남쪽 공격', 'Saint-Lô taken, attack south of Caen', 'サン＝ロー占領、カーン南方の攻撃', '攻占聖洛，康城以南的進攻', '攻占圣洛，卡昂以南的进攻'],
  d=['미군이 도로가 모이는 생로에 들어갔다. 같은 날 영국 8군단은 캉 동쪽에서 남쪽으로 공격을 시작했다. 산울타리로 나뉜 들판이 기갑부대의 움직임을 묶고 있었다.',
     'US troops entered Saint-Lô, where the main roads meet. The same day British VIII Corps began an attack southward from east of Caen. Fields divided by hedgerows were holding back the armor.',
     '米軍が道路の集まるサン＝ローに入った。同じ日、英第8軍団はカーンの東から南へ攻撃を始めた。生け垣で区切られた畑が機甲部隊の動きを縛っていた。',
     '美軍進入道路交會的聖洛。同一天，英軍第8軍從康城東側向南發動攻擊。樹籬分隔的田野限制了裝甲部隊的行動。',
     '美军进入道路交汇的圣洛。同一天，英军第8军从卡昂东侧向南发起进攻。树篱分隔的田野限制了装甲部队的行动。']),
 dict(id='cobra', day=49, cam=[-1.2, 49.08, .032], src=['USN8', 'BPc'], sfx='ww2_aircraft_pass', hooks=['ww2map8', 'ww2film9'],
  t=['코브라 작전', 'Operation Cobra', 'コブラ作戦', '眼鏡蛇行動', '眼镜蛇行动'],
  d=['페리에와 생로를 잇는 도로 남쪽에서 미 7군단이 공격했다. 계획에 잡힌 항공기는 약 2,500대, 폭격 시간은 2시간 25분이었다. 9·30·4보병사단이 먼저 들어가고 기갑사단이 뒤를 이었다.',
     'US VII Corps attacked south of the road linking Périers and Saint-Lô. The plan called for about 2,500 aircraft over 2 hours and 25 minutes. The 9th, 30th and 4th Infantry Divisions went in first, with armored divisions behind them.',
     'ペリエとサン＝ローを結ぶ道路の南で米第7軍団が攻撃した。計画された航空機は約2,500機、爆撃は2時間25分だった。第9・第30・第4歩兵師団が先に入り、機甲師団が続いた。',
     '美軍第7軍在佩里耶與聖洛之間的公路以南發動攻擊。計畫投入約2,500架飛機，轟炸2小時25分鐘。第9、30、4步兵師先行突入，裝甲師隨後跟進。',
     '美军第7军在佩里耶与圣洛之间的公路以南发起进攻。计划投入约2,500架飞机，轰炸2小时25分钟。第9、30、4步兵师先行突入，装甲师随后跟进。']),
 dict(id='avranches', day=55, cam=[-1.25, 48.85, .045], src=['BP7', 'BP'], sfx='ww2_tracked_vehicle', hooks=['ww2map8'],
  t=['아브랑슈 돌파', 'Through Avranches', 'アヴランシュ突破', '突破阿弗朗什', '突破阿夫朗什'],
  d=['기갑부대가 아브랑슈를 지나 그 남쪽의 퐁토보에 닿았다. 브르타뉴와 남쪽 평야로 가는 길이 열렸다.',
     'Armored columns passed Avranches and reached Pontaubault to its south. The roads to Brittany and the southern plains lay open.',
     '機甲部隊がアヴランシュを抜け、その南のポントーボーに達した。ブルターニュと南の平野へ向かう道が開いた。',
     '裝甲部隊穿過阿弗朗什，抵達其南方的蓬托博。通往布列塔尼與南方平原的道路就此打開。',
     '装甲部队穿过阿夫朗什，抵达其南方的蓬托博。通往布列塔尼和南方平原的道路就此打开。']),
 dict(id='mortain', day=62, cam=[-1.0, 48.7, .05], src=['BP24', 'BP8'], sfx='ww2_tracked_vehicle', hooks=['ww2map8'],
  t=['모르탱 반격', 'Counterattack at Mortain', 'モルタンの反撃', '莫爾坦反擊', '莫尔坦反击'],
  d=['독일군이 기갑부대를 모아 모르탱에서 아브랑슈 쪽으로 반격했다. 미 30보병사단이 고지를 지키며 버텼다.',
     'German armor massed and struck from Mortain toward Avranches. The US 30th Infantry Division held on to the high ground.',
     'ドイツ軍は機甲部隊を集め、モルタンからアヴランシュへ向けて反撃した。米第30歩兵師団は高地を守って持ちこたえた。',
     '德軍集結裝甲部隊，從莫爾坦朝阿弗朗什方向反擊。美軍第30步兵師堅守高地。',
     '德军集结装甲部队，从莫尔坦向阿夫朗什方向反击。美军第30步兵师坚守高地。']),
 dict(id='chambois', day=74, cam=[.0, 48.83, .034], src=['BP11'], sfx='ww2_distant_artillery', hooks=['ww2map8'],
  t=['샹부아에서 만나다', 'The link-up at Chambois', 'シャンボワでの合流', '會師尚布瓦', '会师尚布瓦'],
  d=['저녁 7시 45분, 미 90보병사단과 폴란드 1기갑사단의 부대가 샹부아에서 만났다. 팔레즈와 아르장탕 사이의 독일군이 포위망 안에 놓였다.',
     'At 19:45, elements of the US 90th Infantry Division and the Polish 1st Armoured Division met at Chambois. German troops between Falaise and Argentan were inside the pocket.',
     '19時45分、米第90歩兵師団とポーランド第1機甲師団の部隊がシャンボワで合流した。ファレーズとアルジャンタンの間のドイツ軍は包囲の中に置かれた。',
     '19時45分，美軍第90步兵師與波蘭第1裝甲師的部隊在尚布瓦會合。法萊斯與阿讓唐之間的德軍陷入包圍圈。',
     '19时45分，美军第90步兵师与波兰第1装甲师的部队在尚布瓦会合。法莱斯与阿让唐之间的德军陷入包围圈。']),
 dict(id='paris', day=80, cam=[1.9, 48.85, .075], src=['USN8', 'BP12'], sfx='ww2_tracked_vehicle', hooks=['ww2map8', 'ww2film9', 'ww1map2'],
  t=['파리 해방', 'Liberation of Paris', 'パリ解放', '巴黎解放', '巴黎解放'],
  d=['르클레르의 프랑스 2기갑사단과 미 4보병사단이 파리에 들어갔고 독일군 수비대가 항복했다. 전선은 센강에 닿았다.',
     'Leclerc’s French 2nd Armored Division and the US 4th Infantry Division entered Paris, and the German garrison surrendered. The front had reached the Seine.',
     'ルクレールのフランス第2機甲師団と米第4歩兵師団がパリに入り、ドイツ軍守備隊が降伏した。戦線はセーヌ川に達した。',
     '勒克萊爾的法國第2裝甲師與美軍第4步兵師進入巴黎，德軍守備隊投降。戰線推進到塞納河。',
     '勒克莱尔的法国第2装甲师与美军第4步兵师进入巴黎，德军守备队投降。战线推进到塞纳河。']),
 dict(id='antwerp', day=90, cam=[3.9, 50.5, .12], src=['VC13', 'SL9', 'BP15'], sfx='ww2_tracked_vehicle', hooks=['ww1map4'],
  t=['안트베르펜 도착', 'Antwerp is reached', 'アントウェルペン到達', '抵達安特衛普', '抵达安特卫普'],
  d=['영국 11기갑사단이 안트베르펜에 들어갔다. 부두는 대체로 온전했지만, 바다로 이어지는 스헬더강 하구는 아직 독일군이 지켰다.',
     'The British 11th Armoured Division entered Antwerp. The docks were largely intact, but German troops still held the Scheldt estuary that led to the sea.',
     '英第11機甲師団がアントウェルペンに入った。埠頭はおおむね無傷だったが、海へ通じるスヘルデ川の河口はまだドイツ軍が守っていた。',
     '英軍第11裝甲師進入安特衛普。碼頭大致完好，但通往大海的斯海爾德河口仍由德軍防守。',
     '英军第11装甲师进入安特卫普。码头大体完好，但通往大海的斯海尔德河口仍由德军防守。']),
 dict(id='border', day=96, cam=[4.9, 49.75, .115], src=['BP15', 'BP'], sfx='ww2_distant_artillery', hooks=['ww2map8', 'ww1map4'],
  t=['독일 국경 앞', 'Before the German border', 'ドイツ国境を前に', '逼近德國邊界', '逼近德国边界'],
  d=['연합군 전선이 벨기에와 룩셈부르크를 지나 독일 국경 가까이에 이르렀다. 보급은 아직 수백 km 뒤의 노르망디에서 올라오고 있었다.',
     'The Allied front had crossed Belgium and Luxembourg and stood close to the German border. Supplies were still coming up from Normandy, hundreds of kilometers behind.',
     '連合軍の戦線はベルギーとルクセンブルクを抜け、ドイツ国境の近くに達した。補給はまだ数百km後方のノルマンディーから運ばれていた。',
     '盟軍戰線越過比利時與盧森堡，逼近德國邊界。補給仍從數百公里後方的諾曼第運來。',
     '盟军战线越过比利时和卢森堡，逼近德国边界。补给仍从数百公里后方的诺曼底运来。']),
]
# ───── 편제 ───── 이름은 틀에 번호를 끼워 만든다
def od(n): return '%d%s' % (n, 'th' if 10 < n % 100 < 14 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th'))
NAT = dict(us=('미', 'US', '米', '美軍', '美军'), uk=('영', 'British', '英', '英軍', '英军'), ca=('캐나다', 'Canadian', 'カナダ', '加拿大', '加拿大'), fr=('프랑스', 'French', 'フランス', '法國', '法国'), pl=('폴란드', 'Polish', 'ポーランド', '波蘭', '波兰'), de=('독일', 'German', 'ドイツ', '德軍', '德军'))
KIND = dict(inf=('보병사단', 'Infantry Division', '歩兵師団', '步兵師', '步兵师'), arm=('기갑사단', 'Armored Division', '機甲師団', '裝甲師', '装甲师'), air=('공수사단', 'Airborne Division', '空挺師団', '空降師', '空降师'), sspz=('SS기갑사단', 'SS Panzer Division', 'SS装甲師団', '黨衛軍裝甲師', '党卫军装甲师'), sspg=('SS기갑척탄병사단', 'SS Panzergrenadier Division', 'SS装甲擲弾兵師団', '黨衛軍裝甲擲彈兵師', '党卫军装甲掷弹兵师'))
def name(nat, k, n):
    a, b = NAT[nat], KIND[k]; en = b[1]
    if nat in ('uk', 'ca', 'pl'): en = en.replace('Armored', 'Armoured')
    if nat == 'de' and k == 'arm': en = 'Panzer Division'
    ja = b[2] if not (nat == 'de' and k == 'arm') else '装甲師団'
    if k[:2] == 'ss': return ['%s SS %d%s' % (a[0], n, b[0][2:]), '%s %s %s' % (a[1], od(n), en), '%sSS第%d%s' % (a[2], n, ja[2:]), '%s黨衛軍第%d%s' % (a[3], n, b[3][3:]), '%s党卫军第%d%s' % (a[4], n, b[4][3:])]
    return ['%s %d%s' % (a[0], n, b[0]), '%s %s %s' % (a[1], od(n), en), '%s第%d%s' % (a[2], n, ja), '%s第%d%s' % (a[3], n, b[3]), '%s第%d%s' % (a[4], n, b[4])]
B = dict(utah=['유타', 'Utah', 'ユタ', '猶他', '犹他'], omaha=['오마하', 'Omaha', 'オマハ', '奧馬哈', '奥马哈'], gold=['골드', 'Gold', 'ゴールド', '黃金', '黄金'], juno=['주노', 'Juno', 'ジュノー', '朱諾', '朱诺'], sword=['소드', 'Sword', 'ソード', '寶劍', '剑'], orne=['오른강 교두보', 'Orne bridgehead', 'オルヌ橋頭堡', '奧恩河橋頭堡', '奥恩河桥头堡'])
def U(id, nat, k, n, cmd, track, end=None, arr=None, beach=None, str_=None, wpn=(), src=('WL',), nm=None, no=None, ask=0):
    return dict(id=id, side='ax' if nat == 'de' else 'al', nat=nat, kind=k, layer='land', n=nm or name(nat, k, n), no=str(no if no is not None else n), cmd=cmd, track=track, from_=track[0][0], to=end if end is not None else 96, arr=arr, beach=B.get(beach), str=str_, wpn=list(wpn), src=list(src), ask=ask)
def cm(*a): return [list(x) for x in a]
UN = [
 U('us4', 'us', 'inf', 4, cm((0, 'Raymond O. Barton')), [[0, -1.22, 49.41], [12, -1.35, 49.5], [20, -1.5, 49.6], [34, -1.28, 49.27], [48, -1.24, 49.18], [55, -1.2, 48.85], [62, -1.05, 48.72], [71, -.5, 48.6], [80, 2.38, 48.84], [90, 4.55, 49.75], [96, 5.85, 50.15]], arr=0, beach='utah', wpn=['m4', 'lcvp']),
 U('us1', 'us', 'inf', 1, cm((0, 'Clarence R. Huebner')), [[0, -.86, 49.35], [7, -.82, 49.13], [34, -.85, 49.12], [48, -1.3, 49.19], [55, -1.25, 48.75], [62, -.78, 48.35], [75, -.35, 48.58], [80, 2.35, 48.5], [90, 4.0, 50.3], [96, 5.7, 50.62]], arr=0, beach='omaha', wpn=['m4', 'lcvp']),
 U('us29', 'us', 'inf', 29, cm((0, 'Charles H. Gerhardt')), [[0, -.94, 49.365], [7, -1.03, 49.21], [42, -1.08, 49.13], [55, -1.02, 49.03], [62, -.98, 48.88], [71, -.85, 48.72], [80, -4.35, 48.52], [96, -4.45, 48.52]], arr=0, beach='omaha', wpn=['m4', 'lcvp']),
 U('us82', 'us', 'air', 82, cm((0, 'Matthew B. Ridgway')), [[0, -1.33, 49.41], [12, -1.52, 49.38], [34, -1.5, 49.3]], end=36, arr=0, beach='utah', wpn=['c47'], ask=1),
 U('us101', 'us', 'air', 101, cm((0, 'Maxwell D. Taylor')), [[0, -1.24, 49.36], [7, -1.24, 49.31], [21, -1.3, 49.31]], end=34, arr=0, beach='utah', wpn=['c47'], ask=1),
 U('us2a', 'us', 'arm', 2, cm((0, 'Edward H. Brooks')), [[3, -.9, 49.29], [25, -.85, 49.2], [48, -1.14, 49.17], [55, -1.12, 48.96], [62, -1.1, 48.76], [71, .9, 48.66], [80, 1.1, 49.2], [90, 3.3, 50.55], [96, 5.3, 50.85]], arr=3, beach='omaha', wpn=['m4']),
 U('us3a', 'us', 'arm', 3, cm((17, 'Leroy H. Watson'), (62, 'Maurice Rose')), [[17, -1.0, 49.24], [48, -1.19, 49.2], [55, -1.22, 48.78], [62, -1.0, 48.66], [71, -.25, 48.66], [80, 2.55, 48.5], [90, 4.45, 50.3], [96, 5.85, 50.55]], arr=17, beach='omaha', wpn=['m4']),
 U('us4a', 'us', 'arm', 4, cm((35, 'John S. Wood')), [[35, -1.35, 49.34], [48, -1.48, 49.26], [55, -1.4, 48.66], [62, -2.6, 47.8], [71, 1.75, 47.95], [80, 3.75, 48.2], [90, 5.4, 48.7], [96, 5.85, 48.62]], arr=35, beach='utah', wpn=['m4', 'p47']),
 U('uk3', 'uk', 'inf', 3, cm((0, 'Thomas G. Rennie'), (8, 'Lashmer G. Whistler')), [[0, -.33, 49.27], [34, -.34, 49.24], [48, -.24, 49.2], [62, -.85, 48.93], [71, -.7, 48.84], [80, .8, 49.15], [96, 1.4, 49.25]], arr=0, beach='sword', wpn=['m4', 'belfast']),
 U('uk50', 'uk', 'inf', 50, cm((0, 'D. A. H. Graham')), [[0, -.6, 49.31], [12, -.62, 49.2], [48, -.66, 49.13], [62, -.66, 48.99], [71, -.5, 48.88], [80, .95, 49.1], [90, 4.0, 50.9], [96, 5.1, 51.05]], arr=0, beach='gold', wpn=['m4', 'belfast']),
 U('uk6', 'uk', 'air', 6, cm((0, 'Richard N. Gale')), [[0, -.235, 49.235], [70, -.2, 49.26], [80, .22, 49.4]], end=88, arr=0, beach='orne', wpn=['c47'], ask=1),
 U('uk7a', 'uk', 'arm', 7, cm((2, 'G. W. E. J. Erskine')), [[2, -.7, 49.27], [6, -.76, 49.17], [42, -.38, 49.2], [62, -.6, 49.02], [80, .75, 49.2], [90, 3.6, 50.85], [96, 4.15, 51.15]], arr=6, beach='gold', wpn=['m4']),
 U('uk11', 'uk', 'arm', 11, cm((7, 'G. P. B. Roberts')), [[7, -.55, 49.27], [25, -.52, 49.2], [42, -.28, 49.2], [55, -.82, 49.0], [62, -.84, 48.9], [71, -.62, 48.82], [80, 1.0, 49.05], [90, 4.35, 51.12], [96, 5.2, 51.1]], arr=7, beach='juno', wpn=['m4']),
 U('ca3', 'ca', 'inf', 3, cm((0, 'Rodney F. L. Keller')), [[0, -.43, 49.29], [25, -.46, 49.24], [34, -.43, 49.21], [48, -.37, 49.15], [62, -.34, 49.14], [71, -.14, 49.0], [75, .05, 48.96], [80, .9, 49.25], [90, 1.65, 50.3], [96, 1.85, 50.75]], arr=0, beach='juno', wpn=['m4', 'belfast']),
 U('pl1', 'pl', 'arm', 1, cm((62, 'Stanisław Maczek')), [[62, -.36, 49.18], [71, -.05, 49.03], [74, .13, 48.84], [80, .45, 49.25], [90, 2.25, 50.5], [96, 3.5, 51.05]], arr=62, wpn=['m4']),
 U('fr2', 'fr', 'arm', 2, cm((56, 'Philippe Leclerc')), [[56, -1.4, 48.8], [62, -1.2, 48.62], [68, .05, 48.62], [75, -.05, 48.68], [80, 2.3, 48.85], [90, 4.2, 48.2], [96, 5.3, 48.3]], arr=56, wpn=['m4']),
 U('de352', 'de', 'inf', 352, cm((0, 'Dietrich Kraiss')), [[0, -.95, 49.28], [7, -1.05, 49.14], [42, -1.08, 49.07], [49, -1.06, 49.04]], end=49, str_=['병력 약 12,000명', 'about 12,000 troops', '兵力約12,000人', '兵力約12,000人', '兵力约12,000人'], src=['WN'], ask=1),
 U('de716', 'de', 'inf', 716, cm((0, 'Wilhelm Richter')), [[0, -.44, 49.21], [5, -.39, 49.16]], end=12, str_=['병력 약 7,000명', 'about 7,000 troops', '兵力約7,000人', '兵力約7,000人', '兵力约7,000人'], src=['WN'], ask=1),
 U('de709', 'de', 'inf', 709, cm((0, 'Karl-Wilhelm von Schlieben')), [[0, -1.4, 49.5], [12, -1.5, 49.58], [20, -1.62, 49.64]], end=20, str_=['병력 약 12,320명', 'about 12,320 troops', '兵力約12,320人', '兵力約12,320人', '兵力约12,320人'], src=['WN', 'WP5']),
 U('de21', 'de', 'arm', 21, cm((0, 'Edgar Feuchtinger')), [[0, -.35, 49.11], [12, -.3, 49.15], [48, -.18, 49.1], [62, -.58, 48.87], [71, -.3, 48.82]], end=75, str_=['전차 146대, 돌격포 50문', '146 tanks, 50 assault guns', '戦車146両、突撃砲50門', '戰車146輛、突擊砲50門', '坦克146辆、突击炮50门'], wpn=['p4'], src=['WN', 'WP5'], ask=1),
 U('de12', 'de', 'sspz', 12, [], [[1, -.47, 49.15], [25, -.45, 49.16], [34, -.37, 49.13], [62, -.25, 49.02], [71, -.13, 48.86]], end=75, wpn=['panther', 'p4'], src=['WP5'], ask=1),
 U('delehr', 'de', 'arm', 0, [], [[3, -.68, 49.15], [25, -.76, 49.05], [35, -1.2, 49.2], [48, -1.22, 49.12]], end=50, wpn=['panther', 'p4'], src=['WP5'], no='L', nm=['독일 기갑교도사단', 'German Panzer Lehr Division', 'ドイツ装甲教導師団', '德軍裝甲教導師', '德军装甲教导师'], ask=1),
 U('de17', 'de', 'sspg', 17, [], [[5, -1.28, 49.24], [25, -1.31, 49.22], [48, -1.35, 49.14], [55, -1.05, 48.86], [62, -.9, 48.64], [83, 4.6, 48.95], [88, 5.9, 49.1], [96, 6.07, 49.0]], src=['XC9', 'BP24', 'LO3']),
 U('de2s', 'de', 'sspz', 2, [], [[12, -.98, 49.03], [25, -1.0, 49.02], [34, -1.27, 49.2], [48, -1.4, 49.15], [55, -1.05, 48.85], [62, -.84, 48.66], [70, .05, 48.8], [75, .2, 48.87], [76, .41, 49.02]], end=76, wpn=['panther', 'p4'], src=['XC10', 'BP24', 'BP27']),
]
def X(id, side, nat, layer, sym, no, n, d, track, end, cmd=None, wpn=(), src=(), ask=0, str_=None): return dict(id=id, side=side, nat=nat, kind=sym, layer=layer, n=n, no=no, d=d, cmd=cm((track[0][0], cmd)) if cmd else [], track=track, from_=track[0][0], to=end, wpn=list(wpn), src=list(src), ask=ask, str=str_)
UN += [
 X('wntf', 'al', 'us', 'sea', 'fleet', 'W', ['서부 해군기동부대', 'Western Naval Task Force', '西部海軍任務部隊', '西部海軍特遣艦隊', '西部海军特混舰队'], ['유타와 오마하의 미군 상륙을 맡았다. 전함 3척, 순양함 8척, 구축함 28척, 모니터함 1척.', 'Carried and covered the US landings on Utah and Omaha: 3 battleships, 8 cruisers, 28 destroyers and 1 monitor.', 'ユタとオマハの米軍上陸を担当。戦艦3隻、巡洋艦8隻、駆逐艦28隻、モニター艦1隻。', '負責美軍在猶他與奧馬哈的登陸。戰艦3艘、巡洋艦8艘、驅逐艦28艘、淺水重砲艦1艘。', '负责美军在犹他和奥马哈的登陆。战列舰3艘、巡洋舰8艘、驱逐舰28艘、浅水重炮舰1艘。'], [[0, -1.02, 49.62]], 24, 'Alan G. Kirk', ['texas', 'lcvp'], ['WN']),
 X('entf', 'al', 'uk', 'sea', 'fleet', 'E', ['동부 해군기동부대', 'Eastern Naval Task Force', '東部海軍任務部隊', '東部海軍特遣艦隊', '东部海军特混舰队'], ['골드, 주노, 소드의 영국군과 캐나다군 상륙을 맡았다. 전함 2척, 순양함 12척, 구축함 37척, 모니터함 1척.', 'Carried and covered the British and Canadian landings on Gold, Juno and Sword: 2 battleships, 12 cruisers, 37 destroyers and 1 monitor.', 'ゴールド、ジュノー、ソードの英軍とカナダ軍の上陸を担当。戦艦2隻、巡洋艦12隻、駆逐艦37隻、モニター艦1隻。', '負責英軍與加拿大軍在黃金、朱諾、寶劍的登陸。戰艦2艘、巡洋艦12艘、驅逐艦37艘、淺水重砲艦1艘。', '负责英军和加拿大军在黄金、朱诺、剑滩的登陆。战列舰2艘、巡洋舰12艘、驱逐舰37艘、浅水重炮舰1艘。'], [[0, -.3, 49.58]], 24, 'Philip Vian', ['belfast', 'lcvp'], ['WN']),
 X('texas', 'al', 'us', 'sea', 'bb', 'BB-35', ['전함 텍사스', 'USS Texas', '戦艦テキサス', '德克薩斯號戰艦', '得克萨斯号战列舰'], ['오마하 서쪽에서 05시 50분부터 34분 동안 푸앵트 뒤 오크 포대에 14인치 포탄 255발을 쏘았다.', 'From off western Omaha she opened fire at 05:50 and sent 255 fourteen-inch shells at the Pointe du Hoc battery in 34 minutes.', 'オマハ西側の沖から05時50分に砲撃を始め、34分間でポアント・デュ・オック砲台に14インチ砲弾255発を撃った。', '在奧馬哈西側外海，05時50分起34分鐘內向奧克角砲台發射255發14吋砲彈。', '在奥马哈西侧外海，05时50分起34分钟内向奥克角炮台发射255发14英寸炮弹。'], [[0, -.98, 49.46], [12, -.95, 49.5], [16, -1.0, 49.75], [19, -1.58, 49.79]], 20, None, ['texas'], ['TX']),
 X('belfast', 'al', 'uk', 'sea', 'ca', 'C35', ['순양함 벨파스트', 'HMS Belfast', '巡洋艦ベルファスト', '貝爾法斯特號巡洋艦', '贝尔法斯特号巡洋舰'], ['05시 30분 포문을 열어 베르쉬르메르의 독일군 포대를 눌렀다. 골드와 주노 해변을 지원한 포격부대의 지휘함이었다.', 'She opened fire at 05:30 and suppressed the German battery at Ver-sur-Mer, as headquarters ship of the bombardment force off Gold and Juno.', '05時30分に砲撃を始め、ヴェール＝シュル＝メールのドイツ軍砲台を制圧した。ゴールドとジュノーを支援した砲撃部隊の司令艦。', '05時30分開火，壓制韋爾叙梅爾的德軍砲台。她是支援黃金與朱諾海灘的砲擊部隊旗艦。', '05时30分开火，压制滨海韦尔的德军炮台。她是支援黄金和朱诺海滩的炮击部队旗舰。'], [[0, -.5, 49.43]], 34, None, ['belfast'], ['BF']),
 X('mulb', 'al', 'uk', 'sea', 'port', 'B', ['인공항구 멀베리 B', 'Mulberry B', '人工港マルベリーB', '人工港「桑樹B」', '人工港“桑树B”'], ['아로망슈 앞바다에 콘크리트 함과 부교를 이어 만든 항구.', 'A harbor off Arromanches built from concrete caissons and floating piers.', 'アロマンシュ沖にコンクリート製ケーソンと浮き桟橋をつないでつくった港。', '在阿羅芒什外海以混凝土沉箱和浮動碼頭連接而成的港口。', '在阿罗芒什外海用混凝土沉箱和浮动码头连接而成的港口。'], [[4, -.62, 49.365]], 96, None, [], ['MBB', 'XC10']),
 X('trp', 'al', 'us', 'air', 'trans', 'C-47', ['공수부대 수송기', 'Airborne transports', '空挺輸送機', '空降運輸機', '空降运输机'], ['코탕탱 반도를 서쪽에서 가로질러 82·101공수사단의 낙하산병 13,000명 이상을 내려놓았다.', 'They crossed the Cotentin from the west and delivered more than 13,000 paratroopers of the 82nd and 101st.', 'コタンタン半島を西から横切り、第82・第101空挺師団の降下兵13,000人以上を降ろした。', '從西側飛越科唐坦半島，空投第82、101空降師傘兵13,000多人。', '从西侧飞越科唐坦半岛，空投第82、101空降师伞兵13,000多人。'], [[0, -1.72, 49.45]], 1, None, ['c47'], ['WN']),
 X('af9', 'al', 'us', 'air', 'fighter', '9', ['미 9공군', 'US Ninth Air Force', '米第9空軍', '美國第9航空軍', '美国第9航空队'], ['전투폭격기로 미군 지상부대를 지원했다.', 'Its fighter-bombers supported US ground forces.', '戦闘爆撃機で米軍地上部隊を支援した。', '以戰鬥轟炸機支援美軍地面部隊。', '以战斗轰炸机支援美军地面部队。'], [[0, -1.35, 49.75], [25, -1.0, 49.4], [48, -1.1, 49.25], [55, -1.15, 49.0], [62, -1.2, 48.85], [75, .4, 48.6], [80, 1.9, 48.6], [96, 4.9, 49.3]], 96, None, ['p47', 'c47'], ['BP'], 1),
 X('taf2', 'al', 'uk', 'air', 'fighter', '2', ['영 2전술공군', 'RAF Second Tactical Air Force', '英第2戦術空軍', '英國第2戰術航空軍', '英国第2战术航空队'], ['타이푼 전투폭격기로 지상부대를 지원했고, 미군 전선에도 출격했다.', 'Its Typhoon fighter-bombers supported ground forces, including on the US front.', 'タイフーン戦闘爆撃機で地上部隊を支援し、米軍の戦線の支援にも飛んだ。', '以颱風式戰鬥轟炸機支援地面部隊，也曾飛往美軍戰線支援。', '以台风式战斗轰炸机支援地面部队，也曾飞往美军战线支援。'], [[0, -.25, 49.65], [25, -.5, 49.4], [55, -.5, 49.25], [75, .0, 49.1], [80, .7, 49.35], [90, 3.0, 50.3], [96, 4.2, 50.8]], 96, None, [], ['BP24']),
 X('lf3', 'ax', 'de', 'air', 'fighter', '3', ['독일 3항공함대', 'Luftflotte 3', 'ドイツ第3航空艦隊', '德國第3航空隊', '德国第3航空队'], ['서부의 독일 공군을 지휘했다.', 'Commanded the German air force in the west.', '西部のドイツ空軍を指揮した。', '指揮西線德國空軍。', '指挥西线德国空军。'], [[0, 1.4, 48.95], [62, 2.2, 49.0], [75, 2.9, 49.15], [80, 3.7, 49.4], [90, 6.2, 50.1], [96, 7.0, 50.3]], 96, None, ['fw190'], ['XC7']),
]
# ───── 군단과 집단군 ───── 지도를 멀리서 볼 때 사단을 대신한다(hq = 1). 차례가 곧 보이는 차례이고 한 번에 일곱까지만 보인다. 지휘관은 문서를 읽은 것만 적는다
def HQ(id, nat, kind, no, n, d, track, end, src, cmd=()): u = X(id, 'ax' if nat == 'de' else 'al', nat, 'land', kind, no, n, d, track, end, None, (), src); u['hq'] = 1; u['cmd'] = cm(*cmd); return u
UN += [
 HQ('ag21', 'uk', 'group', '21', ['연합군 21집단군', '21st Army Group', '連合軍第21軍集団', '盟軍第21集團軍群', '盟军第21集团军群'], ['노르망디에 상륙한 연합군 지상부대를 지휘했다.', 'Commanded the Allied ground forces that landed in Normandy.', 'ノルマンディーに上陸した連合軍地上部隊を指揮した。', '指揮在諾曼第登陸的盟軍地面部隊。', '指挥在诺曼底登陆的盟军地面部队。'], [[2, -.54, 49.285], [20, -.6, 49.31], [48, -.6, 49.31], [62, -.55, 49.2], [71, -.45, 49.05], [80, .7, 49.15], [90, 3.6, 50.6], [96, 4.2, 50.8]], 96, ['BP1', 'VC6'], [(2, 'Bernard L. Montgomery')]),
 HQ('agb', 'de', 'group', 'B', ['독일 B집단군', 'German Army Group B', 'ドイツB軍集団', '德軍B集團軍群', '德军B集团军群'], ['노르망디 전선의 독일군을 이끈 집단군.', 'The army group that led the German forces on the Normandy front.', 'ノルマンディー戦線のドイツ軍を率いた軍集団。', '統率諾曼第戰線德軍的集團軍群。', '统率诺曼底战线德军的集团军群。'], [[0, 1.73, 49.08], [70, 1.73, 49.08], [80, 3.3, 49.45], [90, 5.5, 50.65], [96, 6.3, 51.0]], 96, ['XC7', 'BP27']),
 HQ('ag12', 'us', 'group', '12', ['미 12집단군', 'US 12th Army Group', '米第12軍集団', '美軍第12集團軍群', '美军第12集团军群'], ['8월 1일 정오부터 미 1군과 3군을 이끌었다.', 'Led the US First and Third Armies from noon on August 1.', '8月1日正午から米第1軍と第3軍を率いた。', '自8月1日正午起統率美軍第1、第3集團軍。', '自8月1日正午起统率美军第1、第3集团军。'], [[56, -1.3, 49.05], [71, -.7, 48.3], [80, 1.5, 48.3], [90, 4.2, 49.2], [96, 5.0, 49.5]], 96, ['BP18'], [(56, 'Omar N. Bradley')]),
 HQ('de84', 'de', 'corps', 'LXXXIV', ['독일 84군단', 'German LXXXIV Corps', 'ドイツ第84軍団', '德軍第84軍', '德军第84军'], ['노르망디 해안을 지키던 독일 군단.', 'The German corps that held the Normandy coast.', 'ノルマンディー海岸を守っていたドイツの軍団。', '駐守諾曼第海岸的德軍軍級部隊。', '驻守诺曼底海岸的德军军级部队。'], [[0, -1.08, 49.1], [25, -1.25, 49.02], [48, -1.25, 48.97], [55, -1.0, 48.86], [62, -.78, 48.72], [71, -.25, 48.82], [75, .15, 48.86]], 75, ['WN', 'BP27']),
 HQ('us7c', 'us', 'corps', 'VII', ['미 7군단', 'US VII Corps', '米第7軍団', '美軍第7軍', '美军第7军'], ['유타 해변에 상륙한 미군 군단.', 'The US corps that landed on Utah.', 'ユタ・ビーチに上陸した米軍の軍団。', '在猶他海灘登陸的美軍軍級部隊。', '在犹他海滩登陆的美军军级部队。'], [[0, -1.3, 49.42], [12, -1.45, 49.47], [20, -1.55, 49.58], [27, -1.3, 49.28], [48, -1.22, 49.18], [55, -1.15, 48.85], [62, -1.02, 48.74], [71, -.4, 48.58], [80, 2.45, 48.55], [89, 3.95, 50.42], [93, 5.5, 50.6], [96, 5.9, 50.58]], 96, ['WN', 'BPp'], [(0, 'J. Lawton Collins')]),
 HQ('uk30', 'uk', 'corps', 'XXX', ['영 30군단', 'British XXX Corps', '英第30軍団', '英軍第30軍', '英军第30军'], ['골드 해변에 상륙한 영국 군단.', 'The British corps that landed on Gold.', 'ゴールド・ビーチに上陸した英軍の軍団。', '在黃金海灘登陸的英軍軍級部隊。', '在黄金海滩登陆的英军军级部队。'], [[0, -.6, 49.31], [12, -.64, 49.2], [48, -.66, 49.13], [62, -.7, 48.98], [71, -.5, 48.86], [80, 1.25, 49.0], [89, 4.3, 50.8], [96, 5.3, 51.05]], 96, ['WN', 'VC13']),
 HQ('us5c', 'us', 'corps', 'V', ['미 5군단', 'US V Corps', '米第5軍団', '美軍第5軍', '美军第5军'], ['오마하 해변에 상륙한 미군 군단.', 'The US corps that landed on Omaha.', 'オマハ・ビーチに上陸した米軍の軍団。', '在奧馬哈海灘登陸的美軍軍級部隊。', '在奥马哈海滩登陆的美军军级部队。'], [[0, -.88, 49.34], [7, -.85, 49.17], [25, -.92, 49.12], [48, -.94, 49.1], [55, -.95, 49.0], [62, -.92, 48.87], [72, .08, 48.5], [74, .05, 48.68], [80, 2.2, 48.75], [88, 3.7, 50.05], [91, 4.95, 49.72], [96, 6.05, 49.75]], 96, ['WN', 'BP27', 'BPp'], [(0, 'Leonard T. Gerow')]),
 HQ('uk1', 'uk', 'corps', 'I', ['영 1군단', 'British I Corps', '英第1軍団', '英軍第1軍', '英军第1军'], ['주노와 소드 해변에 상륙한 영국 군단.', 'The British corps that landed on Juno and Sword.', 'ジュノーとソードに上陸した英軍の軍団。', '在朱諾與寶劍海灘登陸的英軍軍級部隊。', '在朱诺和剑滩登陆的英军军级部队。'], [[0, -.33, 49.28], [34, -.32, 49.24], [62, -.2, 49.2], [71, .05, 49.12], [80, .45, 49.35], [88, .6, 49.62], [96, .4, 49.6]], 96, ['WN', 'VC8', 'BPp'], [(0, 'John T. Crocker')]),
]
# ───── 길 ───── lift 1 = 공중. 모두 모식도
RT = [
 dict(id='r-us', layer='air', side='al', lift=1, from_=0, to=1.5, ll=[[-2.45, 50.45], [-2.75, 50.05], [-2.5, 49.72], [-1.9, 49.5], [-1.35, 49.41], [-.9, 49.55], [-1.0, 50.3]]),
 dict(id='r-uk', layer='air', side='al', lift=1, from_=0, to=1.5, ll=[[-.5, 50.7], [-.12, 50.1], [-.12, 49.6], [-.23, 49.24]]),
 dict(id='r-cob', layer='air', side='al', lift=1, from_=48.4, to=50.5, ll=[[-1.5, 50.6], [-1.3, 49.9], [-1.2, 49.15]]),
 dict(id='r-u', layer='sea', side='al', lift=0, from_=0, to=24, ll=[[-.85, 50.45], [-.9, 50.1], [-1.05, 49.7], [-1.14, 49.46]]),
 dict(id='r-o', layer='sea', side='al', lift=0, from_=0, to=24, ll=[[-.85, 50.45], [-.84, 50.05], [-.84, 49.7], [-.86, 49.4]]),
 dict(id='r-g', layer='sea', side='al', lift=0, from_=0, to=96, ll=[[-.85, 50.45], [-.74, 50.05], [-.64, 49.7], [-.6, 49.38]]),
 dict(id='r-j', layer='sea', side='al', lift=0, from_=0, to=24, ll=[[-.85, 50.45], [-.66, 50.05], [-.5, 49.7], [-.45, 49.37]]),
 dict(id='r-s', layer='sea', side='al', lift=0, from_=0, to=24, ll=[[-.85, 50.45], [-.58, 50.05], [-.36, 49.7], [-.31, 49.33]]),
 dict(id='r-ch', layer='sea', side='al', lift=0, from_=41, to=96, ll=[[-1.15, 50.55], [-1.35, 50.2], [-1.6, 49.72]]),
]
# ───── 지명 ───── z = 보이기 시작하는 거리(작을수록 가까이서만)
PL = [[-.36, 49.183, .2, 'Caen', '캉', 'カーン', '康城', '卡昂'], [-1.62, 49.64, .3, 'Cherbourg', '셰르부르', 'シェルブール', '瑟堡', '瑟堡'], [-1.09, 49.116, .1, 'Saint-Lô', '생로', 'サン＝ロー', '聖洛', '圣洛'], [-.703, 49.277, .05, 'Bayeux', '바이외', 'バイユー', '巴約', '巴约'], [-1.243, 49.303, .05, 'Carentan', '카랑탕', 'カランタン', '卡朗唐', '卡朗唐'], [-1.356, 48.685, .1, 'Avranches', '아브랑슈', 'アヴランシュ', '阿弗朗什', '阿夫朗什'], [-.94, 48.648, .06, 'Mortain', '모르탱', 'モルタン', '莫爾坦', '莫尔坦'], [-.2, 48.893, .09, 'Falaise', '팔레즈', 'ファレーズ', '法萊斯', '法莱斯'], [-.017, 48.744, .06, 'Argentan', '아르장탕', 'アルジャンタン', '阿讓唐', '阿让唐'], [.107, 48.806, .04, 'Chambois', '샹부아', 'シャンボワ', '尚布瓦', '尚布瓦'], [-.889, 48.838, .045, 'Vire', '비르', 'ヴィール', '維爾', '维尔'], [-1.445, 49.048, .05, 'Coutances', '쿠탕스', 'クータンス', '庫唐斯', '库唐斯'], [.107, 49.494, .2, 'Le Havre', '르아브르', 'ル・アーヴル', '勒阿弗爾', '勒阿弗尔'], [1.1, 49.443, .2, 'Rouen', '루앙', 'ルーアン', '盧昂', '鲁昂'], [2.352, 48.857, .9, 'Paris', '파리', 'パリ', '巴黎', '巴黎'], [.199, 48.008, .2, 'Le Mans', '르망', 'ル・マン', '勒芒', '勒芒'], [1.909, 47.903, .2, 'Orléans', '오를레앙', 'オルレアン', '奧爾良', '奥尔良'], [-1.678, 48.117, .2, 'Rennes', '렌', 'レンヌ', '雷恩', '雷恩'], [-4.486, 48.39, .3, 'Brest', '브레스트', 'ブレスト', '布雷斯特', '布雷斯特'], [-1.553, 47.218, .3, 'Nantes', '낭트', 'ナント', '南特', '南特'], [4.402, 51.219, .3, 'Antwerp', '안트베르펜', 'アントウェルペン', '安特衛普', '安特卫普'], [4.352, 50.847, .5, 'Brussels', '브뤼셀', 'ブリュッセル', '布魯塞爾', '布鲁塞尔'], [5.571, 50.633, .2, 'Liège', '리에주', 'リエージュ', '列日', '列日'], [6.13, 49.611, .3, 'Luxembourg', '룩셈부르크', 'ルクセンブルク', '盧森堡', '卢森堡'], [4.034, 49.258, .25, 'Reims', '랭스', 'ランス', '漢斯', '兰斯'], [5.383, 49.16, .2, 'Verdun', '베르됭', 'ヴェルダン', '凡爾登', '凡尔登'], [6.176, 49.12, .2, 'Metz', '메스', 'メス', '梅斯', '梅斯'], [6.084, 50.776, .25, 'Aachen', '아헨', 'アーヘン', '亞琛', '亚琛'], [6.96, 50.938, .5, 'Cologne', '쾰른', 'ケルン', '科隆', '科隆'], [1.855, 50.951, .25, 'Calais', '칼레', 'カレー', '加萊', '加来'], [-1.404, 50.909, .3, 'Southampton', '사우샘프턴', 'サウサンプトン', '南安普敦', '南安普敦'], [-.128, 51.507, .9, 'London', '런던', 'ロンドン', '倫敦', '伦敦'],
      [-1.11, 49.435, .045, 'Utah', '유타 해변', 'ユタ・ビーチ', '猶他海灘', '犹他海滩', 1], [-.87, 49.385, .045, 'Omaha', '오마하 해변', 'オマハ・ビーチ', '奧馬哈海灘', '奥马哈海滩', 1], [-.57, 49.352, .045, 'Gold', '골드 해변', 'ゴールド・ビーチ', '黃金海灘', '黄金海滩', 1], [-.44, 49.345, .045, 'Juno', '주노 해변', 'ジュノー・ビーチ', '朱諾海灘', '朱诺海滩', 1], [-.28, 49.315, .045, 'Sword', '소드 해변', 'ソード・ビーチ', '寶劍海灘', '剑滩', 1],
      [-.3, 50.15, .6, 'English Channel', '영국 해협', 'イギリス海峡', '英吉利海峽', '英吉利海峡', 2]]
PL = [dict(ll=[p[0], p[1]], z=p[2], n=[p[4], p[3], p[5], p[6], p[7]], k=p[8] if len(p) > 8 else 0) for p in PL]
for p in PL:
    if p['k'] == 1: p['n'][1] += ' Beach'
def fin(o):
    if 'from_' in o: o['from'] = o.pop('from_')
    return o
W('normandy-1944.json', dict(_='tools/build_data.py 가 만든 파일. 글과 숫자는 그 파일에서 고친다', id='normandy-1944', start='1944-06-06', last=96, theater='theater-west.json', fronts='fronts-normandy.json', box=[-11, 46.4, 13, 53.6], src=SRC, events=[fin(e) for e in EV], units=[fin(u) for u in UN], routes=[fin(r) for r in RT], places=PL))
# ───── 무기 제원 ───── 값은 언어와 상관없는 숫자와 단위만 적는다. 이름표는 app.js 의 SPEC
WP = [
 dict(id='m4', layer='land', side='al', sil='tank', n=['M4 셔먼 전차', 'M4 Sherman', 'M4シャーマン', 'M4雪曼戰車', 'M4谢尔曼坦克'], src=['M4'], spec=[['mass', '30.3–38.1 t'], ['len', '5.84–6.27 m'], ['wid', '2.62–3.00 m'], ['hei', '2.74–2.97 m'], ['crew', '5'], ['gun', '75 mm M3'], ['ammo', '90–104'], ['hullF', '50.8 mm (56°)'], ['turF', '76.2 mm'], ['pow', '350–400 hp'], ['spd', '35–48 km/h'], ['rng', '160–240 km']],
  d=['서방 연합군이 가장 널리 쓴 전차. 여러 형식을 아우른 범위이며, 장갑은 초기 75mm형 기준이다.', 'The most widely used tank of the Western Allies. Figures span several variants; armor is for the early 75 mm type.', '西側連合軍が最も広く使った戦車。数値は複数の型を含む範囲で、装甲は初期の75mm型。', '西方盟軍使用最廣的戰車。數值為多種型號的範圍，裝甲以早期75公釐砲型為準。', '西方盟军使用最广的坦克。数值为多种型号的范围，装甲以早期75毫米炮型为准。']),
 dict(id='p4', layer='land', side='ax', sil='tank', n=['4호 전차 H형', 'Panzer IV Ausf. H', 'IV号戦車H型', '四號戰車H型', '四号坦克H型'], src=['P4'], spec=[['mass', '25.0 t'], ['len', '5.92 m (7.02 m)'], ['wid', '2.88 m'], ['hei', '2.68 m'], ['crew', '5'], ['gun', '7.5 cm KwK 40 L/48'], ['ammo', '87'], ['hullF', '80 mm'], ['turF', '50 mm'], ['pow', '300 PS'], ['spd', '38–42 km/h'], ['rng', '235–360 km']],
  d=['독일 기갑사단의 기본 전차. 괄호 안은 포신을 앞으로 둔 길이다.', 'The standard tank of German panzer divisions. Length in brackets includes the gun.', 'ドイツ装甲師団の基本戦車。かっこ内は砲身を前に向けた長さ。', '德國裝甲師的基本戰車。括號內為砲管朝前的全長。', '德国装甲师的基本坦克。括号内为炮管朝前的全长。']),
 dict(id='panther', layer='land', side='ax', sil='tank', n=['5호 전차 판터', 'Panther', 'V号戦車パンター', '五號戰車豹式', '五号坦克豹式'], src=['PV'], spec=[['mass', '44.8 t'], ['len', '6.87 m (8.66 m)'], ['wid', '3.27 m'], ['hei', '2.99 m'], ['crew', '5'], ['gun', '7.5 cm KwK 42 L/70'], ['ammo', '79'], ['arm', '16–100 mm'], ['pow', '700 PS'], ['spd', '46–55 km/h'], ['rng', '260 km']],
  d=['긴 75mm 포를 단 전차. 속도는 후기형과 초기형의 값이다.', 'A tank with a long 75 mm gun. Speeds are for late and early production.', '長砲身75mm砲を積んだ戦車。速度は後期型と初期型の値。', '配備長砲管75公釐砲的戰車。速度為後期型與早期型的數值。', '装备长身管75毫米炮的坦克。速度为后期型与早期型的数值。']),
 dict(id='lcvp', layer='sea', side='al', sil='boat', n=['LCVP 상륙정 (히긴스 보트)', 'LCVP (Higgins boat)', 'LCVP上陸用舟艇（ヒギンズ・ボート）', 'LCVP登陸艇（希金斯艇）', 'LCVP登陆艇（希金斯艇）'], src=['LC'], spec=[['len', '11.05 m'], ['wid', '3.30 m'], ['drf', '0.66 m / 0.91 m'], ['mass', '8.2 t'], ['crew', '4'], ['cap', '36'], ['cargo', '3.7 t'], ['gun', '2 × 7.62 mm'], ['pow', '225 hp'], ['spd', '12 kn (22 km/h)']],
  d=['앞문을 내려 병력과 차량을 해변에 내려놓는 상륙정. 흘수는 앞과 뒤의 값이다.', 'A landing craft that put troops and vehicles ashore over its bow ramp. Draft is given forward and aft.', '前の扉を倒して兵員と車両を海岸に降ろす舟艇。喫水は前部と後部の値。', '放下艇首跳板，將人員與車輛送上海灘的登陸艇。吃水為艇首與艇尾的數值。', '放下艇首跳板，将人员和车辆送上海滩的登陆艇。吃水为艇首与艇尾的数值。']),
 dict(id='texas', layer='sea', side='al', sil='ship', n=['전함 텍사스 (BB-35)', 'USS Texas (BB-35)', '戦艦テキサス（BB-35）', '德克薩斯號戰艦（BB-35）', '得克萨斯号战列舰（BB-35）'], src=['TX'], spec=[['disp', '28,822 t'], ['len', '175 m'], ['wid', '29.02 m'], ['drf', '9.02 m'], ['gun', '10 × 356 mm'], ['sec', '6 × 127 mm'], ['belt', '152–305 mm'], ['spd', '21 kn (39 km/h)']],
  d=['오마하 해변을 지원한 미국 전함. 배수량은 만재 상태이다.', 'The US battleship that supported Omaha. Displacement is at full load.', 'オマハ・ビーチを支援した米戦艦。排水量は満載時。', '支援奧馬哈海灘的美國戰艦。排水量為滿載值。', '支援奥马哈海滩的美国战列舰。排水量为满载值。']),
 dict(id='belfast', layer='sea', side='al', sil='ship', n=['순양함 벨파스트', 'HMS Belfast', '巡洋艦ベルファスト', '貝爾法斯特號巡洋艦', '贝尔法斯特号巡洋舰'], src=['BF'], spec=[['disp', '14,900 t'], ['len', '186.99 m'], ['wid', '19.3 m'], ['drf', '5.56 m / 6.02 m'], ['gun', '12 × 152 mm'], ['sec', '12 × 102 mm'], ['belt', '114 mm'], ['spd', '32 kn (59 km/h)']],
  d=['골드와 주노 해변을 지원한 영국 순양함. 제원은 1939년 취역 때의 값이다.', 'The British cruiser that supported Gold and Juno. Figures are as commissioned in 1939.', 'ゴールドとジュノーを支援した英巡洋艦。諸元は1939年就役時の値。', '支援黃金與朱諾海灘的英國巡洋艦。諸元為1939年服役時的數值。', '支援黄金和朱诺海滩的英国巡洋舰。性能为1939年服役时的数值。']),
 dict(id='c47', layer='air', side='al', sil='trans', n=['C-47 스카이트레인 수송기', 'C-47 Skytrain', 'C-47スカイトレイン輸送機', 'C-47空中列車運輸機', 'C-47空中列车运输机'], src=['C47'], spec=[['span', '29.11 m'], ['len', '19.43 m'], ['hei', '5.18 m'], ['empty', '8,226 kg'], ['mtow', '14,061 kg'], ['crew', '4'], ['cap', '28'], ['pow', '2 × 1,200 hp'], ['spd', '360 km/h (3,000 m)'], ['rng', '2,600 km'], ['ceil', '8,000 m']],
  d=['낙하산병과 글라이더를 나른 수송기.', 'The transport that carried paratroopers and towed gliders.', '降下兵を運び、グライダーを曳いた輸送機。', '運送傘兵並牽引滑翔機的運輸機。', '运送伞兵并牵引滑翔机的运输机。']),
 dict(id='p47', layer='air', side='al', sil='fighter', n=['P-47 썬더볼트', 'P-47 Thunderbolt', 'P-47サンダーボルト', 'P-47雷霆式戰鬥機', 'P-47雷电式战斗机'], src=['P47'], spec=[['span', '12.43 m'], ['len', '11.02 m'], ['hei', '4.47 m'], ['empty', '4,536 kg'], ['mtow', '7,938 kg'], ['crew', '1'], ['gun', '8 × 12.7 mm'], ['bomb', '1,100 kg'], ['pow', '2,000 hp'], ['spd', '692 km/h (7,740 m)'], ['rng', '1,660 km'], ['ceil', '13,000 m']],
  d=['지상부대를 지원한 미국 전투폭격기. 속도는 물 분사를 쓰지 않은 값이다.', 'The US fighter-bomber used for ground support. Speed is without water injection.', '地上部隊を支援した米戦闘爆撃機。速度は水噴射なしの値。', '支援地面部隊的美國戰鬥轟炸機。速度為未使用噴水時的數值。', '支援地面部队的美国战斗轰炸机。速度为未使用喷水时的数值。']),
 dict(id='fw190', layer='air', side='ax', sil='fighter', n=['Fw 190 A-8', 'Fw 190 A-8', 'Fw 190 A-8', 'Fw 190 A-8', 'Fw 190 A-8'], src=['FW'], spec=[['span', '10.51 m'], ['len', '8.95 m'], ['hei', '3.15 m'], ['empty', '3,200 kg'], ['mtow', '4,900 kg'], ['crew', '1'], ['gun', '4 × 20 mm, 2 × 13 mm'], ['pow', '1,700 PS'], ['spd', '652 km/h (5,920 m)'], ['rng', '900–1,000 km'], ['ceil', '10,350 m']],
  d=['공랭식 엔진을 단 독일 전투기.', 'A German fighter with an air-cooled engine.', '空冷エンジンを積んだドイツの戦闘機。', '配備氣冷引擎的德國戰鬥機。', '装备气冷发动机的德国战斗机。']),
]
W('weapons.json', dict(_='tools/build_data.py 가 만든 파일', items=WP))
# ───── 재활용 훅 ───── 이미 있는 작품과 공용 자산으로 가는 길. 작품의 글과 그림을 복사하지 않고 주소로만 잇는다
L = lambda *a: list(a)
W('hooks.json', dict(_='tools/build_data.py 가 만든 파일. 재활용 훅 목록(뜻은 docs/USAN_WAR_GLOBE.md 4장)',
 atlas=dict(engine='../one-earth/globe.js', skinKey='usannote_oe_color_v1', default='atlas'),
 audio=dict(_='feat/usan-audio-v1 이 main 에 합쳐지면 on 을 true 로. 그 전에는 요청을 보내지 않는다', on=False, guard='../assets/usannote-audio-guard.js?v=1.2', script='../assets/usan-audio/usan-audio.js?v=1.2.0'),
 links=dict(
  ww2map8=dict(h='../ww2-map.html?scene=8', img='../assets/thumbs/ww2-map.webp', n=L('2차 세계대전 지도 · 노르망디', 'World War II map · Normandy', '第二次世界大戦マップ・ノルマンディー', '第二次世界大戰地圖・諾曼第', '第二次世界大战地图・诺曼底')),
  ww2film9=dict(h='../ww2-3d.html?scene=9', img='../assets/og/ww2-3d.jpg', n=L('2차 세계대전 3D · 1944년', 'World War II 3D · 1944', '第二次世界大戦3D・1944年', '第二次世界大戰3D・1944年', '第二次世界大战3D・1944年')),
  ww2map6=dict(h='../ww2-map.html?scene=6', img='../assets/thumbs/ww2-map.webp', n=L('2차 세계대전 지도 · 미드웨이', 'World War II map · Midway', '第二次世界大戦マップ・ミッドウェー', '第二次世界大戰地圖・中途島', '第二次世界大战地图・中途岛')),
  ww2map7=dict(h='../ww2-map.html?scene=7', img='../assets/thumbs/ww2-map.webp', n=L('2차 세계대전 지도 · 스탈린그라드', 'World War II map · Stalingrad', '第二次世界大戦マップ・スターリングラード', '第二次世界大戰地圖・史達林格勒', '第二次世界大战地图・斯大林格勒')),
  ww1map2=dict(h='../ww1-map.html?scene=2', img='../assets/thumbs/ww1-map.webp', n=L('1차 세계대전 지도 · 마른강', 'World War I map · The Marne', '第一次世界大戦マップ・マルヌ', '第一次世界大戰地圖・馬恩河', '第一次世界大战地图・马恩河')),
  ww1map4=dict(h='../ww1-map.html?scene=4', img='../assets/thumbs/ww1-map.webp', n=L('1차 세계대전 지도 · 베르됭과 솜', 'World War I map · Verdun and the Somme', '第一次世界大戦マップ・ヴェルダンとソンム', '第一次世界大戰地圖・凡爾登與索姆河', '第一次世界大战地图・凡尔登与索姆河')),
  midway=dict(h='../museum/naval-battles-12-3d.html?item=midway', img='../museum/img/naval-battles-12-3d-thumb.webp', n=L('12대 해전 3D · 미드웨이', '12 Naval Battles 3D · Midway', '12大海戦3D・ミッドウェー', '12大海戰3D・中途島', '12大海战3D・中途岛')),
  leyte=dict(h='../museum/naval-battles-12-3d.html?item=leyte', img='../museum/img/naval-battles-12-3d-thumb.webp', n=L('12대 해전 3D · 레이테만', '12 Naval Battles 3D · Leyte Gulf', '12大海戦3D・レイテ沖', '12大海戰3D・雷伊泰灣', '12大海战3D・莱特湾')),
  jutland=dict(h='../museum/naval-battles-12-3d.html?item=jutland', img='../museum/img/naval-battles-12-3d-thumb.webp', n=L('12대 해전 3D · 유틀란트', '12 Naval Battles 3D · Jutland', '12大海戦3D・ユトランド', '12大海戰3D・日德蘭', '12大海战3D・日德兰')),
  narr8=dict(audio=dict(ko='../audio/ww2/scene-08.mp3'), n=L('2차 세계대전 지도의 해설 듣기', 'Narration from the WWII map', '第二次世界大戦マップの解説を聞く', '收聽第二次世界大戰地圖的解說', '收听第二次世界大战地图的解说'))),
 layer=dict(sea=['jutland'])))
W('ops.json', dict(_='tools/build_data.py 가 만든 파일. 세부 메뉴에 나오는 작전', items=[
 dict(id='normandy-1944', on=1, ll=[-.7, 49.3], y=L('1944년 6월 6일 ~ 9월 10일', 'June 6 – September 10, 1944', '1944年6月6日～9月10日', '1944年6月6日～9月10日', '1944年6月6日～9月10日'), n=L('노르망디에서 서부전선까지', 'Normandy to the Western Front', 'ノルマンディーから西部戦線へ', '從諾曼第到西線', '从诺曼底到西线'), hooks=['ww2map8', 'ww2film9']),
 dict(id='pacific-1942', on=0, ll=[-177.37, 28.21], y=L('1942년 ~ 1944년', '1942 – 1944', '1942年～1944年', '1942年～1944年', '1942年～1944年'), n=L('태평양 해전', 'Naval war in the Pacific', '太平洋の海戦', '太平洋海戰', '太平洋海战'), hooks=['ww2map6', 'midway', 'leyte']),
 dict(id='eastern-1942', on=0, ll=[44.5, 48.7], y=L('1942년 ~ 1943년', '1942 – 1943', '1942年～1943年', '1942年～1943年', '1942年～1943年'), n=L('동부전선', 'The Eastern Front', '東部戦線', '東線', '东线'), hooks=['ww2map7']),
 dict(id='ww1-west', on=0, ll=[5.38, 49.16], y=L('1914년 ~ 1918년', '1914 – 1918', '1914年～1918年', '1914年～1918年', '1914年～1918年'), n=L('1차 세계대전 서부전선', 'World War I, Western Front', '第一次世界大戦 西部戦線', '第一次世界大戰西線', '第一次世界大战西线'), hooks=['ww1map2', 'ww1map4'])]))
print('events', len(EV), 'units', len(UN), 'routes', len(RT), 'places', len(PL), 'weapons', len(WP), '확인 필요', sum(1 for x in EV + UN if x.get('ask')))
