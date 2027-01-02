# kit.json 과 README.md 의 표를 만든다 → 굽고 나면 한 번 돌린다: python3 make_meta.py   (맞는지 보기만: --check)
# 삼각형·꼭짓점·용량은 ../models/stats.json(굽기 결과)에서 읽는다. 재활용 모형의 이름은 assets/heritage/heritage.json 의 확정 표기를 쓴다
import json, os, sys, re
H=os.path.dirname(os.path.abspath(__file__)); K=os.path.join(H,'..'); A=os.path.join(K,'..'); L=['ko','en','ja','zh-TW','zh-CN']
S=json.load(open(K+'/models/stats.json')); HG=json.load(open(A+'/heritage/heritage.json')); HG=HG.get('items',HG); LM={d['id']:d for d in json.load(open(A+'/fx-modules/landmarks_data.json'))['landmarks']}
def t(*a): assert len(a)==5; return dict(zip(L,a))
WORKS={'hannibal':'한니발 전쟁','vikings':'바이킹의 바닷길','persian-wars':'페르시아 전쟁','napoleon':'나폴레옹 전쟁','ottoman':'오스만 제국의 길','black-death':'흑사병의 길','imjin':'임진왜란 7년','us-civil-war':'미국 남북전쟁','polo-zhenghe':'마르코 폴로와 정화','aztec-inca':'아스테카와 잉카'}
ALL=list(WORKS)
# id, 갈래, 쓸 수 있는 해[부터, 까지], 쓰는 편, 이름, 연대, 설명, 부품 A·B 이름, 치수의 근거, 주의
N=[
('elephant','unit',[-262,-146],['hannibal'],t('카르타고의 전투 코끼리','Carthaginian war elephant','カルタゴの戦象','迦太基戰象','迦太基战象'),t('기원전 3세기','3rd century BC','紀元前3世紀','西元前3世紀','公元前3世纪'),
 t('어깨 높이 약 2.4m의 북아프리카 숲코끼리. 한니발의 코끼리가 탑을 실었는지는 확실하지 않아 탑을 따로 켠다.','A North African forest elephant, about 2.4 m at the shoulder. Whether Hannibal’s elephants carried towers is uncertain, so the tower is a separate switch.','肩の高さ約2.4mの北アフリカのマルミミゾウ。ハンニバルの象が櫓を載せたかどうかは確かでないため、櫓は別に切り替える。','肩高約2.4公尺的北非森林象。漢尼拔的戰象是否背負塔樓並不確定，因此塔樓可單獨開關。','肩高约2.4米的北非森林象。汉尼拔的战象是否背负塔楼并不确定，因此塔楼可单独开关。'),
 [t('탑','Tower','櫓','塔樓','塔楼')],'숲코끼리 어깨 높이 2.15~2.45m(warhistory.org, Carthaginian Elephants of War)','탑은 추정이다. 자마·트레비아 장면의 기본값은 끔'),
('longship','ship',[789,1066],['vikings'],t('바이킹 롱십','Viking longship','ヴァイキングのロングシップ','維京長船','维京长船'),t('9세기','9th century','9世紀','9世紀','9世纪'),
 t('9세기 곡스타 배(길이 약 23.8m, 노 32자루)를 본떴다. 용머리는 이 배에서 나온 것이 아니라 재현이다.','Modelled on the 9th-century Gokstad ship, about 23.8 m long with 32 oars. The dragon head is a reconstruction, not a find from that ship.','9世紀のゴクスタ船(全長約23.8m、櫂32本)がもと。竜頭はこの船の出土品ではなく復元である。','仿自9世紀的戈克斯塔船（長約23.8公尺，槳32支）。龍首並非該船出土，而是復原。','仿自9世纪的戈克斯塔船（长约23.8米，桨32支）。龙首并非该船出土，而是复原。'),
 [t('돛','Sail','帆','帆','帆'),t('노','Oars','櫂','槳','桨')],'곡스타 배 23.80 × 5.10m, 한쪽 널 16줄 · 노 16자루 · 방패 32장(오슬로 바이킹 배 박물관 전시품, Wikipedia·USC)','용머리와 줄무늬 돛은 추정이다'),
('trireme','ship',[-525,-322],['persian-wars'],t('아테네 삼단노선','Athenian trireme','アテナイの三段櫂船','雅典三列槳座戰船','雅典三列桨座战船'),t('기원전 5세기','5th century BC','紀元前5世紀','西元前5世紀','公元前5世纪'),
 t('복원선 올림피아스(길이 36.9m, 노 170자루)를 본떴다. 싸울 때는 돛이 아니라 노로 움직였다.','Modelled on the reconstruction Olympias: 36.9 m long, 170 oars. In battle it moved by oar, not by sail.','復元船オリンピアス(全長36.9m、櫂170本)がもと。戦うときは帆ではなく櫂で進んだ。','仿自復原船「奧林匹亞斯號」（長36.9公尺，槳170支）。作戰時靠划槳，而非風帆。','仿自复原船“奥林匹亚斯号”（长36.9米，桨170支）。作战时靠划桨，而非风帆。'),
 [t('돛','Sail','帆','帆','帆'),t('노','Oars','櫂','槳','桨')],'올림피아스 36.9 × 5.5m, 흘수 1.25m, 노 170(Hellenic Navy · Wikipedia)','살라미스 장면은 노만 켠다. 페르시아 편 함대는 편 색으로 구분한다'),
('baochuan','ship',[1405,1433],['polo-zhenghe'],t('정화의 보선','Zheng He’s treasure ship','鄭和の宝船','鄭和寶船','郑和宝船'),t('1405~1433년','1405–1433','1405〜1433年','1405～1433年','1405～1433年'),
 t('실제 크기는 밝혀지지 않았다. 길이 약 70m로 보는 추정을 따랐고, 돛대 수와 선루의 모양도 추정이다.','The real size is unknown. This follows estimates of about 70 m; the number of masts and the shape of the cabins are also conjecture.','実際の大きさは分かっていない。全長約70mとする推定に従い、帆柱の数と船楼の形も推定である。','實際尺寸不明。此處採用長約70公尺的推估，桅杆數量與船樓外形也屬推測。','实际尺寸不明。此处采用长约70米的推估，桅杆数量与船楼外形也属推测。'),
 [t('돛','Sail','帆','帆','帆')],'오천 료급 추정안 71.1 × 14.05m, 돛대 6~7(Wikipedia, Chinese treasure ship)','지도에는 길이를 적지 않는다(docs/HISTORY_10_FACT_CHECK.md 의 보선 항목과 같다)'),
('gunner_ram','unit',[1792,1815],['napoleon'],t('프랑스 포병 · 꽂을대','French gunner with rammer','フランス砲兵・込め矢','法國砲兵・推彈桿','法国炮兵・推弹杆'),t('1792~1815년','1792–1815','1792〜1815年','1792～1815年','1792～1815年'),
 t('1807년 무렵 이각모가 샤코로 바뀌었다. 장면의 해에 맞춰 모자를 바꾼다.','Around 1807 the bicorne gave way to the shako. Switch the hat to match the year of the scene.','1807年ごろ二角帽がシャコー帽に替わった。場面の年に合わせて帽子を切り替える。','1807年前後，雙角帽改為筒形軍帽。可依場景年份切換。','1807年前后，双角帽改为筒形军帽。可按场景年份切换。'),
 [t('이각모','Bicorne','二角帽','雙角帽','双角帽')],'1807년 이각모 → 샤코(Wikipedia, Uniforms of La Grande Armée). 키 1.72m','1808년 뒤 장면(이베리아·러시아·워털루)은 이각모를 끈다'),
('gunner_match','unit',[1792,1815],['napoleon'],t('프랑스 포병 · 화승대','French gunner with linstock','フランス砲兵・火縄竿','法國砲兵・火繩桿','法国炮兵・火绳杆'),t('1792~1815년','1792–1815','1792〜1815年','1792～1815年','1792～1815年'),
 t('포구에 불을 댕기는 포병. 모자는 꽂을대 포병과 같이 바꾼다.','The gunner who fires the piece. The hat switches the same way.','砲に点火する砲兵。帽子は込め矢の砲兵と同じように切り替える。','負責點火的砲兵。帽子的切換方式與推彈桿砲兵相同。','负责点火的炮兵。帽子的切换方式与推弹杆炮兵相同。'),
 [t('이각모','Bicorne','二角帽','雙角帽','双角帽')],'꽂을대 포병과 같다','1808년 뒤 장면은 이각모를 끈다'),
('cannon12','unit',[1765,1829],['napoleon'],t('그리보발 12파운드 야포','Gribeauval 12-pounder','グリボーバル12ポンド野砲','格里博瓦爾12磅野戰砲','格里博瓦尔12磅野战炮'),t('1765~1829년','1765–1829','1765〜1829年','1765～1829年','1765～1829年'),
 t('그리보발 체계에서 가장 무거운 야포. 포병 두 사람과 함께 세운다.','The heaviest field gun of the Gribeauval system. Place it with the two gunners.','グリボーバル体系で最も重い野砲。砲兵二人と並べて置く。','格里博瓦爾體系中最重的野戰砲，可與兩名砲兵一同擺放。','格里博瓦尔体系中最重的野战炮，可与两名炮兵一同摆放。'),
 [],'그리보발 체계 1765~1829년(Wikipedia). 포신과 바퀴의 세부 치수는 사진 비례로 잡은 어림','남북전쟁의 1857년식 12파운드 포와는 다른 포다'),
('janissary','unit',[1389,1683],['ottoman'],t('예니체리','Janissary','イェニチェリ','耶尼切里','耶尼切里'),t('15~17세기','15th–17th century','15〜17世紀','15～17世紀','15～17世纪'),
 t('흰 펠트 모자 뵈르크와 허리의 야타간. 이른 장면은 창, 뒤 시기는 화승총으로 바꾼다.','White felt börk and a yatagan at the sash. Use the spear for early scenes and the matchlock for later ones.','白いフェルト帽ベルクと腰のヤタガン。早い場面は槍、後の時期は火縄銃に切り替える。','頭戴白氈帽，腰佩亞特坎彎刀。早期場景用長矛，後期改用火繩槍。','头戴白毡帽，腰佩亚特坎弯刀。早期场景用长矛，后期改用火绳枪。'),
 [t('화승총','Matchlock','火縄銃','火繩槍','火绳枪')],'복식은 모식 재현. 키 1.72m','옷 빛깔은 편 색으로 물든다'),
('bombard','unit',[1453,1480],['ottoman'],t('오스만 거포','Ottoman great bombard','オスマンの巨砲','鄂圖曼巨砲','奥斯曼巨炮'),t('1464년의 포','Gun of 1464','1464年の砲','1464年的火砲','1464年的火炮'),
 t('1464년에 부은 청동 거포(길이 5.18m, 구경 약 63cm)를 본떴다. 1453년에 쓴 거포는 남아 있지 않다.','Modelled on a bronze gun cast in 1464, 5.18 m long with a bore of about 63 cm. The guns used in 1453 do not survive.','1464年に鋳造された青銅の巨砲(全長5.18m、口径約63cm)がもと。1453年に使われた巨砲は残っていない。','仿自1464年鑄造的青銅巨砲（長5.18公尺，口徑約63公分）。1453年使用的巨砲未能留存。','仿自1464年铸造的青铜巨炮（长5.18米，口径约63厘米）。1453年使用的巨炮未能留存。'),
 [],'다르다넬스 포 길이 5.18m, 구경 635mm, 16.8톤(Royal Armouries · Guinness · Wikipedia)','받침과 흙바구니는 추정이다'),
('theodosian','site',[413,1453],['vikings','ottoman','black-death'],t('테오도시우스 성벽','Theodosian Walls','テオドシウスの城壁','狄奧多西城牆','狄奥多西城墙'),t('413년','AD 413','413年','413年','413年'),
 t('해자, 낮은 벽, 외벽, 내벽으로 이어지는 한 구간. 내벽은 높이 약 12m, 탑은 18~20m이다.','One stretch: moat, low wall, outer wall and inner wall. The inner wall is about 12 m high, its towers 18–20 m.','堀、低い壁、外壁、内壁と続く一区間。内壁は高さ約12m、塔は18〜20m。','由護城河、矮牆、外牆到內牆的一段。內牆高約12公尺，塔樓高18～20公尺。','由护城河、矮墙、外墙到内墙的一段。内墙高约12米，塔楼高18～20米。'),
 [],'내벽 높이 12m · 두께 약 5m, 탑 96기 · 높이 18~20m · 간격 약 70m, 외벽 8.5~9m, 해자 너비 20m(worldhistory.org · livius.org)','문과 집의 배치는 모식이다'),
('hagia','site',[537,1700],['vikings','ottoman','black-death'],t('하기아 소피아(아야 소피아)','Hagia Sophia','ハギア・ソフィア','聖索菲亞大教堂','圣索菲亚大教堂'),t('537년','AD 537','537年','537年','537年'),
 t('돔 꼭대기까지 약 55m. 미나렛은 1453년 뒤에 세워졌으므로 따로 켠다.','About 55 m to the top of the dome. The minarets came after 1453, so they are a separate switch.','ドームの頂まで約55m。ミナレットは1453年より後に建てられたため、別に切り替える。','至穹頂頂端約55公尺。宣禮塔建於1453年之後，因此可單獨開關。','至穹顶顶端约55米。宣礼塔建于1453年之后，因此可单独开关。'),
 [t('미나렛','Minarets','ミナレット','宣禮塔','宣礼塔')],'82 × 73m, 높이 55m, 돔 지름 31~33m(worldhistory.org · Columbia MCID)','860년·1347년·1453년 장면은 미나렛을 끈다. 미나렛 넷이 모두 선 모습은 16세기 후반부터다'),
('templo','site',[1487,1521],['aztec-inca'],t('템플로 마요르(테노치티틀란)','Templo Mayor, Tenochtitlan','テンプロ・マヨール(テノチティトラン)','大神廟（特諾奇提特蘭）','大神庙（特诺奇提特兰）'),t('1487년','1487','1487年','1487年','1487年'),
 t('높이 약 45m. 마주 보아 왼쪽(북)이 비의 신 틀랄록, 오른쪽(남)이 전쟁의 신 위칠로포치틀리의 신전이다.','About 45 m high. Facing it, the shrine of the rain god Tlaloc is on the left (north) and that of the war god Huitzilopochtli on the right (south).','高さ約45m。正面から見て左(北)が雨の神トラロック、右(南)が戦の神ウィツィロポチトリの神殿。','高約45公尺。面對神廟，左側（北）是雨神特拉洛克的神殿，右側（南）是戰神威齊洛波奇特利的神殿。','高约45米。面对神庙，左侧（北）是雨神特拉洛克的神殿，右侧（南）是战神威齐洛波奇特利的神殿。'),
 [],'84 × 77m, 높이 약 45m(HMDB 현지 안내판), 북 = 틀랄록 · 남 = 위칠로포치틀리(INAH), 계단 114단은 디아스 델 카스티요가 틀라텔롤코 신전에 대해 적은 수(INAH)','채색의 세부는 추정이다'),
('machu','site',[1450,1572],['aztec-inca'],t('마추픽추','Machu Picchu','マチュ・ピチュ','馬丘比丘','马丘比丘'),t('1450년','1450','1450年','1450年','1450年'),
 t('해발 약 2,430m 산등성이에 세운 잉카의 도시. 산의 높이와 거리를 줄이고 집 수를 덜었다.','An Inca city on a ridge about 2,430 m above the sea. The mountain is compressed and there are fewer houses than in reality.','標高約2,430mの尾根に築かれたインカの都市。山の高さと距離を縮め、家の数を減らした。','建於海拔約2,430公尺山脊上的印加城市。山的高度與距離已縮小，房屋數量也有減少。','建于海拔约2,430米山脊上的印加城市。山的高度与距离已缩小，房屋数量也有减少。'),
 [],'해발과 연대는 assets/heritage/heritage.json 의 확정 값. 지형은 실측이 아니라 모식','10편 스펙에 마추픽추 핀이 아직 없다. 에스파냐군이 이곳에 온 것으로 그리지 않는다'),
('parthenon','site',[-432,1687],[],t('파르테논 신전','Parthenon','パルテノン神殿','帕德嫩神廟','帕特农神庙'),t('기원전 432년','432 BC','紀元前432年','西元前432年','公元前432年'),
 t('기원전 447년에 짓기 시작했다. 페르시아 전쟁 때에는 아직 없던 건물이다.','Work began in 447 BC. It did not yet stand during the Persian Wars.','紀元前447年に着工した。ペルシア戦争のころにはまだなかった建物である。','西元前447年動工。波希戰爭期間尚未存在。','公元前447年动工。波希战争期间尚未存在。'),
 [],'윗단 30.88 × 69.5m, 기둥 8 × 17, 높이 10.4m · 지름 1.9m(worldhistory.org · PBS)','🔴 페르시아 전쟁 편의 장면(기원전 499~478년)에는 세우지 않는다. 뒷이야기나 다른 편에서만 쓴다'),
]
kor=lambda *a:t(*a)
R=[  # 재활용: id, 원래 파일, 쓰는 편, 이름(없으면 heritage), 주의
('archer','assets/mongol-fx/cavalry.bin',['ottoman','black-death','polo-zhenghe'],t('초원의 활 기병','Steppe horse archer','草原の弓騎兵','草原弓騎兵','草原弓骑兵'),'티무르군·킵차크 칸국·원의 기병. 달리는 무리는 USN_MGL.riders'),
('lancer','assets/mongol-fx/cavalry.bin',['ottoman','black-death','polo-zhenghe'],t('초원의 창 기병','Steppe lancer','草原の槍騎兵','草原槍騎兵','草原枪骑兵'),'위와 같다'),
('steppefoot','assets/mongol-fx/cavalry.bin',['ottoman','polo-zhenghe'],t('찰갑 보병','Lamellar infantryman','小札鎧の歩兵','札甲步兵','札甲步兵'),''),
('turtle','assets/korea-fx/ships.bin',['imjin'],t('거북선','Turtle ship','亀甲船','龜甲船','龟甲船'),'길이 30m는 어림'),
('panok','assets/korea-fx/ships.bin',['imjin'],t('판옥선','Panokseon','板屋船','板屋船','板屋船'),'명량의 13척은 판옥선이다'),
('atake','assets/korea-fx/ships.bin',['imjin'],t('안택선(아타케부네)','Atakebune','安宅船','安宅船','安宅船'),''),
('seki','assets/korea-fx/ships.bin',['imjin'],t('관선(세키부네)','Sekibune','関船','關船','关船'),''),
('sungnyemun','assets/monuments/monuments-models.js',['imjin'],None,''),
('gyeongbokgung','assets/fx-modules/landmarks-3d.js',['imjin'],None,'1592년에 불탔다. 그 뒤 장면에는 세우지 않는다. 지금 모습(1867년 중건)을 본뜬 모형이다'),
('quanzhou-ship','assets/mongol-fx/mon/ship.bin',['polo-zhenghe'],None,''),
('karakorum','assets/mongol-fx/mon/karakorum.bin',['polo-zhenghe'],None,''),
('samarkand-afrasiab','assets/mongol-fx/mon/afrasiab.bin',['polo-zhenghe'],None,'1220년 이전의 모습이다. 폴로가 지나던 때에는 무너져 있었다'),
('dadu-white-stupa','assets/mongol-fx/mon/stupa.bin',['polo-zhenghe'],None,''),
('baghdad-zumurrud','assets/mongol-fx/mon/zumurrud.bin',['ottoman'],None,''),
('forbidden-city','assets/fx-modules/landmarks-3d.js',['polo-zhenghe'],None,'1420년 완공. 1405~1419년 장면에는 세우지 않는다'),
('jupiter-temple','assets/monuments/monuments-models.js',['hannibal'],None,''),
('notre-dame','assets/fx-modules/landmarks-3d.js',['black-death','napoleon'],None,''),
('cairo-citadel','assets/monuments/monuments-models.js',['ottoman','black-death','napoleon'],None,'1183년의 성채. 지금 보이는 큰 모스크는 19세기 건물이므로 모형의 돔과 첨탑이 장면의 해와 맞는지 확인한다'),
('trebuchet','assets/monuments/monuments-models.js',['black-death'],t('공성 투석기','Trebuchet','投石機','配重投石機','配重投石机'),'카파의 포위(1345~1346년)'),
('alx-persepolis','assets/alexander-fx/alexander-models.js',['persian-wars'],None,''),
('giza-pyramids','assets/fx-modules/landmarks-3d.js',['napoleon'],None,''),
('brandenburg','assets/monuments/monuments-models.js',['napoleon'],None,''),
('caravel','assets/monuments/monuments-models.js',['aztec-inca'],None,''),
('nao-santa-maria','assets/monuments/monuments-models.js',['aztec-inca'],t('나오선(카라크)','Nao (carrack)','ナオ船(カラック)','拿屋船（克拉克帆船）','拿屋船（克拉克帆船）'),'콜럼버스의 산타마리아호 모형을 시대가 가까운 큰 배로 쓴다'),
('potosi','assets/monuments/monuments-models.js',['aztec-inca'],None,'1545년 뒤의 장면에만'),
]
OWN=dict(author='usannote.com',origin='이 저장소에서 코드로 만든 모형',third_party=[],photos=0,rights='© 우산노트 · 이용 범위는 terms.html 2장을 따른다')
def build():
    items=[]
    for id,kind,yrs,works,name,when,about,parts,basis,note in N:
        s=S['models'][id]; f=lambda q:dict(tris=q['i']//3,verts=q['n'])
        items.append(dict(id=id,new=1,kind=kind,years=yrs,works=works,name=name,when=when,about=about,parts=dict(zip('AB',parts)),size=[round(s['near']['x'][1]-s['near']['x'][0],2),round(s['near']['H']-(0 if kind!='site' else 0),2),round(s['near']['z'][1]-s['near']['z'][0],2)],near=dict(f(s['near']),file=f'models/{id}.bin',bytes=s['bytes']),map=f(s['map']),draws=1,basis=basis,note=note,license=dict(OWN)))
    for id,src,works,name,note in R:
        h=HG.get(id,{}); nm=name or (dict(zip(L,h['n'])) if 'n' in h else {l:LM[id]['name'][l.lower()] for l in L}); items.append(dict(id=id,new=0,works=works,name=nm,**({'when':dict(zip(L,h['y']))} if h.get('y') and not name else {}),source=src,draws=1,note=note,license=dict(OWN,origin='이 저장소의 기존 모형을 읽어서 쓴다')))
    return dict(version='1.0.0',made='2027-01-02',languages=L,works=WORKS,limits=dict(near_tris=50000,map_tris=12000,draws=1),texture=dict(files=['assets/mongol-fx/tex/pbr-a.webp','assets/mongol-fx/tex/pbr-n.webp'],note='몽골 편의 재질판. 저장소의 make_textures.py 가 계산해 그린 그림이며 외부 사진은 없다'),tools=[dict(name='NumPy',license='BSD-3-Clause'),dict(name='scikit-image',license='BSD-3-Clause'),dict(name='fast-simplification',license='MIT')],tools_note='굽기 도구로만 쓰고 파일에는 들어가지 않는다',map_bytes=S['map_bytes'],items=items)
def fmt(n): return f'{n:,}'
def tables(J):
    a=['| 모형 | 가까이 △ | 지도용 △ | 드로우콜 | 파일 | 실물 크기(가로×높이×세로 m) | 쓰는 편 |','|---|---:|---:|---:|---:|---|---|']; n=[i for i in J['items'] if i['new']]
    for i in n: a.append(f"| {i['name']['ko']} `{i['id']}` | {fmt(i['near']['tris'])} | {fmt(i['map']['tris'])} | 1 | {i['near']['bytes']//1024:,} KB | {i['size'][0]:g} × {i['size'][1]:g} × {i['size'][2]:g} | {' · '.join(WORKS[w] for w in i['works']) or '— (아래 주의)'} |")
    a.append(f"| **합계 {len(n)}종** | **{fmt(sum(i['near']['tris'] for i in n))}** | **{fmt(sum(i['map']['tris'] for i in n))}** | **{len(n)}** | **{sum(i['near']['bytes'] for i in n)//1024:,} KB** + 지도용 {J['map_bytes']//1024:,} KB | | |")
    b=['| 편 | 새 모형 | 재활용 |','|---|---|---|']
    for w in ALL: b.append(f"| {WORKS[w]} `{w}` | {', '.join(i['name']['ko'] for i in J['items'] if i['new'] and w in i['works']) or '—'} | {', '.join(i['name']['ko'] for i in J['items'] if not i['new'] and w in i['works']) or '—'} |")
    c=['| 모형 | 주의 | 치수의 근거 |','|---|---|---|']+[f"| {i['name']['ko']} | {i['note']} | {i['basis']} |" for i in n]; d=['| 재활용 모형 | 원래 파일 | 주의 |','|---|---|---|']+[f"| {i['name']['ko']} `{i['id']}` | `{i['source']}` | {i['note'] or '—'} |" for i in J['items'] if not i['new']]
    return dict(COUNT='\n'.join(a),WORKS='\n'.join(b),BASIS='\n'.join(c),REUSE='\n'.join(d))
if __name__=='__main__':
    J=build(); bad=[]
    for i in J['items']:
        for k in('name','when','about'):
            if k in i and (set(i[k])!=set(L) or not all(i[k].values())): bad.append((i['id'],k))
        if i['new'] and (i['near']['tris']>J['limits']['near_tris'] or i['map']['tris']>J['limits']['map_tris']): bad.append((i['id'],'한도 넘음',i['near']['tris'],i['map']['tris']))
        if not i['new'] and not os.path.exists(os.path.join(A,'..',i['source'])): bad.append((i['id'],'원본 없음'))
    js=json.dumps(J,ensure_ascii=False,indent=1)+'\n'; p=K+'/README.md'; md=open(p,encoding='utf8').read(); m2=md
    for k,v in tables(J).items(): m2=re.sub(rf'(<!-- {k} -->\n).*?(\n<!-- /{k} -->)',lambda m:m.group(1)+v+m.group(2),m2,flags=re.S)
    if '--check' in sys.argv:
        if not os.path.exists(K+'/kit.json') or open(K+'/kit.json',encoding='utf8').read()!=js or m2!=md: bad.append(('kit.json·README.md 가 굽기 결과와 다르다',))
    else: open(K+'/kit.json','w',encoding='utf8').write(js); open(p,'w',encoding='utf8').write(m2)
    print('문제',bad or '없음','· 새',sum(i['new'] for i in J['items']),'· 재활용',sum(1-i['new'] for i in J['items'])); sys.exit(bool(bad))
