#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""등반의 역사 3D 의 글 원본. 다섯 언어의 화면 글, 자막, 단어장을 여기 한 곳에서 고치고 이 파일을 돌린다.

  python3 specials/mountaineering/tools/build_text.py
  → specials/mountaineering/chapters.json · i18n-<언어>.json · <언어>.srt · assets/wordbook/mountaineering-3d.json
차례는 늘 한국어, 영어, 일본어, 번체, 간체. 사실의 근거는 STATUS.md 의 이 작품 줄과 승인 요청에 적는다.
"""
import json, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'); OUT = os.path.join(ROOT, 'specials', 'mountaineering')
L = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
TITLE = ['등반의 역사 3D', 'A History of Climbing in 3D', '登攀の歴史 3D', '登山史 3D', '登山史 3D']
SUB = ['몽블랑에서 K2까지, 네 번의 오름', 'Four climbs, from Mont Blanc to K2', 'モンブランからK2まで、四つの登攀', '從白朗峰到 K2，四次攀登', '从勃朗峰到 K2，四次攀登']
SRTM = ['지형: NASA SRTM 표고를 바탕으로 잔결을 더함', 'Terrain: NASA SRTM elevation, fine detail added', '地形：NASA SRTMの標高に細部を追加', '地形：以 NASA SRTM 高程為底，細節為後製', '地形：以 NASA SRTM 高程为底，细节为后期添加']
EUD = ['지형: EU-DEM 표고(Copernicus)를 바탕으로 잔결을 더함', 'Terrain: EU-DEM elevation (Copernicus), fine detail added', '地形：EU-DEMの標高（Copernicus）に細部を追加', '地形：以 EU-DEM 高程（Copernicus）為底，細節為後製', '地形：以 EU-DEM 高程（Copernicus）为底，细节为后期添加']
REC = ['지형: 봉우리의 실제 위치와 높이에 맞춘 재구성', 'Terrain: reconstructed from real peak positions and heights', '地形：実際の峰の位置と標高に合わせた再現', '地形：依山峰實際位置與高度重建', '地形：按山峰实际位置与高度重建']
ACT = ['연출: 기록이 아닌 상상의 비행', 'Staged: an imagined flight, not a record', '演出：記録ではなく想像の飛行', '演出：並非紀錄，而是想像的飛行', '演出：并非记录，而是想象的飞行']

# (id, 시작, 끝, 제목, [(시작, 날짜, 이름, 한 줄, 출처)])
CH = [
 ('montblanc', 0, 28, ['몽블랑 초등', 'Mont Blanc', 'モンブラン初登頂', '白朗峰首登', '勃朗峰首登'], [
  (0, ['1786년 8월 8일', 'August 8, 1786', '1786年8月8日', '1786年8月8日', '1786年8月8日'], ['몽블랑 북쪽 빙하', 'Glaciers north of Mont Blanc', 'モンブラン北側の氷河', '白朗峰北側冰河', '勃朗峰北侧冰川'], ['긴 지팡이, 밧줄 없음', 'Long poles, no rope', '長い杖、ロープなし', '長杖，沒有繩索', '长杖，没有绳索'], EUD),
  (19, ['1786년 8월 8일 오후 6시 23분', 'August 8, 1786, 6:23 p.m.', '1786年8月8日 午後6時23分', '1786年8月8日 下午6時23分', '1786年8月8日 下午6时23分'], ['몽블랑 정상', 'Summit of Mont Blanc', 'モンブラン山頂', '白朗峰頂', '勃朗峰顶'], ['해발 4,805m', '4,805 m', '標高4,805m', '海拔 4,805 公尺', '海拔 4,805 米'], EUD)]),
 ('northeast', 28, 56, ['말로리와 어빈', 'Mallory and Irvine', 'マロリーとアーヴィン', '馬洛里與厄文', '马洛里与欧文'], [
  (28, ['1924년 6월 8일', 'June 8, 1924', '1924年6月8日', '1924年6月8日', '1924年6月8日'], ['에베레스트 북동릉', 'Northeast Ridge of Everest', 'エベレスト北東稜', '聖母峰東北稜', '珠穆朗玛峰东北山脊'], ['산소통을 메고 오름', 'Climbing with oxygen sets', '酸素ボンベを背負って', '背著氧氣瓶攀登', '背着氧气瓶攀登'], SRTM),
  (47, ['1924년 6월 8일 낮 12시 50분', 'June 8, 1924, 12:50 p.m.', '1924年6月8日 午後0時50分', '1924年6月8日 中午12時50分', '1924年6月8日 中午12时50分'], ['마지막 목격', 'The last sighting', '最後の目撃', '最後的目擊', '最后的目击'], ['노엘 오델의 기록', 'Reported by Noel Odell', 'ノエル・オデルの記録', '諾爾·奧德爾的紀錄', '诺埃尔·奥德尔的记录'], SRTM)]),
 ('everest', 56, 88, ['에베레스트 초등', 'Everest Summit', 'エベレスト初登頂', '聖母峰首登', '珠穆朗玛峰首登'], [
  (56, ['1953년 4월', 'April 1953', '1953年4月', '1953年4月', '1953年4月'], ['쿰부 빙폭', 'Khumbu Icefall', 'クンブ・アイスフォール', '昆布冰瀑', '昆布冰瀑'], ['크레바스에 건 사다리', 'Ladders over crevasses', 'クレバスに架けたはしご', '架在冰隙上的梯子', '架在冰裂缝上的梯子'], SRTM),
  (74, ['1953년 5월 29일 오전 9시 무렵', 'May 29, 1953, about 9 a.m.', '1953年5月29日 午前9時ごろ', '1953年5月29日 上午9時左右', '1953年5月29日 上午9时左右'], ['남봉에서 정상으로', 'From the South Summit to the top', '南峰から頂上へ', '從南峰到山頂', '从南峰到顶峰'], ['눈과 얼음의 좁은 능선', 'A thin crest of snow and ice', '雪と氷の細い稜線', '冰雪覆蓋的狹窄山稜', '冰雪覆盖的狭窄山脊'], SRTM),
  (81, ['1953년 5월 29일 오전 11시 30분', 'May 29, 1953, 11:30 a.m.', '1953年5月29日 午前11時30分', '1953年5月29日 上午11時30分', '1953年5月29日 上午11时30分'], ['에베레스트 정상', 'Summit of Everest', 'エベレスト山頂', '聖母峰頂', '珠穆朗玛峰顶'], ['해발 8,849m', '8,849 m', '標高8,849m', '海拔 8,849 公尺', '海拔 8,849 米'], SRTM)]),
 ('giants', 88, 124, ['안나푸르나와 K2', 'Annapurna and K2', 'アンナプルナとK2', '安納普爾納峰與 K2', '安纳布尔纳峰与 K2'], [
  (88, ['1950년 6월 3일', 'June 3, 1950', '1950年6月3日', '1950年6月3日', '1950年6月3日'], ['안나푸르나 북면', 'North side of Annapurna', 'アンナプルナ北面', '安納普爾納峰北側', '安纳布尔纳峰北侧'], ['해발 8,091m, 산소통 없이', '8,091 m, without bottled oxygen', '標高8,091m、酸素ボンベなし', '海拔 8,091 公尺，未使用氧氣瓶', '海拔 8,091 米，未使用氧气瓶'], REC),
  (103, ['1954년 7월 31일 오후 6시', 'July 31, 1954, 6 p.m.', '1954年7月31日 午後6時', '1954年7月31日 下午6時', '1954年7月31日 下午6时'], ['K2 정상', 'Summit of K2', 'K2山頂', 'K2 峰頂', 'K2 峰顶'], ['해발 8,611m', '8,611 m', '標高8,611m', '海拔 8,611 公尺', '海拔 8,611 米'], SRTM),
  (111, ['1954년 7월 31일 저녁', 'Evening of July 31, 1954', '1954年7月31日 夕方', '1954年7月31日 傍晚', '1954年7月31日 傍晚'], ['아브루치 능선', 'The Abruzzi Ridge', 'アブルッツィ稜', '阿布魯齊山稜', '阿布鲁齐山脊'], ['오른쪽 아래로 뻗은 남동릉', 'The southeast ridge, falling to the right', '右下へのびる南東稜', '向右下方延伸的東南稜', '向右下方延伸的东南山脊'], SRTM)]),
]
FPV = [
 ('blizzard', 0, 9.5, ['눈보라', 'Blizzard', '吹雪', '暴風雪', '暴风雪'], ['쿰부 빙폭 저공 비행', 'Low over the Khumbu Icefall', 'クンブ・アイスフォール低空飛行', '低空掠過昆布冰瀑', '低空掠过昆布冰瀑']),
 ('crevasse', 9.5, 18.5, ['크레바스', 'Crevasse', 'クレバス', '冰隙', '冰裂缝'], ['푸른 얼음벽 사이', 'Between walls of blue ice', '青い氷の壁のあいだ', '藍色冰壁之間', '蓝色冰壁之间']),
 ('lantern', 18.5, 27, ['등불', 'Lantern', '灯火', '燈火', '灯火'], ['눈보라 속 북동릉', 'The Northeast Ridge in the storm', '吹雪の北東稜', '風雪中的東北稜', '风雪中的东北山脊']),
 ('breakout', 27, 33.5, ['구름 돌파', 'Through the clouds', '雲を突き抜けて', '衝破雲層', '冲破云层'], ['뒤집으며 솟아오르기', 'Climbing and flipping', '宙返りしながら上昇', '翻轉著向上攀升', '翻转着向上攀升']),
 ('golden', 33.5, 46, ['황금빛 정상', 'Golden summit', '黄金の頂', '金色峰頂', '金色峰顶'], ['구름 위의 에베레스트', 'Everest above the clouds', '雲の上のエベレスト', '雲海之上的聖母峰', '云海之上的珠穆朗玛峰']),
]
SUBS = [
 (.8, 5.2, ['1786년 8월 7일 오후,\n두 사람이 샤모니를 떠났습니다', 'On the afternoon of August 7, 1786,\ntwo men left Chamonix', '1786年8月7日の午後、\n二人がシャモニーを発ちました', '1786年8月7日下午，\n兩個人離開了霞慕尼', '1786年8月7日下午，\n两个人离开了霞慕尼']),
 (5.5, 10.6, ['밧줄도 얼음도끼도 없이,\n긴 지팡이로 빙하를 건넜습니다', 'They crossed the glacier with long poles,\nwithout rope or ice axe', 'ロープもピッケルも持たず、\n長い杖で氷河を渡りました', '沒有繩索，也沒有冰斧，\n他們拄著長杖越過冰河', '没有绳索，也没有冰镐，\n他们拄着长杖越过冰川']),
 (11.2, 18.4, ['의사 미셸가브리엘 파카르와\n수정을 캐던 자크 발마입니다', 'Michel-Gabriel Paccard was a doctor,\nJacques Balmat a crystal hunter', '医師ミシェル＝ガブリエル・パカールと\n水晶採りのジャック・バルマです', '一位是醫師米歇爾－加布里埃爾·帕卡爾，\n一位是採水晶的雅克·巴爾瑪', '一位是医生米歇尔－加布里埃尔·帕卡尔，\n一位是采水晶的雅克·巴尔马']),
 (19.4, 23.8, ['8월 8일 오후 6시 23분,\n두 사람은 몽블랑 정상에 섰습니다', 'At 6:23 p.m. on August 8,\nthey stood on the summit of Mont Blanc', '8月8日午後6時23分、\n二人はモンブランの頂に立ちました', '8月8日下午6時23分，\n兩人站上了白朗峰頂', '8月8日下午6时23分，\n两人站上了勃朗峰顶']),
 (24.0, 27.7, ['흔히 이날을\n근대 등산의 시작으로 봅니다', 'The day is often taken\nas the start of modern mountaineering', 'この日は一般に\n近代登山の始まりとされます', '一般認為，\n近代登山從這一天開始', '一般认为，\n近代登山从这一天开始']),
 (28.8, 33.0, ['1924년 6월 8일,\n구름 위로 솟은 에베레스트', 'June 8, 1924.\nEverest rises above the clouds', '1924年6月8日、\n雲の上にそびえるエベレスト', '1924年6月8日，\n聖母峰矗立在雲海之上', '1924年6月8日，\n珠穆朗玛峰矗立在云海之上']),
 (33.2, 37.7, ['조지 말로리와 앤드루 어빈이\n북동릉을 따라 정상으로 향했습니다', 'George Mallory and Andrew Irvine\nset out for the top by the Northeast Ridge', 'ジョージ・マロリーとアンドリュー・アーヴィンは\n北東稜から頂上をめざしました', '喬治·馬洛里與安德魯·厄文\n沿著東北稜向峰頂前進', '乔治·马洛里与安德鲁·欧文\n沿着东北山脊向峰顶前进']),
 (38.4, 46.4, ['낮 12시 50분, 아래에 있던 노엘 오델이\n능선 위를 움직이는 두 사람을 보았습니다', 'At 12:50 p.m., from below, Noel Odell\nsaw two figures moving on the ridge', '午後0時50分、下にいたノエル・オデルが\n稜線を動く二人の姿を見ました', '中午12時50分，在下方的諾爾·奧德爾\n看見兩個人影在山稜上移動', '中午12时50分，在下方的诺埃尔·奥德尔\n看见两个人影在山脊上移动']),
 (47.4, 51.4, ['곧 구름이 능선을 덮었고,\n두 사람은 돌아오지 않았습니다', 'Then cloud covered the ridge.\nThey did not come back', 'まもなく雲が稜線を覆い、\n二人は戻りませんでした', '不久雲霧籠罩山稜，\n兩人再也沒有回來', '不久云雾笼罩山脊，\n两人再也没有回来']),
 (51.6, 55.7, ['말로리는 1999년에 발견되었습니다\n정상에 섰는지는 아직 모릅니다', 'Mallory’s body was found in 1999.\nWhether they reached the top is unknown', 'マロリーは1999年に見つかりました\n頂上に立ったかは、今もわかりません', '馬洛里的遺體在1999年被發現\n他們是否登頂，至今不明', '马洛里的遗体在1999年被发现\n他们是否登顶，至今不明']),
 (56.8, 60.8, ['1953년 영국 원정대는\n네팔 쪽 쿰부 빙폭에 길을 냈습니다', 'In 1953 a British expedition forced a route\nup the Khumbu Icefall in Nepal', '1953年、イギリス隊はネパール側の\nクンブ・アイスフォールに道をひらきました', '1953年，英國遠征隊\n在尼泊爾一側的昆布冰瀑開出路線', '1953年，英国远征队\n在尼泊尔一侧的昆布冰瀑开出路线']),
 (61.0, 65.1, ['빙하가 비탈에서 부서지며\n갈라진 틈을 만드는 곳입니다', 'Here the glacier breaks up on a steep slope\nand splits into crevasses', '氷河が急な斜面で砕け、\n深い裂け目をつくる場所です', '冰河在陡坡上碎裂，\n形成一道道冰隙', '冰川在陡坡上碎裂，\n形成一道道冰裂缝']),
 (65.8, 73.4, ['넓은 크레바스에는\n금속 사다리와 통나무를 걸쳐 건넜습니다', 'They bridged wide crevasses\nwith metal ladders and logs', '広いクレバスには\n金属のはしごや丸太を渡しました', '遇到寬闊的冰隙，\n就架上金屬梯或圓木通過', '遇到宽阔的冰裂缝，\n就架上金属梯或圆木通过']),
 (74.4, 80.6, ['5월 29일, 에드먼드 힐러리와 텐징 노르가이가\n남봉을 지나 마지막 능선에 올랐습니다', 'On May 29, Edmund Hillary and Tenzing Norgay\npassed the South Summit onto the last ridge', '5月29日、エドモンド・ヒラリーとテンジン・ノルゲイは\n南峰を越え、最後の稜線に入りました', '5月29日，艾德蒙·希拉瑞與丹增·諾蓋\n越過南峰，踏上最後的山稜', '5月29日，埃德蒙·希拉里与丹增·诺尔盖\n越过南峰，踏上最后的山脊']),
 (81.4, 87.5, ['오전 11시 30분,\n두 사람은 세계에서 가장 높은 곳에 섰습니다', 'At 11:30 a.m.\nthey stood on the highest point on Earth', '午前11時30分、\n二人は世界でいちばん高い場所に立ちました', '上午11時30分，\n兩人站上了世界最高處', '上午11时30分，\n两人站上了世界最高处']),
 (88.8, 95.4, ['1950년 6월 3일, 모리스 에르조그와 루이 라슈날은\n안나푸르나 정상에 섰습니다', 'On June 3, 1950, Maurice Herzog and Louis Lachenal\nreached the summit of Annapurna', '1950年6月3日、モーリス・エルゾーグとルイ・ラシュナルは\nアンナプルナの頂に立ちました', '1950年6月3日，莫里斯·埃爾佐格與路易·拉什納爾\n登上了安納普爾納峰頂', '1950年6月3日，莫里斯·埃尔佐格与路易·拉什纳尔\n登上了安纳布尔纳峰顶']),
 (95.8, 102.5, ['사람이 처음 오른 8,000m 봉우리입니다\n두 사람은 동상으로 발가락을 모두 잃었습니다', 'It was the first 8,000 m peak ever climbed.\nFrostbite cost both men all their toes', '人がはじめて登った8,000m峰です\n二人は凍傷で足の指をすべて失いました', '這是人類登上的第一座8,000公尺高峰\n兩人因凍傷失去了所有腳趾', '这是人类登上的第一座8,000米高峰\n两人因冻伤失去了所有脚趾']),
 (103.8, 110.5, ['1954년 7월 31일, 아킬레 콤파뇨니와\n리노 라체델리가 K2 정상에 섰습니다', 'On July 31, 1954, Achille Compagnoni\nand Lino Lacedelli stood on top of K2', '1954年7月31日、アキッレ・コンパニョーニと\nリーノ・ラチェデッリがK2の頂に立ちました', '1954年7月31日，阿奇萊·孔帕尼奧尼\n與利諾·拉切德利站上了 K2 峰頂', '1954年7月31日，阿奇莱·孔帕尼奥尼\n与利诺·拉切德利站上了 K2 峰顶']),
 (111.4, 117.2, ['이들이 오른 아브루치 능선은 1909년 이 길을\n먼저 시도한 아브루치 공작의 이름을 땄습니다', 'Their route, the Abruzzi Ridge, is named after\nthe Duke of the Abruzzi, who tried it in 1909', '二人が登ったアブルッツィ稜は、1909年に挑んだ\nアブルッツィ公にちなむ名です', '他們攀登的阿布魯齊山稜，得名於\n1909年嘗試此路線的阿布魯齊公爵', '他们攀登的阿布鲁齐山脊，得名于\n1909年尝试此路线的阿布鲁齐公爵']),
 (117.5, 122.8, ['해가 지면 설산은 잠시 붉게 빛납니다\n이 빛을 알펜글로우라고 부릅니다', 'At sunset the snow glows red for a while.\nThis light is called alpenglow', '日が沈むころ、雪山はしばらく赤く輝きます\nこの光をアルペングローと呼びます', '日落時，雪山會短暫泛紅\n這種光稱為高山輝', '日落时，雪山会短暂泛红\n这种光称为高山辉']),
]
FSUB = [
 (1.0, 5.0, ['눈보라 속에서 날아오릅니다\n앞이 거의 보이지 않습니다', 'Taking off into a blizzard.\nAlmost nothing is visible ahead', '吹雪の中へ飛び立ちます\n前はほとんど見えません', '在暴風雪中起飛\n前方幾乎什麼也看不見', '在暴风雪中起飞\n前方几乎什么也看不见']),
 (5.3, 9.3, ['쿰부 빙폭 위를 낮게 스칩니다', 'Skimming low over the Khumbu Icefall', 'クンブ・アイスフォールをかすめます', '低空掠過昆布冰瀑', '低空掠过昆布冰瀑']),
 (10.2, 17.4, ['크레바스 안\n빛이 얼음을 지나며 푸르게 변합니다', 'Inside a crevasse.\nLight turns blue as it passes through ice', 'クレバスの中\n光は氷を通るうちに青くなります', '冰隙之中\n光線穿過冰層，變成藍色', '冰裂缝之中\n光线穿过冰层，变成蓝色']),
 (22.8, 26.8, ['능선 위,\n누군가의 등불이 스쳐 갑니다', 'On the ridge,\nsomeone’s lantern slips past', '稜線の上、\n誰かの灯火がすれ違います', '山稜上，\n有人提著燈火擦身而過', '山脊上，\n有人提着灯火擦身而过']),
 (28.2, 32.0, ['구름을 뚫고 올라갑니다', 'Up through the clouds', '雲を突き抜けて上へ', '衝破雲層，向上飛升', '冲破云层，向上飞升']),
 (34.2, 39.6, ['구름 위는 맑습니다\n저녁 해가 에베레스트를 비춥니다', 'Above the clouds the sky is clear.\nEvening sun lights Everest', '雲の上は晴れています\n夕日がエベレストを照らします', '雲層之上一片晴朗\n夕陽照亮聖母峰', '云层之上一片晴朗\n夕阳照亮珠穆朗玛峰']),
 (40.2, 45.4, ['발아래로 구름 바다가 펼쳐집니다', 'A sea of clouds spreads out below', '足もとに雲海が広がります', '腳下是一望無際的雲海', '脚下是一望无际的云海']),
]
WB = {
 'montblanc': ['1786', [
  (['파카르와 발마', 'Paccard and Balmat', 'パカールとバルマ', '帕卡爾與巴爾瑪', '帕卡尔与巴尔马'], ['샤모니의 의사 미셸가브리엘 파카르와 수정을 캐던 자크 발마. 8월 7일 오후에 떠나 산 중턱에서 하룻밤을 보냈습니다.', 'Michel-Gabriel Paccard, a doctor in Chamonix, and Jacques Balmat, a crystal hunter. They left on the afternoon of August 7 and spent the night partway up.', 'シャモニーの医師ミシェル＝ガブリエル・パカールと、水晶採りのジャック・バルマ。8月7日の午後に出発し、山の中腹で一夜を過ごしました。', '霞慕尼的醫師米歇爾－加布里埃爾·帕卡爾，以及採水晶的雅克·巴爾瑪。兩人8月7日下午出發，在半山腰過了一夜。', '霞慕尼的医生米歇尔－加布里埃尔·帕卡尔，以及采水晶的雅克·巴尔马。两人8月7日下午出发，在半山腰过了一夜。']),
  (['긴 지팡이', 'Long poles', '長い杖', '長杖', '长杖'], ['밧줄과 얼음도끼 없이 약 3m 길이의 지팡이를 썼습니다. 눈에 덮인 크레바스를 짚어 확인하는 데에도 쓰였습니다.', 'They had no rope or ice axe, only poles about 3 m long, which also served to probe for crevasses hidden under snow.', 'ロープもピッケルもなく、長さ約3mの杖を使いました。雪に隠れたクレバスを探るのにも役立ちました。', '他們沒有繩索與冰斧，只有約3公尺長的木杖，也用來探測雪下的冰隙。', '他们没有绳索与冰镐，只有约3米长的木杖，也用来探测雪下的冰裂缝。']),
  (['몽블랑의 높이', 'Height of Mont Blanc', 'モンブランの標高', '白朗峰的高度', '勃朗峰的高度'], ['2023년 측량값은 4,805.59m입니다. 정상이 두꺼운 얼음이라 잴 때마다 조금씩 달라집니다.', 'The 2023 survey gave 4,805.59 m. The top is a thick ice cap, so the figure shifts a little with each survey.', '2023年の測量では4,805.59m。頂上が厚い氷なので、測るたびに少し変わります。', '2023年的測量結果為4,805.59公尺。峰頂是厚厚的冰層，每次測量都略有不同。', '2023年的测量结果为4,805.59米。峰顶是厚厚的冰层，每次测量都略有不同。'])]],
 'northeast': ['1924', [
  (['말로리와 어빈', 'Mallory and Irvine', 'マロリーとアーヴィン', '馬洛里與厄文', '马洛里与欧文'], ['조지 말로리는 37세, 앤드루 어빈은 22세였습니다. 1924년 영국 원정대의 마지막 등정 시도였습니다.', 'George Mallory was 37 and Andrew Irvine 22. Theirs was the last summit attempt of the 1924 British expedition.', 'ジョージ・マロリーは37歳、アンドリュー・アーヴィンは22歳。1924年イギリス隊の最後の登頂の試みでした。', '喬治·馬洛里37歲，安德魯·厄文22歲。這是1924年英國遠征隊最後一次攻頂。', '乔治·马洛里37岁，安德鲁·欧文22岁。这是1924年英国远征队最后一次冲顶。']),
  (['오델의 목격', 'Odell’s sighting', 'オデルの目撃', '奧德爾的目擊', '奥德尔的目击'], ['12시 50분, 지질학자 노엘 오델이 구름 사이로 능선 위의 두 사람을 보았습니다. 정확히 어느 지점이었는지는 지금도 의견이 갈립니다.', 'At 12:50 p.m. geologist Noel Odell saw two figures on the ridge through a break in the cloud. Exactly where they were is still debated.', '午後0時50分、地質学者ノエル・オデルが雲の切れ間から稜線上の二人を見ました。正確な場所は今も議論が分かれています。', '12時50分，地質學家諾爾·奧德爾透過雲隙看見山稜上的兩個人影。確切位置至今仍有爭議。', '12时50分，地质学家诺埃尔·奥德尔透过云隙看见山脊上的两个人影。确切位置至今仍有争议。']),
  (['그 뒤에 찾은 것', 'What was found later', 'その後に見つかったもの', '後來的發現', '后来的发现'], ['말로리의 시신은 1999년 북면에서, 어빈의 것으로 보이는 발과 등산화는 2024년 센트럴 롱북 빙하에서 발견되었습니다.', 'Mallory’s body was found on the North Face in 1999. A boot and foot believed to be Irvine’s were found on the Central Rongbuk Glacier in 2024.', 'マロリーの遺体は1999年に北壁で、アーヴィンのものとみられる足と登山靴は2024年に中央ロンブク氷河で見つかりました。', '馬洛里的遺體1999年在北壁被發現；疑似厄文的腳與登山靴，2024年在中絨布冰河被發現。', '马洛里的遗体1999年在北壁被发现；疑似欧文的脚与登山靴，2024年在中绒布冰川被发现。'])]],
 'everest': ['1953', [
  (['쿰부 빙폭', 'Khumbu Icefall', 'クンブ・アイスフォール', '昆布冰瀑', '昆布冰瀑'], ['쿰부 빙하가 가파른 비탈로 쏟아지며 부서지는 구간입니다. 얼음 덩어리와 크레바스가 계속 움직입니다.', 'The stretch where the Khumbu Glacier spills down a steep slope and shatters. Its ice blocks and crevasses keep moving.', 'クンブ氷河が急な斜面を流れ落ちて砕ける区間です。氷のかたまりとクレバスは動きつづけています。', '昆布冰河沿陡坡傾瀉而碎裂的路段，冰塊與冰隙不斷移動。', '昆布冰川沿陡坡倾泻而碎裂的路段，冰块与冰裂缝不断移动。']),
  (['힐러리 스텝', 'Hillary Step', 'ヒラリー・ステップ', '希拉瑞台階', '希拉里台阶'], ['남봉과 정상 사이에 있던 12m 남짓한 바위 벽입니다. 힐러리가 바위와 얼음 사이 틈으로 먼저 올랐고 텐징이 뒤따랐습니다.', 'A rock step a little over 12 m high between the South Summit and the top. Hillary went first, up a gap between rock and ice, and Tenzing followed.', '南峰と頂上のあいだにあった高さ12m余りの岩壁。ヒラリーが岩と氷のすき間を先に登り、テンジンが続きました。', '位於南峰與峰頂之間、高約12公尺多的岩壁。希拉瑞先從岩石與冰之間的縫隙攀上，丹增隨後跟上。', '位于南峰与峰顶之间、高约12米多的岩壁。希拉里先从岩石与冰之间的缝隙攀上，丹增随后跟上。']),
  (['에베레스트의 높이', 'Height of Everest', 'エベレストの標高', '聖母峰的高度', '珠穆朗玛峰的高度'], ['네팔과 중국이 2020년에 함께 발표한 높이는 8,848.86m입니다.', 'Nepal and China jointly announced a height of 8,848.86 m in 2020.', 'ネパールと中国が2020年に共同で発表した標高は8,848.86mです。', '尼泊爾與中國在2020年共同公布的高度為8,848.86公尺。', '尼泊尔与中国在2020年共同公布的高度为8,848.86米。'])]],
 'giants': ['1950 · 1954', [
  (['첫 8,000m 봉우리', 'The first 8,000 m peak', 'はじめての8,000m峰', '第一座8,000公尺高峰', '第一座8,000米高峰'], ['프랑스 원정대는 산을 찾는 정찰부터 등정까지 한 시즌에 마쳤습니다. 에르조그는 손가락도 대부분 잃었습니다.', 'The French team went from finding a way to the mountain to the summit in one season. Herzog also lost most of his fingers.', 'フランス隊は山へのルート探しから登頂までを1シーズンで終えました。エルゾーグは手の指もほとんど失いました。', '法國遠征隊在一個登山季內，從勘查路線一路完成登頂。埃爾佐格也失去了大部分手指。', '法国远征队在一个登山季内，从勘查路线一路完成登顶。埃尔佐格也失去了大部分手指。']),
  (['K2와 아브루치 능선', 'K2 and the Abruzzi Ridge', 'K2とアブルッツィ稜', 'K2 與阿布魯齊山稜', 'K2 与阿布鲁齐山脊'], ['세계에서 두 번째로 높은 산의 남동릉입니다. 1909년 아브루치 공작의 원정대는 약 6,250m에서 돌아섰습니다.', 'The southeast ridge of the second-highest mountain in the world. The Duke of the Abruzzi’s party turned back at about 6,250 m in 1909.', '世界で2番目に高い山の南東稜。1909年、アブルッツィ公の隊は約6,250mで引き返しました。', '世界第二高峰的東南稜。1909年，阿布魯齊公爵的隊伍在約6,250公尺處折返。', '世界第二高峰的东南山脊。1909年，阿布鲁齐公爵的队伍在约6,250米处折返。']),
  (['알펜글로우', 'Alpenglow', 'アルペングロー', '高山輝', '高山辉'], ['해가 낮을 때 햇빛은 공기를 길게 지나며 푸른빛을 잃습니다. 남은 붉은빛이 설산에 닿아 산이 분홍과 금색으로 보입니다.', 'When the sun is low, its light loses blue on the long path through the air. The red that remains colors snowy peaks pink and gold.', '太陽が低いとき、光は空気の中を長く通って青みを失います。残った赤い光が雪山を桃色や金色に染めます。', '太陽低垂時，陽光穿過較長的大氣路徑而失去藍光，剩下的紅光把雪山染成粉紅與金色。', '太阳低垂时，阳光穿过较长的大气路径而失去蓝光，剩下的红光把雪山染成粉红与金色。'])]],
 'terrain': ['', [
  (['산의 모양', 'Shape of the mountains', '山の形', '山的形狀', '山的形状'], ['에베레스트와 K2는 NASA SRTM, 몽블랑은 EU-DEM 표고를 바탕으로 했습니다. 안나푸르나는 봉우리의 실제 위치와 높이에 맞춰 재구성했습니다.', 'Everest and K2 are based on NASA SRTM elevation, Mont Blanc on EU-DEM. Annapurna is reconstructed from real peak positions and heights.', 'エベレストとK2はNASA SRTM、モンブランはEU-DEMの標高をもとにしています。アンナプルナは実際の峰の位置と標高に合わせて再現しました。', '聖母峰與 K2 以 NASA SRTM 高程為底，白朗峰以 EU-DEM 為底。安納普爾納峰則依山峰實際位置與高度重建。', '珠穆朗玛峰与 K2 以 NASA SRTM 高程为底，勃朗峰以 EU-DEM 为底。安纳布尔纳峰则按山峰实际位置与高度重建。']),
  (['만든 부분', 'What was made', 'つくった部分', '製作的部分', '制作的部分'], ['바위의 잔결, 크레바스의 자리, 등반가의 생김새와 걸음은 연출입니다. 등산복과 장비는 그 시대의 일반적인 모습을 따랐습니다.', 'Fine rock detail, the positions of crevasses, and the climbers’ looks and steps are staged. Clothing and gear follow what was typical of each period.', '岩の細部、クレバスの位置、登山者の姿や歩みは演出です。服装と装備は各時代の一般的なものに合わせました。', '岩石細節、冰隙位置、登山者的樣貌與步伐為演出。服裝與裝備依照各時代的常見樣式。', '岩石细节、冰裂缝位置、登山者的样貌与步伐为演出。服装与装备依照各时代的常见样式。']),
  (['FPV 비행', 'FPV flight', 'FPV飛行', 'FPV 飛行', 'FPV 飞行'], ['눈보라 속 빙하에서 구름 위 정상까지 이어지는 상상의 드론 비행입니다. 빙하와 능선 사이의 이동은 화이트아웃 속에서 건너뜁니다.', 'An imagined drone flight from a glacier in a blizzard to the summit above the clouds. The jump from glacier to ridge happens inside the whiteout.', '吹雪の氷河から雲の上の頂まで続く、想像のドローン飛行です。氷河から稜線への移動はホワイトアウトの中で省いています。', '從暴風雪中的冰河到雲海之上峰頂的想像空拍飛行。冰河到山稜之間的路程在白矇天中略過。', '从暴风雪中的冰川到云海之上峰顶的想象航拍飞行。冰川到山脊之间的路程在乳白天空中略过。'])]],
}
TER_T = ['이 작품의 지형과 연출', 'Terrain and staging', 'この作品の地形と演出', '本作的地形與演出', '本作的地形与演出']


def ts(x):
    ms = round(x * 1000); return '%02d:%02d:%02d,%03d' % (ms // 3600000, ms // 60000 % 60, ms // 1000 % 60, ms % 1000)


def dump(p, o):
    open(p, 'w', encoding='utf-8').write(json.dumps(o, ensure_ascii=False, separators=(',', ':')) + '\n')


def main():
    for g in [c[3] for c in CH] + [s[2] for s in SUBS + FSUB] + [x for c in CH for b in c[4] for x in b[1:5]]:
        assert len(g) == 5 and all(x.strip() for x in g), g
    dump(os.path.join(OUT, 'chapters.json'), dict(id='mountaineering-3d', duration=124, srtOffset=0, chapters=[dict(no=i + 1, id=c[0], start=c[1], end=c[2], beats=[b[0] for b in c[4]]) for i, c in enumerate(CH)], flight=dict(duration=46, chapters=[dict(no=i + 1, id=c[0], start=c[1], end=c[2], beats=[c[1]]) for i, c in enumerate(FPV)])))
    for k, l in enumerate(L):
        dump(os.path.join(OUT, 'i18n-%s.json' % l), dict(lang=l, title=TITLE[k], subtitle=SUB[k], scenes=[dict(title=c[3][k], beats=[dict(date=b[1][k], label=b[2][k], value=b[3][k], src=b[4][k]) for b in c[4]]) for c in CH],
             flight=dict(title=['FPV 비행', 'FPV flight', 'FPV飛行', 'FPV 飛行', 'FPV 飞行'][k], scenes=[dict(title=c[3][k], beats=[dict(date=c[3][k], label=['FPV 비행', 'FPV flight', 'FPV飛行', 'FPV 飛行', 'FPV 飞行'][k], value=c[4][k], src=ACT[k])]) for c in FPV], subs=[dict(a=a, b=b, t=t[k]) for a, b, t in FSUB])))
        open(os.path.join(OUT, l + '.srt'), 'w', encoding='utf-8').write('\n'.join('%d\n%s --> %s\n%s\n' % (i + 1, ts(a), ts(b), t[k]) for i, (a, b, t) in enumerate(SUBS)))
    it = [dict(id=c[0], l=[dict(t=c[3][k], y=WB[c[0]][0], d=[[h[k], x[k]] for h, x in WB[c[0]][1]], s=WB[c[0]][1][0][1][k]) for k in range(5)]) for c in CH]
    it.append(dict(id='terrain', l=[dict(t=TER_T[k], y='', d=[[h[k], x[k]] for h, x in WB['terrain'][1]], s=WB['terrain'][1][0][1][k]) for k in range(5)]))
    open(os.path.join(ROOT, 'assets', 'wordbook', 'mountaineering-3d.json'), 'w', encoding='utf-8').write(json.dumps(dict(slug='mountaineering-3d', dir='specials', title=TITLE, items=it), ensure_ascii=False))
    print('자막 %d+%d줄 × 5개국어, 단어장 %d항목' % (len(SUBS), len(FSUB), len(it)))


if __name__ == '__main__':
    main()
