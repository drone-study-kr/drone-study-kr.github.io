#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""북유럽 신화 대지도의 글·지명·장면별 이동 경로 원본

  python3 scripts/build_myth_norse_atlas.py            assets/myth-norse/atlas/ 의 atlas.json · norse.json · engine.json 을 쓴다
  python3 scripts/build_myth_norse_atlas.py --check    세 파일이 이 원본과 같은지만 본다

세계와 장면의 제목·설명·출처는 assets/myth-norse/norse.json 에 있고 여기에는 대지도에만 있는 것을 둔다.
경로는 지나는 점만 적으면 curve() 가 부드럽게 잇는다. [경도, 위도]는 가상의 지도 좌표다. 규격은 docs/MYTH_NORSE_SPEC.md 8장.
"""
import json, os, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = os.path.join(ROOT, 'assets', 'myth-norse', 'atlas')
DIFF = []


def save(name, text):
    p = os.path.join(OUT, name)
    if '--check' in sys.argv:
        if not os.path.exists(p) or open(p, encoding='utf-8').read() != text:
            DIFF.append(name)
    else:
        open(p, 'w', encoding='utf-8').write(text)


L=['ko','en','ja','zh-TW','zh-CN']
def T(*a):
    assert len(a)==5,a; return dict(zip(L,a))
def R(w,at): return {'w':w,'at':at}
A={'schema':'usannote-myth-atlas/1','id':'norse-atlas','status':'draft',
 'title':T('북유럽 신화: 아홉 세계 대지도','Norse Myth: Atlas of the Nine Worlds','北欧神話 九つの世界の大地図','北歐神話：九個世界大地圖','北欧神话：九个世界大地图'),
 'note':T('산·강·해안과 지명의 자리는 모식이다. 에다에서 방향을 알 수 있는 곳은 동쪽의 요툰헤임, 남쪽의 무스펠헤임, 북쪽 아래의 헬이며, 거인은 바다 바깥 기슭에 산다.',
  'Mountains, rivers, coasts and place positions are schematic. The Eddas give directions only for Jotunheim (east), Muspelheim (south) and Hel (down and north), and set the giants on the outer shores of the sea.',
  '山や川、海岸、地名の位置は模式である。エッダから方角が分かるのは東のヨトゥンヘイム、南のムスペルヘイム、北の下方のヘルで、巨人は海の外側の岸に住む。',
  '山川、海岸與地名位置皆為示意。《埃達》中能看出方位的，只有東方的約頓海姆、南方的穆斯貝爾海姆與北方下面的赫爾；巨人則住在海的外側岸邊。',
  '山川、海岸与地名位置皆为示意。《埃达》中能看出方位的，只有东方的约顿海姆、南方的穆斯贝尔海姆和北方下面的赫尔；巨人则住在海的外侧岸边。'),
 'noteRefs':[R('gyl','4, 8, 46, 52'),R('vsp','52')],
 'seats':{ # norse.json 의 세계: 이름표 자리 [경도, 위도]
  'midgard':[-.6,-6.4],'asgard':[.4,11.6],'yggdrasil':[-2.9,2.7],'vanaheim':[-25.2,2.0],'alfheim':[20.0,17.6],'jotunheim':[24.4,-1.0],'svartalfheim':[-22.0,-15.6],'niflheim':[-.6,19.4],'muspelheim':[3.6,-22.0],'hel':[-23.0,19.9],'valhalla':[-.6,8.5]}}
P=[]
def place(id,ll,lv,h,name,text,refs): P.append({'id':id,'ll':ll,'level':lv,'h':h,'name':name,'text':text,'refs':refs})
place('serpent',[-9.4,-9.5],1,.9,T('요르문간드','Jormungandr','ヨルムンガンド','耶夢加得','耶梦加得'),
 T('로키의 아들인 큰 뱀이다. 바다에 던져진 뒤 모든 땅을 둘러쌀 만큼 자라 제 꼬리를 물었다.','A great serpent, child of Loki. Cast into the sea, it grew until it circled all the lands and bit its own tail.','ロキの子である大蛇。海に投げ込まれた後、すべての大地を取り巻くほどに育ち、自分の尾をかんだ。','洛基之子，一條巨蛇。被拋入海中後長到環繞所有陸地，咬住自己的尾巴。','洛基之子，一条巨蛇。被抛入海中后长到环绕所有陆地，咬住自己的尾巴。'),[R('gyl','34')])
place('bifrost',[3.9,3.2],1,3.4,T('비프로스트','Bifrost','ビフレスト','畢佛洛斯特','比弗罗斯特'),
 T('땅과 하늘을 잇는 세 가지 빛깔의 다리다. 무스펠의 무리가 건너는 날 무너진다.','The three-coloured bridge between earth and sky. It will break on the day the riders of Muspel cross it.','大地と天を結ぶ三色の橋。ムスペルの軍勢が渡る日に崩れ落ちる。','連接大地與天空的三色之橋。穆斯貝爾大軍踏過的那一天，它將斷裂。','连接大地与天空的三色之桥。穆斯贝尔大军踏过的那一天，它将断裂。'),[R('gyl','13'),R('grm','44')])
place('urd',[-2.0,1.95],2,.3,T('우르드의 샘','Urd’s Well','ウルズの泉','烏爾德之泉','乌尔德之泉'),
 T('세계수 뿌리 곁의 샘이다. 신들이 날마다 이곳에 모여 재판을 연다.','A spring at the root of the world tree, where the gods meet each day to give judgment.','世界樹の根元の泉。神々は毎日ここに集まり裁きを行う。','世界樹根旁的泉水。眾神每天聚在此處裁決事務。','世界树根旁的泉水。众神每天聚在此处裁决事务。'),[R('gyl','15'),R('vsp','19')])
place('gladsheim',[.95,9.5],3,.8,T('글라드스헤임','Gladsheim','グラズヘイム','格拉茲海姆','格拉兹海姆'),
 T('신들의 자리 열둘과 오딘의 높은 자리가 있는 금빛 전당이다.','The golden hall that holds the twelve seats of the gods and Odin’s high seat.','神々の十二の席とオーディンの高座がある黄金の館。','設有眾神十二席位與奧丁高座的金色殿堂。','设有众神十二席位与奥丁高座的金色殿堂。'),[R('gyl','14'),R('grm','8')])
place('vingolf',[2.1,8.35],3,.6,T('빙골프','Vingolf','ヴィーンゴールヴ','溫戈爾夫','温戈尔夫'),
 T('여신들을 위해 지은 아름다운 전당이다.','The fair hall built for the goddesses.','女神たちのために建てられた美しい館。','為女神們建造的美麗殿堂。','为女神们建造的美丽殿堂。'),[R('gyl','14')])
place('bilskirnir',[-2.3,9.5],3,.8,T('빌스키르니르','Bilskirnir','ビルスキールニル','畢爾斯基爾尼爾','比尔斯基尔尼尔'),
 T('토르의 땅 스루드방에 있는 집이다. 방이 540개로, 가장 큰 집이라고 한다.','Thor’s house in his land of Thrudvang. It is said to be the largest of houses, with 540 rooms.','トールの地スルーズヴァングにある館。540の部屋を持つ最大の館とされる。','索爾領地斯魯德萬格的宅邸，據說有540個房間，是最大的房屋。','索尔领地斯鲁德万格的宅邸，据说有540个房间，是最大的房屋。'),[R('gyl','21'),R('grm','4, 24')])
place('breidablik',[1.9,10.5],3,.6,T('브레이다블리크','Breidablik','ブレイザブリク','布列達布利克','布列达布利克'),
 T('발드르의 집이다. 더러운 것은 이곳에 들어올 수 없다.','Baldr’s home. Nothing unclean may enter it.','バルドルの館。けがれたものはここに入れない。','巴德爾的住所，不潔之物不得進入。','巴德尔的住所，不洁之物不得进入。'),[R('gyl','17, 22'),R('grm','12')])
place('himinbjorg',[3.0,7.25],3,.7,T('히민비요르그','Himinbjorg','ヒミンビョルグ','希敏約格','希敏约格'),
 T('비프로스트가 하늘에 닿는 곳에 있는 헤임달의 집이다.','Heimdall’s home, where Bifrost meets the sky.','ビフレストが天に届く所にあるヘイムダルの館。','海姆達爾的住所，位於畢佛洛斯特與天空相接之處。','海姆达尔的住所，位于比弗罗斯特与天空相接之处。'),[R('gyl','17, 27'),R('grm','13')])
place('vigrid',[3.0,-4.6],2,.3,T('비그리드 들판','Vigrid','ヴィーグリーズの野','維格利德平原','维格利德平原'),
 T('마지막 날에 신들과 수르트의 무리가 맞서는 들판이다. 어디에 있는지는 나오지 않는다.','The plain where the gods and Surt’s host meet on the last day. Its location is not given.','最後の日に神々とスルトの軍勢が相対する野。どこにあるかは記されていない。','末日時眾神與蘇爾特大軍對陣的平原。書中沒有說明它在何處。','末日时众神与苏尔特大军对阵的平原。书中没有说明它在何处。'),[R('vaf','18'),R('gyl','55')])
place('utgard',[27.6,-3.4],2,1.1,T('우트가르드','Utgard','ウートガルズ','烏特加德','乌特加德'),
 T('토르가 동쪽 바다를 건너 찾아간 거인의 성이다.','The giants’ stronghold that Thor reached after crossing the sea eastward.','トールが東の海を渡って訪ねた巨人の城。','索爾向東渡海後抵達的巨人城堡。','索尔向东渡海后抵达的巨人城堡。'),[R('gyl','46-48')])
place('mimir',[18.6,-.6],2,.3,T('미미르의 샘','Mimir’s Well','ミーミルの泉','密米爾之泉','密米尔之泉'),
 T('서리 거인 쪽으로 뻗은 뿌리 아래의 샘이다. 오딘은 한쪽 눈을 맡기고 이 물을 마셨다.','The well beneath the root that reaches the frost giants. Odin left an eye as the price of a drink.','霜の巨人の方へ伸びる根の下の泉。オーディンは片目を預けてこの水を飲んだ。','位於伸向霜巨人的樹根下。奧丁留下一隻眼睛，換得一口泉水。','位于伸向霜巨人的树根下。奥丁留下一只眼睛，换得一口泉水。'),[R('gyl','15')])
place('thrymheim',[22.6,6.2],3,.9,T('스림헤임','Thrymheim','スリュムヘイム','索列姆海姆','索列姆海姆'),
 T('산속에 있는 스카디의 집이다. 바다를 좋아한 남편 뇨르드는 오래 머물지 못했다.','Skadi’s home in the mountains. Her husband Njord, who loved the sea, could not stay for long.','山中にあるスカジの館。海を好む夫ニョルズは長くとどまれなかった。','斯卡蒂位於山中的家。喜愛大海的丈夫尼約德無法久留。','斯卡蒂位于山中的家。喜爱大海的丈夫尼约德无法久留。'),[R('gyl','23'),R('grm','11')])
place('ironwood',[19.8,-6.6],2,.3,T('철의 숲','Ironwood','鉄の森','鐵森林','铁森林'),
 T('미드가르드 동쪽의 숲이다. 늙은 거인 여인이 늑대 모습의 아들들을 낳았다.','A forest east of Midgard, where an old giantess bore sons in the shape of wolves.','ミズガルズの東の森。老いた女巨人が狼の姿の息子たちを産んだ。','位於米德加爾特東方的森林。年老的女巨人在此生下狼形的兒子們。','位于米德加尔特东方的森林。年老的女巨人在此生下狼形的儿子们。'),[R('gyl','12'),R('grm','39')])
place('hvergelmir',[-8.4,17.6],2,.3,T('흐베르겔미르','Hvergelmir','フヴェルゲルミル','赫瓦格密爾','赫瓦格密尔'),
 T('니플헤임 가운데의 샘이다. 여러 강이 여기서 흘러나오고, 니드호그가 뿌리를 갉는다.','The spring in the middle of Niflheim. Many rivers flow from it, and Nidhogg gnaws the root above.','ニヴルヘイムの中央の泉。多くの川がここから流れ、ニーズヘッグが根をかじる。','尼福爾海姆中央的泉水。許多河流由此流出，尼德霍格在此啃咬樹根。','尼福尔海姆中央的泉水。许多河流由此流出，尼德霍格在此啃咬树根。'),[R('gyl','4, 15'),R('grm','26')])
place('gjallarbru',[-20.4,14.45],2,.5,T('걀라르 다리','Gjallar Bridge','ギャッラルの橋','加拉爾橋','加拉尔桥'),
 T('헬로 가는 강 위의 다리다. 빛나는 금으로 지붕을 이었고 모드구드라는 처녀가 지킨다.','The bridge over the river on the way to Hel. It is thatched with shining gold and guarded by the maiden Modgud.','ヘルへ向かう川に架かる橋。輝く黄金で屋根を葺き、モーズグズという乙女が守る。','通往赫爾途中跨越河流的橋，以閃亮的黃金覆頂，由少女莫德古德看守。','通往赫尔途中跨越河流的桥，以闪亮的黄金覆顶，由少女莫德古德看守。'),[R('gyl','52')])
place('eljudnir',[-20.6,17.7],2,.9,T('엘류드니르','Eljudnir','エーリューズニル','埃琉德尼爾','埃琉德尼尔'),
 T('헬이 다스리는 전당이다. 담이 매우 높고 문이 크다.','The hall of Hel, with towering walls and great gates.','ヘルが治める館。壁はきわめて高く、門は大きい。','赫爾統治的殿堂，圍牆極高，大門宏偉。','赫尔统治的殿堂，围墙极高，大门宏伟。'),[R('gyl','34')])
place('forge',[-20.9,-12.9],2,.5,T('난쟁이의 대장간','Forge of the Dwarfs','小人の鍛冶場','矮人的鍛造場','矮人的锻造场'),
 T('난쟁이들이 글레이프니르를 만든 곳이다. 망치를 만든 대장간의 자리는 책에 나오지 않는다.','Where the dwarfs made Gleipnir. The books do not say where the hammer was forged.','小人たちがグレイプニルを作った所。槌を鍛えた場所は書物に記されていない。','矮人製作格萊普尼爾的地方。書中沒有說明鎚子是在哪裡鍛造的。','矮人制作格莱普尼尔的地方。书中没有说明锤子是在哪里锻造的。'),[R('gyl','35'),R('skl','')])
A['places']=P
S=lambda *a:[[t,T(*x)] for t,x in a]
A['steps']=[
 S((0,('니플헤임에서 얼어붙은 강의 찬 기운이 남쪽으로 흐른다.','From Niflheim the chill of frozen rivers drifts south.','ニヴルヘイムから、凍てつく川の冷気が南へ流れる。','凍結河流的寒氣從尼福爾海姆向南流動。','冻结河流的寒气从尼福尔海姆向南流动。')),
   (34,('무스펠헤임의 불티가 날아와 그 얼음을 녹인다. 거기서 이미르가 생긴다.','Sparks fly up from Muspelheim and melt the ice. From the thaw comes Ymir.','ムスペルヘイムの火の粉が飛来し、その氷を溶かす。そこからユミルが生まれる。','穆斯貝爾海姆的火星飛來融化冰霜，尤彌爾由此誕生。','穆斯贝尔海姆的火星飞来融化冰霜，尤弥尔由此诞生。')),
   (62,('보르의 세 아들이 바닷가를 걷다가 나무 두 그루를 찾아 첫 사람 아스크와 엠블라를 만든다.','The three sons of Bor walk the shore, find two trees and make the first people, Ask and Embla.','ボルの三人の息子が浜辺を歩き、二本の木から最初の人間アスクとエンブラを作る。','包爾的三個兒子走在海岸，用兩棵樹造出最初的人類阿斯克與恩布拉。','包尔的三个儿子走在海岸，用两棵树造出最初的人类阿斯克和恩布拉。'))),
 S((0,('세계수의 세 뿌리가 헬과 서리 거인과 사람의 땅 쪽으로 뻗는다.','Three roots of the world tree reach toward Hel, the frost giants and the land of people.','世界樹の三つの根が、ヘル、霜の巨人、人間の地へ伸びる。','世界樹的三條樹根伸向赫爾、霜巨人與人類之地。','世界树的三条树根伸向赫尔、霜巨人与人类之地。')),
   (42,('신들은 날마다 말을 타고 비프로스트를 건너 우르드의 샘가로 간다.','Each day the gods ride over Bifrost to Urd’s well.','神々は毎日馬に乗り、ビフレストを渡ってウルズの泉へ向かう。','眾神每天騎馬越過畢佛洛斯特，前往烏爾德之泉。','众神每天骑马越过比弗罗斯特，前往乌尔德之泉。')),
   (70,('토르는 말을 타지 않고 강물을 걸어서 건넌다.','Thor does not ride. He wades through the rivers on foot.','トールは馬に乗らず、川を歩いて渡る。','索爾不騎馬，而是徒步涉過河流。','索尔不骑马，而是徒步涉过河流。'))),
 S((0,('오딘이 바람 부는 나무에서 아홉 밤을 보낸다. 그가 어디서 왔는지는 시에 나오지 않아 길을 그리지 않았다.','Odin spends nine nights on the windswept tree. The poem does not say where he came from, so no route is drawn.','オーディンは風の吹く木で九夜を過ごす。どこから来たかは詩に記されていないため、道は描かない。','奧丁在迎風的樹上度過九夜。詩中沒有說他從何處來，因此未畫出路線。','奥丁在迎风的树上度过九夜。诗中没有说他从何处来，因此未画出路线。')),
   (48,('오딘이 룬을 집어 든다. 떠오르는 세 글자 ᚱᚢᚾ은 ‘룬’을 뜻하는 옛말 rún이다.','Odin takes up the runes. The three rising letters, ᚱᚢᚾ, spell rún, the old word for “rune”.','オーディンがルーンをつかむ。浮かび上がる三文字ᚱᚢᚾは「ルーン」を表す古語rúnである。','奧丁拾起符文。浮現的三個字母ᚱᚢᚾ拼作rún，是「符文」的古語。','奥丁拾起符文。浮现的三个字母ᚱᚢᚾ拼作rún，是“符文”的古语。'))),
 S((0,('로키가 하늘과 바다를 달리는 신을 신고 난쟁이들에게 간다.','Loki sets out for the dwarfs in shoes that run through air and over sea.','ロキは空と海を駆ける靴を履き、小人たちのもとへ向かう。','洛基穿著能在空中與海上奔跑的鞋，前往矮人那裡。','洛基穿着能在空中与海上奔跑的鞋，前往矮人那里。')),
   (44,('브로크가 쉬지 않고 풀무질을 하고, 신드리가 망치를 만든다.','Brokk works the bellows without pause while Sindri makes the hammer.','ブロックが休まずふいごを吹き、シンドリが槌を作る。','布洛克不停拉動風箱，辛德里打造鎚子。','布洛克不停拉动风箱，辛德里打造锤子。')),
   (60,('브로크가 보물 세 가지를 들고 로키와 함께 아스가르드로 향한다.','Brokk carries three treasures to Asgard together with Loki.','ブロックは三つの宝を持ち、ロキとともにアースガルズへ向かう。','布洛克帶著三件寶物，與洛基一同前往阿斯嘉特。','布洛克带着三件宝物，与洛基一同前往阿斯加德。'))),
 S((0,('스키르니르가 신들의 심부름으로 스바르트알프헤임에 간다.','Skirnir travels to Svartalfheim on an errand for the gods.','スキールニルは神々の使いとしてスヴァルトアールヴヘイムへ向かう。','史基尼爾奉眾神之命前往斯瓦塔爾夫海姆。','史基尼尔奉众神之命前往斯瓦塔尔夫海姆。')),
   (40,('난쟁이들이 만든 가는 끈을 받아 돌아온다.','He returns with the thin band made by the dwarfs.','小人たちが作った細いひもを受け取り、帰路につく。','他帶著矮人製作的細繩返回。','他带着矮人制作的细绳返回。')),
   (74,('늑대는 티르가 입에 손을 넣는 조건으로 끈을 받아들인다. 그리고 끝내 풀려나지 못한다.','The wolf accepts the band only if Tyr puts a hand in its mouth. It never breaks free.','狼はテュールが口に手を入れることを条件にひもを受け入れる。そして二度と抜け出せない。','巨狼要求提爾把手放進牠口中才肯受綁，最後再也無法掙脫。','巨狼要求提尔把手放进它口中才肯受绑，最后再也无法挣脱。'))),
 S((0,('오딘이 보낸 발키리들이 싸움터로 가서 쓰러질 전사를 고른다.','Valkyries sent by Odin ride to the battlefield and choose who will fall.','オーディンが遣わしたヴァルキューレが戦場へ向かい、倒れる戦士を選ぶ。','奧丁派出的女武神前往戰場，挑選將戰死的勇士。','奥丁派出的女武神前往战场，挑选将战死的勇士。')),
   (38,('뽑힌 전사들이 발할라로 향한다.','The chosen warriors make their way to Valhalla.','選ばれた戦士たちがヴァルハラへ向かう。','被選中的勇士前往瓦爾哈拉。','被选中的勇士前往瓦尔哈拉。')),
   (74,('전사들은 날마다 뜰로 나가 겨루고 나란히 돌아와 앉는다.','Each day they march out to fight, then return and sit side by side.','戦士たちは毎日中庭で戦い、戻って並んで座る。','勇士們每天到庭院比武，再回來並肩而坐。','勇士们每天到庭院比武，再回来并肩而坐。'))),
 S((0,('신들이 발드르를 그의 배 흐링호르니에 싣고 불을 붙인다.','The gods lay Baldr on his ship Hringhorni and set it alight.','神々はバルドルを船フリングホルニに横たえ、火を放つ。','眾神把巴德爾安放在他的船靈舡上，點燃火焰。','众神把巴德尔安放在他的船灵舡上，点燃火焰。')),
   (30,('헤르모드가 오딘의 말 슬레이프니르를 타고 아홉 밤 동안 어두운 골짜기를 달린다.','Hermod rides Odin’s horse Sleipnir for nine nights through dark valleys.','ヘルモーズはオーディンの馬スレイプニルに乗り、九夜、暗い谷を駆ける。','赫爾莫德騎著奧丁的馬斯雷普尼爾，在黑暗山谷中奔馳九夜。','赫尔莫德骑着奥丁的马斯雷普尼尔，在黑暗山谷中奔驰九夜。')),
   (70,('걀라르 다리를 건너 헬의 문을 뛰어넘는다.','He crosses the Gjallar Bridge and leaps the gate of Hel.','ギャッラルの橋を渡り、ヘルの門を跳び越える。','他越過加拉爾橋，躍過赫爾的大門。','他越过加拉尔桥，跃过赫尔的大门。'))),
 S((0,('헤임달이 뿔나팔을 분다. 오딘이 황금 투구를 쓰고 앞장서 달린다.','Heimdall blows his horn. Odin rides in front, wearing a golden helmet.','ヘイムダルが角笛を吹く。オーディンは黄金の兜をかぶり、先頭を駆ける。','海姆達爾吹響號角。奧丁頭戴黃金頭盔，一馬當先。','海姆达尔吹响号角。奥丁头戴黄金头盔，一马当先。')),
   (26,('수르트가 무스펠의 무리를 이끌고 온다. 그들이 오르자 비프로스트가 무너진다.','Surt leads the host of Muspel. Bifrost breaks beneath them.','スルトがムスペルの軍勢を率いて来る。彼らが渡るとビフレストは崩れる。','蘇爾特率領穆斯貝爾大軍而來。他們一踏上，畢佛洛斯特便斷裂。','苏尔特率领穆斯贝尔大军而来。他们一踏上，比弗罗斯特便断裂。')),
   (50,('나글파르가 뜨고 뱀이 뭍으로 오른다. 모두 비그리드 들판에 모인다.','Naglfar sets sail and the serpent comes ashore. All gather on the plain of Vigrid.','ナグルファルが浮かび、大蛇が陸に上がる。皆がヴィーグリーズの野に集う。','納吉爾法啟航，巨蛇登上陸地。眾軍聚集在維格利德平原。','纳吉尔法启航，巨蛇登上陆地。众军聚集在维格利德平原。')),
   (70,('수르트의 불이 땅을 덮는다.','Surt’s fire covers the earth.','スルトの炎が大地を覆う。','蘇爾特的火焰覆蓋大地。','苏尔特的火焰覆盖大地。')),
   (85,('바다에서 푸른 땅이 다시 솟는다.','A green land rises again from the sea.','海から緑の大地が再び浮かび上がる。','翠綠的大地再次從海中升起。','翠绿的大地再次从海中升起。')))]
# 수면 모드의 길: 경도, 위도, 반폭(도), 고개 돌림, 지나갈 때 비치는 이름. 처음으로 돌아와 닫힌다. 한 자리에 38초, 한 바퀴 약 12분
A['tour']=[[.2,-1.6,30,0,''],[-2.6,3.4,6.6,-.16,'yggdrasil'],[2.8,4.0,6.4,-.05,'bifrost'],[.4,8.3,4.6,.10,'asgard'],[-3.4,14.4,9,.10,''],[-6.4,18.2,7,.06,'niflheim'],[7.6,18.8,8.6,-.04,''],[19.0,17.2,7,-.10,'alfheim'],[23.2,7.6,8.6,-.08,''],[24.4,-2.2,7,.04,'jotunheim'],[18.0,-13.2,10,.10,''],[7.6,-20.2,8,.06,'muspelheim'],[-2.6,-19.6,7.6,-.06,''],[-10.6,-10.2,8,-.12,'serpent'],[-20.6,-13.0,6.6,-.05,'svartalfheim'],[-24.0,2.6,7.4,.08,'vanaheim'],[-20.8,15.2,6.6,.08,'hel'],[-10.2,7.0,10,.02,''],[-1.0,-4.6,9,.05,'midgard']]
A['moverNames']={k:T(*v) for k,v in {
 'bor':('보르의 아들들','Sons of Bor','ボルの息子たち','包爾之子','包尔之子'),'gods':('신들','The gods','神々','眾神','众神'),'thor':('토르','Thor','トール','索爾','索尔'),'loki':('로키','Loki','ロキ','洛基','洛基'),'brokk':('브로크와 로키','Brokk and Loki','ブロックとロキ','布洛克與洛基','布洛克与洛基'),
 'skirnir':('스키르니르','Skirnir','スキールニル','史基尼爾','史基尼尔'),'fenrir':('펜리르','Fenrir','フェンリル','芬里爾','芬里尔'),'valkyrie':('발키리','Valkyries','ヴァルキューレ','女武神','女武神'),'einherjar':('에인헤랴르','Einherjar','エインヘリャル','英靈戰士','英灵战士'),
 'serpent':('요르문간드','Jormungandr','ヨルムンガンド','耶夢加得','耶梦加得'),'hringhorni':('흐링호르니','Hringhorni','フリングホルニ','靈舡','灵舡'),'hermod':('헤르모드','Hermod','ヘルモーズ','赫爾莫德','赫尔莫德'),'odin':('오딘','Odin','オーディン','奧丁','奥丁'),'surt':('수르트','Surt','スルト','蘇爾特','苏尔特'),'naglfar':('나글파르','Naglfar','ナグルファル','納吉爾法','纳吉尔法'),
 'rime':('얼음의 강','Rivers of ice','氷の川','冰河','冰河'),'sparks':('불티','Sparks','火の粉','火星','火星')}.items()}
save('atlas.json', json.dumps(A,ensure_ascii=False,indent=1)+'\n')
# ── 엔진 자료 ──
import math
def curve(P):
    # 꺾이지 않는 길: 점 사이를 부드럽게 잇는다. 다리(B0-B1)는 곧게 둔다
    out=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
        if {tuple(b),tuple(c)}=={(3.6,-.35),(3.25,6.75)}: n=12; f=lambda k,u:b[k]+(c[k]-b[k])*u
        else:
            n=max(3,int(math.hypot(c[0]-b[0],c[1]-b[1])/.35))
            if {tuple(a),tuple(b)}=={(3.6,-.35),(3.25,6.75)}: a=b
            if {tuple(c),tuple(d)}=={(3.6,-.35),(3.25,6.75)}: d=c
            f=lambda k,u:.5*(2*b[k]+(c[k]-a[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(3*b[k]-a[k]-3*c[k]+d[k])*u**3)
        out+=[[round(f(0,j/n),3),round(f(1,j/n),3)] for j in range(n)]
    return out+[P[-1]]
def r(name,rc,ll,t0,t1,**m):
    ll=curve(ll); return {'i':0,'c':rc,'ll':ll,'k':[[t0,0],[t1,1]],'u':[],'m':dict(name=name,**m)}
def root(ll,t0,t1):
    ll=curve(ll); return {'i':0,'c':'root','ll':ll,'k':[[t0,0],[t1,1]],'u':[]}
B0=[3.6,-.35]; B1=[3.25,6.75]
SC=[
 dict(dur=60,cam=[[0,.2,-1.6,33.5,28.5]],routes=[]),
 dict(dur=34,cam=[[0,-2,14,20,10],[20,-6,2,16,13],[38,-4,-10,17,13],[60,-3,-1.6,7,4.2]],routes=[
  r('rime','ice',[[-5.5,15.6],[-7.5,12],[-8.6,8],[-8.8,4],[-8.4,1.2]],3,42,fx='rime'),r('sparks','fire',[[-4.5,-16.4],[-9.0,-13.6],[-11.3,-9.6],[-11.0,-4],[-9.2,.2]],32,56,fx='sparks'),
  r('bor','gold',[[-6.6,-1.3],[-5.0,-.2],[-3.0,.2],[-1.0,.1],[1.2,-.1],[3.0,-.9]],62,96,land='walker',n=3,c='#6f86a8')]),
 dict(dur=34,cam=[[0,-2.8,3,7,5],[10,-1,4,27,18],[40,1,4.8,6.4,5.6],[70,-1.4,4.6,4.8,4.2]],routes=[
  root([[-3,2.7],[-7,7],[-12,11.4],[-17,14.2],[-20.6,17.4]],5,34),root([[-3,2.7],[3,2.6],[10,1.4],[15.5,.2],[18.6,-.6]],8,34),root([[-3,2.7],[-2.4,.6],[-1.4,-2.0],[-.6,-4.6]],11,34),
  r('gods','gold',[[.6,8.1],[2.0,7.6],B1,B0,[1.6,.1],[-.6,.9],[-1.9,1.75]],42,92,land='rider',n=5,c='#c9a24a',gap=.5),
  r('thor','red',[[-1.9,8.6],[-2.3,6.6],[-2.7,5.0],[-3.0,4.1],[-2.8,3.3]],68,96,land='thor',sea='thor',wade=1,n=1,c='#8e3a2e')]),
 dict(dur=26,cam=[[0,-2.9,2.8,4.6,4.2],[30,-2.9,3.1,2.9,2.7],[62,-2.9,3.2,3.6,3.4]],routes=[],fx='runes'),
 dict(dur=32,cam=[[0,-8,0,15,11],[38,-20.6,-12.6,4.4,3.2],[60,-9,-1,15,11],[88,0,7.6,5.4,4.0]],routes=[
  r('loki','green',[[-.8,7.9],[-3.6,5.6],[-7.4,1.6],[-11.4,-3.6],[-15.6,-8.6],[-18.6,-11.6],[-20.8,-12.7]],3,42,land='loki',air=.9,n=1,c='#4f7a4c'),
  r('brokk','gold',[[-20.8,-12.7],[-17.2,-9.2],[-13.6,-6.2],[-10.8,-1.0],[-7.2,3.6],[-3.6,6.4],[-.9,8.0]],60,96,land='dwarf',sea='longship',n=2,c='#a8793c')]),
 dict(dur=32,cam=[[0,-8,0,15,11],[38,-20.6,-12.6,5.4,4.0],[50,-9,-1,15,11],[74,.4,8.0,4.0,3.0]],routes=[
  r('skirnir','gold',[[-.8,7.9],[-4.2,5.2],[-8.0,1.0],[-12.0,-4.2],[-16.0,-9.2],[-18.8,-11.8],[-20.8,-12.7]],3,38,land='rider',sea='longship',n=1,c='#d8c894'),
  r('skirnir','gold',[[-20.8,-12.7],[-17.0,-9.0],[-13.2,-5.8],[-10.4,-.8],[-7.0,3.8],[-3.4,6.6],[-.9,8.0]],42,72,land='rider',sea='longship',n=1,c='#d8c894'),
  r('fenrir','ash',[[-2.6,7.6],[-1.2,7.3],[.6,7.2],[1.4,7.3]],74,88,land='wolf',n=1,c='#6f7480',bind=1)]),
 dict(dur=32,cam=[[0,1,2,10,8],[36,1,2,10,8],[74,.4,8.2,3.8,2.8]],routes=[
  r('valkyrie','silver',[[-.5,8.3],[-2.6,6.4],[-5.4,2.6],[-5.0,-1.8],[-1.6,-4.6],[1.4,-5.2]],3,34,land='valkyrie',air=1.5,n=3,c='#cfd8e6',gap=1.1),
  r('einherjar','gold',[[1.4,-5.2],[4.6,-3.4],[7.4,.4],[6.6,4.6],[3.0,7.6],[-.3,8.3]],38,72,land='valkyrie',air=1.6,n=5,c='#e0c06a',gap=.9),
  r('einherjar','gold',[[-.5,8.2],[.4,7.5],[1.4,7.2],[2.2,7.5],[1.6,8.1],[.3,8.2],[-.4,8.3]],76,98,land='warrior',n=9,c='#9c4a36',cols=3)]),
 dict(dur=34,cam=[[0,4.4,6.4,7,5],[28,-10,11.4,13,9],[64,-20.4,15.4,4.8,3.6]],routes=[
  r('hringhorni','fire',[[4.6,5.6],[6.0,4.6],[7.4,4.5],[8.6,5.2],[9.0,6.4]],4,30,sea='pyre',n=1,c='#b0542c',stay=1),
  r('hermod','silver',[[-1.6,8.6],[-4.6,9.4],[-8.4,11.0],[-12.4,12.2],[-16.4,13.0],[-19.2,13.5],[-20.4,14.45],[-20.5,15.8],[-20.6,17.3]],30,92,land='sleipnir',air=.35,n=1,c='#7f8fb0',lift=1)]),
 dict(dur=46,cam=[[0,3.2,4.0,7,6],[24,5,-8,16,11.5],[48,-2.4,-2.6,14,9.4],[70,1.0,-3.0,13,10],[86,0,0,22,17]],routes=[
  r('odin','gold',[[-.5,8.1],[1.6,7.4],B1,B0,[3.2,-2.2],[1.6,-4.4]],3,32,land='odin',n=1,follow='warrior',m=12,stay=1,c='#3e5f93'),
  r('surt','fire',[[5.4,-16.6],[6.2,-13.4],[6.6,-10.4],[6.0,-7.0],[4.8,-3.0],B0,[3.5,2.0]],20,43,land='surt',air=.6,n=1,follow='fiend',m=9,c='#ff8a3a'),
  r('surt','fire',[[4.6,-.9],[5.6,-2.2],[5.2,-3.8],[4.4,-4.6]],53,66,land='surt',n=1,follow='fiend',m=9,stay=1,c='#ff8a3a'),
  r('naglfar','ash',[[15.0,-2.8],[13.2,-3.4],[11.4,-3.4],[10.2,-3.2]],48,68,sea='naglfar',n=1,stay=1,c='#59606c'),
  r('fenrir','ash',[[7.6,-7.4],[6.2,-6.4],[4.4,-6.0],[2.9,-5.4]],50,66,land='wolf',n=1,c='#565b66',stay=1,big=1.5)],fx='end')]
FAC={k:{'name':n,'color':c} for k,n,c in [('gold','금','#E6C36F'),('ice','얼음','#A9DCEE'),('fire','불','#FF8A3A'),('root','뿌리','#8FBF6A'),('red','붉음','#D9705C'),('green','초록','#8CC58A'),('ash','재','#A9B0BC'),('silver','은','#D5DEEC')]}
pack={'v':1,'key':'norse','episode':'engine.json','geo':'geo.json','height':'height.webp','color':'#84709A','box':[-34,-26,34,26],'relief':['relief.webp',[-34,-26,34,26]],'world':['flat.webp',[0,0,.01,.01]],'scenes':[]}
for s in SC:
    q=dict(dur=s['dur'],pins=[],routes=s['routes'],terr={'base':{},'ev':[]},lab=[],cam=s['cam'])
    if 'fx' in s:q['fx']=s['fx']
    pack['scenes'].append(q)
pack['bridge']=[B0,B1,3.3]
# 요르문간드가 뭍으로 오르는 길(장면 8, 자막 50%): 서쪽 바다에서 북서쪽 바닷가로 올라 산줄기를 비켜 비그리드 들판 앞까지. k 는 움직이는 때, sink 는 땅과 함께 잠기는 때(%)
pack['serpent']={'ll':[[-12.5,-5.6],[-11.8,-3.6],[-10.4,-1.6],[-8.8,-.2],[-7.2,.5],[-5.4,.2],[-3.9,-.6],[-2.7,-1.7],[-2.0,-2.6],[-1.5,-3.3]],'k':[47,68],'sink':[80,87]}
def dump(o):
    return json.dumps(o,ensure_ascii=False,separators=(',',':'))
t=dump({k:v for k,v in pack.items() if k!='scenes'})[:-1]+',"scenes":[\n'+',\n'.join(dump(s) for s in pack['scenes'])+'\n]}\n'
json.loads(t); save('norse.json', t)
save('engine.json', dump({'_':'엔진이 읽는 빈 편. 글은 atlas.json 과 ../norse.json 에 있다','factions':FAC,'labels':{},'seas':[],'i18n':{},'scenes':[{'no':i,'title':'','pins':[],'arrows':[]} for i in range(len(SC))]})+'\n')

if DIFF:
    print('원본과 다름: ' + ', '.join(DIFF))
    sys.exit(1)
print('원본과 같음' if '--check' in sys.argv else '씀: atlas.json · norse.json · engine.json')
