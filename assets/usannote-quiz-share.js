/*! usannote-quiz-share.js v1.1.0 (2027-01-02) — 지도 끝 3문제 퀴즈 · 점수 공유 이미지 · 다음 지도 연결
   붙이는 법: 지도 html 의 </body> 바로 앞에 한 줄
     <script src="assets/usannote-quiz-share.js?v=1.1.0" defer></script>
   지도 코드는 고치지 않는다. window.ROME · window.USAN_DGATE · #docentAudio 를 읽기만 한다.
   바깥 서버 호출 0. 점 지구본의 해안선 자료: Natural Earth(공개 도메인) */
(function (w, d) {
'use strict';
if (w.USANQuiz) return;
var DATA = {"version":"1.0.0","maps":[{"slug":"history-map","title":["한국사","Korean History","韓国史","韓國史","韩国史"],"tease":["고조선에서 오늘까지","From Gojoseon to the present","古朝鮮から現在まで","從古朝鮮到今天","从古朝鲜到今天"],"scenes":25,"next":["world-civ-map","ww2-map","exploration-map"],"questions":[{"scene":7,"ask":["612년 살수에서 수나라 군대를 크게 이긴 고구려 장군은 누구일까요?","Which Goguryeo general defeated the Sui army at Salsu in 612?","612年、薩水で隋の軍を破った高句麗の将軍は誰でしょう。","612年在薩水大敗隋軍的高句麗將軍是誰？","612年在萨水大败隋军的高句丽将军是谁？"],"options":[["을지문덕","Eulji Mundeok","乙支文徳","乙支文德","乙支文德"],["연개소문","Yeon Gaesomun","淵蓋蘇文","淵蓋蘇文","渊盖苏文"],["양만춘","Yang Manchun","楊万春","楊萬春","杨万春"],["온달","Ondal","温達","溫達","温达"]],"why":["살수는 지금의 청천강으로 봅니다. 을지문덕은 평양 가까이 들어왔다가 물러나던 수나라 별동대를 공격했습니다.","Salsu is thought to be today's Cheongcheon River. Eulji Mundeok struck the Sui detachment as it withdrew from near Pyongyang.","薩水は現在の清川江とされます。乙支文徳は、平壌の近くまで来て退く隋の別働隊を攻めました。","一般認為薩水就是今天的清川江。隋軍別動隊逼近平壤後撤退時，乙支文德發動了攻擊。","一般认为萨水就是今天的清川江。隋军别动队逼近平壤后撤退时，乙支文德发动了攻击。"]},{"scene":12,"ask":["698년 대조영이 세운 나라는 어디일까요?","Which state did Dae Joyeong found in 698?","698年に大祚栄が建てた国はどこでしょう。","698年大祚榮建立的國家是哪一個？","698年大祚荣建立的国家是哪一个？"],"options":[["발해","Balhae","渤海","渤海","渤海"],["후고구려","Later Goguryeo","後高句麗","後高句麗","后高句丽"],["부여","Buyeo","扶余","扶餘","扶余"],["옥저","Okjeo","沃沮","沃沮","沃沮"]],"why":["대조영은 동모산에서 발해를 세웠습니다. 발해는 926년까지 이어졌습니다.","Dae Joyeong founded Balhae at Dongmosan. It lasted until 926.","大祚栄は東牟山で渤海を建てました。渤海は926年まで続きました。","大祚榮在東牟山建立渤海。渤海延續到926年。","大祚荣在东牟山建立渤海。渤海延续到926年。"]},{"scene":21,"ask":["1876년 강화도 조약으로 이어진 사건은 무엇일까요?","Which event led to the Ganghwa Treaty of 1876?","1876年の江華島条約につながった事件は何でしょう。","促成1876年《江華島條約》的事件是哪一個？","促成1876年《江华岛条约》的事件是哪一个？"],"options":[["운요호 사건","The Unyo incident","雲揚号事件","雲揚號事件","云扬号事件"],["병인양요","The French expedition of 1866","丙寅洋擾","丙寅洋擾","丙寅洋扰"],["신미양요","The US expedition of 1871","辛未洋擾","辛未洋擾","辛未洋扰"],["갑신정변","The Gapsin Coup","甲申政変","甲申政變","甲申政变"]],"why":["1875년 일본 군함 운요호가 강화도 앞바다에서 조선군과 충돌했습니다. 조약에 따라 부산, 원산, 인천이 차례로 열렸습니다.","In 1875 the Japanese warship Unyo clashed with Joseon forces off Ganghwa Island. Under the treaty, Busan, Wonsan and Incheon opened in turn.","1875年、日本の軍艦雲揚が江華島の沖で朝鮮軍と衝突しました。条約により釜山、元山、仁川が順に開かれました。","1875年，日本軍艦雲揚號在江華島外海與朝鮮軍發生衝突。依照條約，釜山、元山、仁川陸續開港。","1875年，日本军舰云扬号在江华岛外海与朝鲜军发生冲突。依照条约，釜山、元山、仁川陆续开港。"]}]},{"slug":"world-civ-map","title":["세계 4대 문명","The Four Great Civilizations","世界四大文明","世界四大文明","世界四大文明"],"tease":["네 강가에서 시작된 도시와 문자","Cities and writing along four rivers","四つの川から始まった都市と文字","四條大河邊的城市與文字","四条大河边的城市与文字"],"scenes":8,"next":["roman-empire-map","bible-map","history-map"],"questions":[{"scene":2,"ask":["쐐기 문자와 60진법을 남긴 사람들은 누구일까요?","Who left us cuneiform writing and the base-60 number system?","楔形文字と六十進法を残した人々は誰でしょう。","留下楔形文字與六十進位的是哪些人？","留下楔形文字与六十进制的是哪些人？"],"options":[["수메르인","The Sumerians","シュメール人","蘇美人","苏美尔人"],["고대 이집트인","The ancient Egyptians","古代エジプト人","古埃及人","古埃及人"],["인더스 문명 사람들","The people of the Indus","インダス文明の人々","印度河文明的人們","印度河文明的人们"],["상나라 사람들","The people of Shang China","殷(商)の人々","商朝人","商朝人"]],"why":["수메르인은 메소포타미아 남부에 도시 국가를 세우고 점토판에 글자를 새겼습니다. 1시간을 60분으로 나누는 방식도 60진법에서 왔습니다.","The Sumerians built city-states in southern Mesopotamia and wrote on clay tablets. Our 60-minute hour also comes from base 60.","シュメール人はメソポタミア南部に都市国家を築き、粘土板に文字を刻みました。1時間を60分に分けるのも六十進法の名残です。","蘇美人在美索不達米亞南部建立城邦，並在泥板上刻字。把1小時分成60分鐘也源自六十進位。","苏美尔人在美索不达米亚南部建立城邦，并在泥板上刻字。把1小时分成60分钟也源自六十进制。"]},{"scene":5,"ask":["격자 모양 도로와 하수도를 갖춘 모헨조다로는 어느 문명의 도시일까요?","Mohenjo-daro had a street grid and drains. Which civilization built it?","格子状の道路と下水道を備えたモヘンジョ・ダロは、どの文明の都市でしょう。","擁有棋盤式道路與下水道的摩亨佐達羅，屬於哪個文明？","拥有方格道路与下水道的摩亨佐达罗，属于哪个文明？"],"options":[["인더스 문명","Indus","インダス文明","印度河文明","印度河文明"],["메소포타미아 문명","Mesopotamia","メソポタミア文明","美索不達米亞文明","美索不达米亚文明"],["이집트 문명","Egypt","エジプト文明","埃及文明","埃及文明"],["황허 문명","Yellow River","黄河文明","黃河文明","黄河文明"]],"why":["모헨조다로는 구운 벽돌로 지은 계획도시였습니다. 집에서 나온 물은 길 옆 하수도로 흘렀습니다.","Mohenjo-daro was a planned city of fired brick. Waste water ran from the houses into drains along the streets.","モヘンジョ・ダロは焼きレンガで造られた計画都市でした。家から出た水は道沿いの下水道へ流れました。","摩亨佐達羅是用燒磚建成的計畫城市。住家排出的水會流入街邊的下水道。","摩亨佐达罗是用烧砖建成的规划城市。住家排出的水会流入街边的下水道。"]},{"scene":6,"ask":["상나라에서 점친 내용을 거북 껍데기와 짐승 뼈에 새긴 글자는 무엇일까요?","Which script did Shang diviners carve on turtle shells and animal bones?","殷(商)で占いの内容を亀の甲羅や獣の骨に刻んだ文字は何でしょう。","商朝人把占卜內容刻在龜甲與獸骨上的文字是什麼？","商朝人把占卜内容刻在龟甲与兽骨上的文字是什么？"],"options":[["갑골문","Oracle bone script","甲骨文字","甲骨文","甲骨文"],["쐐기 문자","Cuneiform","楔形文字","楔形文字","楔形文字"],["이집트 상형문자","Egyptian hieroglyphs","ヒエログリフ","埃及聖書體","埃及圣书体"],["페니키아 문자","Phoenician alphabet","フェニキア文字","腓尼基字母","腓尼基字母"]],"why":["갑골문은 지금의 안양에 있는 은허에서 많이 나왔습니다. 오늘날 한자의 옛 모습을 보여 줍니다.","Many oracle bones were found at Yinxu, in today's Anyang. They show an early form of Chinese characters.","甲骨文字は現在の安陽にある殷墟で多く見つかりました。今の漢字の古い姿を伝えています。","大量甲骨文出土於今天安陽的殷墟，保留了漢字早期的樣貌。","大量甲骨文出土于今天安阳的殷墟，保留了汉字早期的样貌。"]}]},{"slug":"roman-empire-map","title":["로마 제국","The Roman Empire","ローマ帝国","羅馬帝國","罗马帝国"],"tease":["공화정에서 476년까지","From the Republic to 476","共和政から476年まで","從共和到476年","从共和到476年"],"scenes":10,"next":["crusades-map","bible-map","world-civ-map"],"questions":[{"scene":2,"ask":["기원전 218년 군대를 이끌고 알프스를 넘은 장군은 누구일까요?","Which general led an army across the Alps in 218 BC?","紀元前218年、軍を率いてアルプスを越えた将軍は誰でしょう。","西元前218年率軍翻越阿爾卑斯山的將軍是誰？","公元前218年率军翻越阿尔卑斯山的将军是谁？"],"options":[["한니발","Hannibal","ハンニバル","漢尼拔","汉尼拔"],["스키피오","Scipio","スキピオ","西庇阿","西庇阿"],["하밀카르","Hamilcar","ハミルカル","哈米爾卡","哈米尔卡"],["카이사르","Caesar","カエサル","凱撒","恺撒"]],"why":["카르타고의 한니발은 코끼리까지 이끌고 이탈리아로 들어갔습니다. 기원전 216년에는 칸나에에서 로마군을 크게 이겼습니다.","Hannibal of Carthage brought even elephants into Italy. In 216 BC he crushed a Roman army at Cannae.","カルタゴのハンニバルは象まで連れてイタリアに入りました。紀元前216年にはカンナエでローマ軍を大きく破りました。","迦太基的漢尼拔甚至帶著大象進入義大利。西元前216年，他在坎尼大敗羅馬軍。","迦太基的汉尼拔甚至带着大象进入意大利。公元前216年，他在坎尼大败罗马军。"]},{"scene":5,"ask":["로마 제국의 영토가 가장 넓었을 때의 황제는 누구일까요?","Who was emperor when Rome's territory was at its largest?","ローマ帝国の領土が最も広かったときの皇帝は誰でしょう。","羅馬帝國版圖最大時的皇帝是誰？","罗马帝国版图最大时的皇帝是谁？"],"options":[["트라야누스","Trajan","トラヤヌス","圖拉真","图拉真"],["아우구스투스","Augustus","アウグストゥス","奧古斯都","奥古斯都"],["콘스탄티누스 1세","Constantine I","コンスタンティヌス1世","君士坦丁一世","君士坦丁一世"],["디오클레티아누스","Diocletian","ディオクレティアヌス","戴克里先","戴克里先"]],"why":["트라야누스는 다키아를 차지하고 메소포타미아까지 나아갔습니다. 117년 무렵 영토는 약 5,000,000제곱킬로미터였습니다.","Trajan took Dacia and pushed into Mesopotamia. Around 117 the empire covered about 5,000,000 square kilometers.","トラヤヌスはダキアを得て、メソポタミアまで進みました。117年ごろの領土は約5,000,000平方キロメートルでした。","圖拉真取得達契亞，並進軍美索不達米亞。117年前後，版圖約5,000,000平方公里。","图拉真取得达契亚，并进军美索不达米亚。117年前后，版图约5,000,000平方公里。"]},{"scene":7,"ask":["330년 로마 제국의 새 수도로 봉헌된 도시는 어디일까요?","Which city was dedicated as Rome's new capital in 330?","330年にローマ帝国の新しい都として献都された都市はどこでしょう。","330年正式成為羅馬帝國新都的城市是哪一座？","330年正式成为罗马帝国新都的城市是哪一座？"],"options":[["콘스탄티노폴리스","Constantinople","コンスタンティノープル","君士坦丁堡","君士坦丁堡"],["라벤나","Ravenna","ラヴェンナ","拉溫納","拉文纳"],["안티오키아","Antioch","アンティオキア","安條克","安条克"],["알렉산드리아","Alexandria","アレクサンドリア","亞歷山大","亚历山大"]],"why":["콘스탄티누스 1세가 비잔티움 자리에 세운 도시입니다. 지금의 이스탄불입니다.","Constantine I built it on the site of Byzantium. Today it is Istanbul.","コンスタンティヌス1世がビュザンティオンの地に築いた都市です。現在のイスタンブールです。","君士坦丁一世在拜占庭舊址上建立了這座城市，也就是今天的伊斯坦堡。","君士坦丁一世在拜占庭旧址上建立了这座城市，也就是今天的伊斯坦布尔。"]}]},{"slug":"bible-map","title":["성경의 역사","Bible History","聖書の歴史","聖經歷史","圣经历史"],"tease":["우르에서 로마까지 이어진 길","The road from Ur to Rome","ウルからローマへ続く道","從吾珥到羅馬的路","从吾珥到罗马的路"],"scenes":8,"next":["roman-empire-map","crusades-map","world-civ-map"],"questions":[{"scene":1,"ask":["성경에서 아브라함 가족이 처음 길을 떠난 도시는 어디일까요?","In the Bible, from which city did Abraham's family first set out?","聖書で、アブラハムの一家が最初に旅立った都市はどこでしょう。","在聖經中，亞伯拉罕一家最初從哪座城市出發？","在圣经中，亚伯拉罕一家最初从哪座城市出发？"],"options":[["우르","Ur","ウル","吾珥","吾珥"],["바벨론","Babylon","バビロン","巴比倫","巴比伦"],["니느웨","Nineveh","ニネベ","尼尼微","尼尼微"],["다메섹","Damascus","ダマスコ","大馬士革","大马士革"]],"why":["창세기에 따르면 아브라함 가족은 우르를 떠나 하란에 머물렀습니다. 아브라함은 그 뒤 가나안으로 갔습니다.","According to Genesis, the family left Ur and stayed in Haran. Abraham later went on to Canaan.","創世記によると、一家はウルを出てハランにとどまりました。アブラハムはその後カナンへ向かいました。","根據創世記，亞伯拉罕一家離開吾珥後住在哈蘭，之後亞伯拉罕前往迦南。","根据创世记，亚伯拉罕一家离开吾珥后住在哈兰，之后亚伯拉罕前往迦南。"]},{"scene":2,"ask":["성경에서 모세가 십계명을 받은 산은 어디일까요?","In the Bible, on which mountain did Moses receive the Ten Commandments?","聖書で、モーセが十戒を授かった山はどこでしょう。","在聖經中，摩西在哪座山領受十誡？","在圣经中，摩西在哪座山领受十诫？"],"options":[["시내산","Mount Sinai","シナイ山","西奈山","西奈山"],["느보산","Mount Nebo","ネボ山","尼波山","尼波山"],["갈멜산","Mount Carmel","カルメル山","迦密山","迦密山"],["감람산","Mount of Olives","オリーブ山","橄欖山","橄榄山"]],"why":["출애굽기에 따르면 이스라엘 백성은 이집트를 나온 뒤 이 산에 이르렀습니다. 시내산의 실제 위치는 지금도 의견이 갈립니다.","According to Exodus, the Israelites reached it after leaving Egypt. Its actual location is still debated.","出エジプト記によると、イスラエルの民はエジプトを出た後この山に着きました。実際の場所は今も意見が分かれています。","根據出埃及記，以色列人離開埃及後來到這座山。它的實際位置至今仍有爭議。","根据出埃及记，以色列人离开埃及后来到这座山。它的实际位置至今仍有争议。"]},{"scene":8,"ask":["사도행전에서 바울이 호송되어 마지막에 도착한 도시는 어디일까요?","In Acts, which city does Paul finally reach as a prisoner?","使徒言行録で、護送されたパウロが最後に着いた都市はどこでしょう。","在使徒行傳中，保羅被押送後最終抵達哪座城市？","在使徒行传中，保罗被押送后最终抵达哪座城市？"],"options":[["로마","Rome","ローマ","羅馬","罗马"],["아테네","Athens","アテネ","雅典","雅典"],["고린도","Corinth","コリント","哥林多","哥林多"],["에베소","Ephesus","エフェソ","以弗所","以弗所"]],"why":["바울이 탄 배는 몰타섬 앞에서 난파했습니다. 바울은 섬에서 석 달을 지낸 뒤 로마로 갔습니다.","Paul's ship was wrecked off Malta. He spent three months on the island before going on to Rome.","パウロの乗った船はマルタ島の沖で難破しました。島で三か月を過ごした後、ローマへ向かいました。","保羅搭乘的船在馬耳他島外失事。他在島上停留三個月後前往羅馬。","保罗搭乘的船在马耳他岛外失事。他在岛上停留三个月后前往罗马。"]}]},{"slug":"crusades-map","title":["십자군 전쟁","The Crusades","十字軍","十字軍東征","十字军东征"],"tease":["1095년 클레르몽에서 1291년 아크레까지","From Clermont in 1095 to Acre in 1291","1095年クレルモンから1291年アッコンまで","從1095年克萊蒙到1291年阿卡","从1095年克莱蒙到1291年阿卡"],"scenes":8,"next":["exploration-map","roman-empire-map","bible-map"],"questions":[{"scene":1,"ask":["1095년 클레르몽에서 동방 원정을 호소한 교황은 누구일까요?","Which pope called for an expedition to the East at Clermont in 1095?","1095年、クレルモンで東方遠征を呼びかけた教皇は誰でしょう。","1095年在克萊蒙號召東征的教宗是誰？","1095年在克莱蒙号召东征的教皇是谁？"],"options":[["우르바누스 2세","Urban II","ウルバヌス2世","烏爾班二世","乌尔班二世"],["그레고리우스 7세","Gregory VII","グレゴリウス7世","格列高利七世","格列高利七世"],["인노켄티우스 3세","Innocent III","インノケンティウス3世","英諾森三世","英诺森三世"],["보니파키우스 8세","Boniface VIII","ボニファティウス8世","博義八世","博义八世"]],"why":["같은 해 비잔티움 황제가 군사 지원을 요청했습니다. 이듬해 제후들이 이끄는 군대가 출발했습니다.","The Byzantine emperor had asked for military help that same year. Armies led by nobles set out the next year.","同じ年、ビザンツ皇帝が援軍を求めていました。翌年、諸侯の率いる軍が出発しました。","同一年，拜占庭皇帝曾請求軍事援助。隔年，諸侯率領的軍隊出發。","同一年，拜占庭皇帝曾请求军事援助。次年，诸侯率领的军队出发。"]},{"scene":3,"ask":["1187년 하틴 전투에서 이기고 예루살렘에 들어간 지도자는 누구일까요?","Who won at Hattin in 1187 and then took Jerusalem?","1187年、ヒッティーンの戦いに勝ちエルサレムに入った指導者は誰でしょう。","1187年在哈丁獲勝並進入耶路撒冷的領袖是誰？","1187年在哈丁获胜并进入耶路撒冷的领袖是谁？"],"options":[["살라딘","Saladin","サラディン","薩拉丁","萨拉丁"],["누르 앗딘","Nur ad-Din","ヌール・アッディーン","努爾丁","努尔丁"],["바이바르스","Baybars","バイバルス","拜巴爾","拜巴尔"],["리처드 1세","Richard I","リチャード1世","理查一世","理查一世"]],"why":["살라딘은 이집트와 시리아를 하나로 묶었습니다. 7월에 하틴에서 이기고 10월에 예루살렘을 차지했습니다.","Saladin had united Egypt and Syria. He won at Hattin in July and took Jerusalem in October.","サラディンはエジプトとシリアをまとめました。7月にヒッティーンで勝ち、10月にエルサレムを取りました。","薩拉丁統一了埃及與敘利亞。他在7月於哈丁獲勝，10月取得耶路撒冷。","萨拉丁统一了埃及与叙利亚。他在7月于哈丁获胜，10月取得耶路撒冷。"]},{"scene":5,"ask":["1204년 제4차 십자군이 약탈한 도시는 어디일까요?","Which city did the Fourth Crusade sack in 1204?","1204年に第4回十字軍が略奪した都市はどこでしょう。","1204年第四次十字軍劫掠的城市是哪一座？","1204年第四次十字军洗劫的城市是哪一座？"],"options":[["콘스탄티노폴리스","Constantinople","コンスタンティノープル","君士坦丁堡","君士坦丁堡"],["예루살렘","Jerusalem","エルサレム","耶路撒冷","耶路撒冷"],["다미에타","Damietta","ダミエッタ","達米埃塔","达米埃塔"],["아크레","Acre","アッコン","阿卡","阿卡"]],"why":["원정대는 베네치아에 진 운송비 빚과 비잔티움 황위 다툼에 얽혔습니다. 그 끝에 같은 기독교 도시를 공격했습니다.","The army was tangled up in transport debts to Venice and a Byzantine succession dispute. It ended up attacking a fellow Christian city.","遠征軍はヴェネツィアへの輸送費の借りとビザンツの帝位争いに巻き込まれました。その末に同じキリスト教の都市を攻めました。","遠征軍捲入欠威尼斯的運輸費與拜占庭的皇位之爭，最後攻擊了同為基督教的城市。","远征军卷入欠威尼斯的运输费与拜占庭的皇位之争，最后攻击了同为基督教的城市。"]}]},{"slug":"exploration-map","title":["대항해시대","The Age of Discovery","大航海時代","大航海時代","大航海时代"],"tease":["바다로 이어진 세계와 그 대가","A world joined by sea, and what it cost","海でつながった世界とその代償","由海洋連起的世界與代價","由海洋连起的世界与代价"],"scenes":8,"next":["money-power-map","crusades-map","history-map"],"questions":[{"scene":1,"ask":["1453년 콘스탄티노폴리스를 함락한 나라는 어디일까요?","Which state captured Constantinople in 1453?","1453年にコンスタンティノープルを攻め落とした国はどこでしょう。","1453年攻陷君士坦丁堡的是哪個國家？","1453年攻陷君士坦丁堡的是哪个国家？"],"options":[["오스만 제국","The Ottoman Empire","オスマン帝国","奧斯曼帝國","奥斯曼帝国"],["맘루크 술탄국","The Mamluk Sultanate","マムルーク朝","馬木留克蘇丹國","马木留克苏丹国"],["베네치아 공화국","The Republic of Venice","ヴェネツィア共和国","威尼斯共和國","威尼斯共和国"],["포르투갈 왕국","The Kingdom of Portugal","ポルトガル王国","葡萄牙王國","葡萄牙王国"]],"why":["포위는 53일 동안 이어졌습니다. 도시가 넘어간 뒤에도 동방 무역로는 끊기지 않았습니다.","The siege lasted 53 days. Trade routes to the East stayed open even after the city fell.","包囲は53日間続きました。都市が落ちた後も東方との交易路は途絶えませんでした。","圍城持續了53天。城市易主之後，通往東方的貿易路線並未中斷。","围城持续了53天。城市易主之后，通往东方的贸易路线并未中断。"]},{"scene":5,"ask":["1498년 아프리카 남단을 돌아 인도 캘리컷에 도착한 항해자는 누구일까요?","Who sailed around southern Africa and reached Calicut, India, in 1498?","1498年、アフリカ南端を回ってインドのカリカットに着いた航海者は誰でしょう。","1498年繞過非洲南端抵達印度卡利卡特的航海家是誰？","1498年绕过非洲南端抵达印度卡利卡特的航海家是谁？"],"options":[["바스쿠 다 가마","Vasco da Gama","ヴァスコ・ダ・ガマ","瓦斯科·達伽馬","瓦斯科·达·伽马"],["크리스토퍼 콜럼버스","Christopher Columbus","クリストファー・コロンブス","克里斯多福·哥倫布","克里斯托弗·哥伦布"],["바르톨로메우 디아스","Bartolomeu Dias","バルトロメウ・ディアス","巴爾托洛梅烏·迪亞士","巴尔托洛梅乌·迪亚士"],["페르디난드 마젤란","Ferdinand Magellan","フェルディナンド・マゼラン","斐迪南·麥哲倫","斐迪南·麦哲伦"]],"why":["약 170명이 배 4척으로 떠났습니다. 돌아온 사람은 약 55명이었습니다.","About 170 men left on four ships. About 55 came back.","約170人が4隻の船で出発しました。戻ったのは約55人でした。","約170人乘4艘船出發，回來的約有55人。","约170人乘4艘船出发，回来的约有55人。"]},{"scene":6,"ask":["1522년 첫 세계 일주를 마치고 스페인에 돌아온 배는 무엇일까요?","Which ship returned to Spain in 1522 after the first voyage around the world?","1522年、初の世界一周を終えてスペインに戻った船はどれでしょう。","1522年完成首次環球航行並返回西班牙的是哪艘船？","1522年完成首次环球航行并返回西班牙的是哪艘船？"],"options":[["빅토리아호","Victoria","ビクトリア号","維多利亞號","维多利亚号"],["트리니다드호","Trinidad","トリニダード号","千里達號","特立尼达号"],["산타마리아호","Santa María","サンタ・マリア号","聖瑪利亞號","圣玛利亚号"],["산가브리엘호","São Gabriel","サン・ガブリエル号","聖加百列號","圣加百列号"]],"why":["마젤란은 1521년 막탄에서 숨졌고, 엘카노가 남은 항해를 이끌었습니다. 이 배로 돌아온 사람은 18명이었습니다.","Magellan was killed at Mactan in 1521, and Elcano led the rest of the voyage. Eighteen men came home on this ship.","マゼランは1521年にマクタンで命を落とし、エルカノが残りの航海を率いました。この船で戻ったのは18人でした。","麥哲倫於1521年在馬克坦身亡，由埃爾卡諾完成剩下的航程。乘這艘船返回的有18人。","麦哲伦于1521年在马克坦身亡，由埃尔卡诺完成剩下的航程。乘这艘船返回的有18人。"]}]},{"slug":"money-power-map","title":["돈의 권력 이동사","The Power Shifts of Money","お金の権力移動史","金錢權力轉移史","金钱权力转移史"],"tease":["고대 주화에서 달러까지","From ancient coins to the dollar","古代の貨幣からドルまで","從古代鑄幣到美元","从古代铸币到美元"],"scenes":8,"next":["ww1-map","exploration-map","ww2-map"],"questions":[{"scene":1,"ask":["1024년 송나라 정부가 쓰촨에서 발행한 종이 돈은 무엇일까요?","What was the paper money the Song government issued in Sichuan in 1024?","1024年に宋の政府が四川で発行した紙のお金は何でしょう。","1024年宋朝官方在四川發行的紙幣叫什麼？","1024年宋朝官方在四川发行的纸币叫什么？"],"options":[["교자","Jiaozi","交子","交子","交子"],["회자","Huizi","会子","會子","会子"],["교초","Jiaochao","交鈔","交鈔","交钞"],["반량전","Banliang","半両銭","半兩錢","半两钱"]],"why":["쓰촨에서는 무거운 철전을 썼습니다. 들고 다니기 힘든 철전을 대신해 교자가 쓰였습니다.","Sichuan used heavy iron coins. Jiaozi stood in for coins that were hard to carry.","四川では重い鉄銭が使われていました。持ち歩きにくい鉄銭の代わりに交子が使われました。","四川使用沉重的鐵錢。交子取代了不便攜帶的鐵錢。","四川使用沉重的铁钱。交子取代了不便携带的铁钱。"]},{"scene":4,"ask":["1602년에 세워져 주민들에게 주식을 공모한 회사는 무엇일까요?","Which company was founded in 1602 and offered shares to residents?","1602年に設立され、住民に株式を公募した会社はどれでしょう。","1602年成立並向居民公開募股的公司是哪一家？","1602年成立并向居民公开募股的公司是哪一家？"],"options":[["네덜란드 동인도회사","Dutch East India Company","オランダ東インド会社","荷蘭東印度公司","荷兰东印度公司"],["영국 동인도회사","English East India Company","イギリス東インド会社","英國東印度公司","英国东印度公司"],["남해회사","South Sea Company","南海会社","南海公司","南海公司"],["허드슨만회사","Hudson's Bay Company","ハドソン湾会社","哈德遜灣公司","哈德逊湾公司"]],"why":["약자로 VOC라고 부릅니다. 이 회사의 주식은 암스테르담에서 사고팔렸습니다.","It is known as the VOC. Its shares were bought and sold in Amsterdam.","略してVOCと呼ばれます。この会社の株式はアムステルダムで売買されました。","它的簡稱是VOC，股份在阿姆斯特丹買賣。","它的简称是VOC，股份在阿姆斯特丹买卖。"]},{"scene":7,"ask":["1971년 달러를 금으로 바꿔 주는 일을 멈춘 미국 대통령은 누구일까요?","Which US president stopped the exchange of dollars for gold in 1971?","1971年にドルと金の交換を止めたアメリカ大統領は誰でしょう。","1971年停止美元兌換黃金的美國總統是誰？","1971年停止美元兑换黄金的美国总统是谁？"],"options":[["리처드 닉슨","Richard Nixon","リチャード・ニクソン","理察·尼克森","理查德·尼克松"],["린든 존슨","Lyndon Johnson","リンドン・ジョンソン","林登·詹森","林登·约翰逊"],["제럴드 포드","Gerald Ford","ジェラルド・フォード","傑拉德·福特","杰拉尔德·福特"],["지미 카터","Jimmy Carter","ジミー・カーター","吉米·卡特","吉米·卡特"]],"why":["그전까지 외국 통화 당국은 35달러를 금 1트로이온스로 바꿀 수 있었습니다. 1973년에는 주요 통화가 변동환율로 옮겨 갔습니다.","Until then, foreign monetary authorities could swap 35 dollars for one troy ounce of gold. By 1973 major currencies were floating.","それまで外国の通貨当局は35ドルを金1トロイオンスに換えられました。1973年には主要通貨が変動相場制に移りました。","在此之前，外國貨幣當局可用35美元兌換1金衡盎司黃金。1973年，主要貨幣轉向浮動匯率。","在此之前，外国货币当局可用35美元兑换1金衡盎司黄金。1973年，主要货币转向浮动汇率。"]}]},{"slug":"ww1-map","title":["1차 세계대전","World War I","第一次世界大戦","第一次世界大戰","第一次世界大战"],"tease":["사라예보에서 베르사유까지","From Sarajevo to Versailles","サラエボからヴェルサイユまで","從塞拉耶佛到凡爾賽","从萨拉热窝到凡尔赛"],"scenes":8,"next":["ww2-map","money-power-map","history-map"],"questions":[{"scene":1,"ask":["1914년 6월 오스트리아·헝가리의 황위 계승자 부부가 암살된 도시는 어디일까요?","In which city were the heir to Austria-Hungary and his wife assassinated in June 1914?","1914年6月、オーストリア＝ハンガリーの帝位継承者夫妻が暗殺された都市はどこでしょう。","1914年6月，奧匈帝國皇儲夫婦在哪座城市遇刺？","1914年6月，奥匈帝国皇储夫妇在哪座城市遇刺？"],"options":[["사라예보","Sarajevo","サラエボ","塞拉耶佛","萨拉热窝"],["베오그라드","Belgrade","ベオグラード","貝爾格勒","贝尔格莱德"],["빈","Vienna","ウィーン","維也納","维也纳"],["부다페스트","Budapest","ブダペスト","布達佩斯","布达佩斯"]],"why":["한 달 뒤 오스트리아·헝가리가 세르비아에 선전포고했습니다. 동맹으로 묶인 나라들이 차례로 전쟁에 들어갔습니다.","A month later Austria-Hungary declared war on Serbia. Countries bound by alliances then joined one after another.","一か月後、オーストリア＝ハンガリーがセルビアに宣戦布告しました。同盟で結ばれた国々が次々に参戦しました。","一個月後，奧匈帝國向塞爾維亞宣戰。受同盟約束的國家接連參戰。","一个月后，奥匈帝国向塞尔维亚宣战。受同盟约束的国家接连参战。"]},{"scene":2,"ask":["1914년 9월 독일군의 파리 진격이 멈춘 전투는 무엇일까요?","Which battle stopped the German advance on Paris in September 1914?","1914年9月、パリへ向かうドイツ軍を止めた戦いはどれでしょう。","1914年9月，哪場戰役擋住了德軍向巴黎的推進？","1914年9月，哪场战役挡住了德军向巴黎的推进？"],"options":[["마른 전투","The Marne","マルヌの戦い","馬恩河戰役","马恩河战役"],["솜 전투","The Somme","ソンムの戦い","索姆河戰役","索姆河战役"],["베르됭 전투","Verdun","ヴェルダンの戦い","凡爾登戰役","凡尔登战役"],["타넨베르크 전투","Tannenberg","タンネンベルクの戦い","坦能堡戰役","坦能堡战役"]],"why":["이 전투 뒤 서부 전선의 군대는 참호를 파고 맞섰습니다. 솜과 베르됭 전투는 1916년에 벌어졌습니다.","After it, armies on the Western Front dug in and faced each other from trenches. The Somme and Verdun came in 1916.","この後、西部戦線の軍は塹壕を掘って向き合いました。ソンムとヴェルダンの戦いは1916年です。","此後，西線軍隊挖掘壕溝對峙。索姆河與凡爾登戰役發生在1916年。","此后，西线军队挖掘堑壕对峙。索姆河与凡尔登战役发生在1916年。"]},{"scene":8,"ask":["1919년 6월 연합국과 독일이 서명한 조약은 무엇일까요?","Which treaty did the Allies and Germany sign in June 1919?","1919年6月に連合国とドイツが調印した条約はどれでしょう。","1919年6月協約國與德國簽署的條約是哪一個？","1919年6月协约国与德国签署的条约是哪一个？"],"options":[["베르사유 조약","Treaty of Versailles","ヴェルサイユ条約","凡爾賽條約","凡尔赛条约"],["트리아농 조약","Treaty of Trianon","トリアノン条約","特里亞農條約","特里亚农条约"],["로잔 조약","Treaty of Lausanne","ローザンヌ条約","洛桑條約","洛桑条约"],["브레스트리토프스크 조약","Treaty of Brest-Litovsk","ブレスト＝リトフスク条約","布列斯特-立陶夫斯克條約","布列斯特-立托夫斯克条约"]],"why":["서명한 날은 6월 28일입니다. 사라예보 암살이 일어난 날에서 꼭 5년 뒤였습니다.","It was signed on 28 June, exactly five years after the assassination in Sarajevo.","調印は6月28日でした。サラエボの暗殺からちょうど5年後です。","簽署日是6月28日，距離塞拉耶佛刺殺事件正好5年。","签署日是6月28日，距离萨拉热窝刺杀事件正好5年。"]}]},{"slug":"ww2-map","title":["2차 세계대전","World War II","第二次世界大戦","第二次世界大戰","第二次世界大战"],"tease":["1939년 폴란드에서 1945년 종전까지","From Poland in 1939 to the end in 1945","1939年ポーランドから1945年の終戦まで","從1939年波蘭到1945年終戰","从1939年波兰到1945年终战"],"scenes":10,"next":["history-map","ww1-map","money-power-map"],"questions":[{"scene":1,"ask":["1939년 9월 1일 독일이 침공한 나라는 어디일까요?","Which country did Germany invade on 1 September 1939?","1939年9月1日にドイツが侵攻した国はどこでしょう。","1939年9月1日德國入侵的國家是哪一個？","1939年9月1日德国入侵的国家是哪一个？"],"options":[["폴란드","Poland","ポーランド","波蘭","波兰"],["프랑스","France","フランス","法國","法国"],["노르웨이","Norway","ノルウェー","挪威","挪威"],["벨기에","Belgium","ベルギー","比利時","比利时"]],"why":["이틀 뒤 영국과 프랑스가 독일에 선전포고했습니다. 9월 17일에는 소련군이 동쪽에서 폴란드로 들어왔습니다.","Two days later Britain and France declared war on Germany. On 17 September Soviet troops entered Poland from the east.","二日後、イギリスとフランスがドイツに宣戦布告しました。9月17日にはソ連軍が東からポーランドに入りました。","兩天後，英國與法國向德國宣戰。9月17日，蘇軍從東面進入波蘭。","两天后，英国与法国向德国宣战。9月17日，苏军从东面进入波兰。"]},{"scene":2,"ask":["1940년 5월 말부터 6월 초까지 연합군 약 338,000명이 철수한 항구는 어디일까요?","From which port were about 338,000 Allied troops evacuated in May and June 1940?","1940年5月末から6月初めに連合軍約338,000人が撤退した港はどこでしょう。","1940年5月底到6月初，約338,000名盟軍從哪個港口撤離？","1940年5月底到6月初，约338,000名盟军从哪个港口撤离？"],"options":[["됭케르크","Dunkirk","ダンケルク","敦克爾克","敦刻尔克"],["칼레","Calais","カレー","加萊","加来"],["셰르부르","Cherbourg","シェルブール","瑟堡","瑟堡"],["르아브르","Le Havre","ル・アーヴル","勒阿弗爾","勒阿弗尔"]],"why":["독일 기갑부대가 해안까지 나아가 연합군을 갈라놓은 뒤였습니다. 프랑스는 6월 22일 휴전 협정에 서명했습니다.","German armor had already reached the coast and split the Allied armies. France signed an armistice on 22 June.","ドイツの機甲部隊が海岸まで進み、連合軍を分断した後でした。フランスは6月22日に休戦協定に調印しました。","當時德國裝甲部隊已推進到海岸，切斷了盟軍。法國於6月22日簽署停戰協定。","当时德国装甲部队已推进到海岸，切断了盟军。法国于6月22日签署停战协定。"]},{"scene":4,"ask":["1941년 6월 독일이 소련을 침공한 작전의 이름은 무엇일까요?","What was the name of Germany's invasion of the Soviet Union in June 1941?","1941年6月、ドイツがソ連に侵攻した作戦の名前は何でしょう。","1941年6月德國入侵蘇聯的作戰代號是什麼？","1941年6月德国入侵苏联的作战代号是什么？"],"options":[["바르바로사 작전","Operation Barbarossa","バルバロッサ作戦","巴巴羅薩計畫","巴巴罗萨计划"],["바다사자 작전","Operation Sea Lion","アシカ作戦","海獅計畫","海狮计划"],["시타델 작전","Operation Citadel","ツィタデレ作戦","堡壘行動","堡垒行动"],["오버로드 작전","Operation Overlord","オーバーロード作戦","大君主作戰","霸王行动"]],"why":["6월 22일에 시작됐습니다. 독일군은 모스크바 앞에서 멈췄고, 12월 5일 소련군이 반격에 나섰습니다.","It began on 22 June. German forces stalled outside Moscow, and the Soviets counterattacked on 5 December.","6月22日に始まりました。ドイツ軍はモスクワの手前で止まり、12月5日にソ連軍が反撃に出ました。","行動於6月22日開始。德軍在莫斯科前受阻，蘇軍於12月5日展開反攻。","行动于6月22日开始。德军在莫斯科前受阻，苏军于12月5日展开反攻。"]}]}]};
var MASK = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAAAAAAAAAAAAAACAAQAAAAAAAAAAAAAAAIADAAAAAAAAAAAAAAAAAPAAAAAAAAAAAAAAAAAAAMABAAAAAAAAAAAABAAAAADgAAAAAAAAAAAAABgAAAAAgAMAAAAAAAAAAAACBAAAAADABwAAAAAAAAAAAAAAAAAAAAD+AAAAAAAAAAAAwAEYAAAAAAB+AAAAAAAAAAAAgAcAAAAAAADwDwAAAAQAAAAADPwBAAAAAAAA+AcAAAAeAAAAAHz+AwAAAAAAAOA/AAAA+AEAAADg/z8AAAAAAAAA/A8AAAB/AAAAAPj/HwAAAAAAAAD8DwAAAP8AAAAA4P8/AAAAAAAAAPB/AAAA+B8DAAAA//8DAAAAAAAAAP5/AAAA/sMAAACA/38AAAAAAAAAAP5/AAAA/4MBAAAA/P8AAAAAAAAAAPz/AQAA/D8GAAAAwP8BAAEAAAAAAPD/HwAAwP/HAAAAAPAzAAAAAAAAAAD+/wcAAPD/IwAAAADoCAAAAAAAAAAA//8HAADw/wEAAAAAQAAAAAAAAAAAAP//DwAA4P8DAAAAAACAAAAAAAAAAAD//z8AAMD/BwAAAMAAcAEAAAAAAAAA/P//AQAA/x8AAAAAAIAXAAAAAAAAAOD//wMAAPj/AQAAAAIGPgAAAAAAAAAA/v8HAADA/z8AAAAwLlAAAAAAAAAAAOD/DwAAAPz/BwAAgPEiAAAAAAAAAAAA/P8AAADA//8AAAAoDgAAAAAAAAAAAID/DwAAAPz/HwAAQMEAAAAAAAAAAAAA+D8AAPD7//8BAAAICAAAAAAAAAAAAOg/AADg////DwAIEAADAAAAAAAAAAAIPwAAwP///z8ADCCCAgAAAAAAAAAAGAQAAOD///8HABwABwQAAAAAAAAAAA4AAADg////HQAO4AMBAAAAAAAAANAAAAAA+P//Pw/AA30gAAAAAAAAAMAfhAAAgP////kDfPADAQAAAAAAAICPIAAAAP7///MP+OEHAAAAAAAAAAAPEAAAAP7///sf/vcfAAAAAAAAAMADAAAAgP//f//h//8vAAAAAAAAAD8AAAAA+P///fn//38AAAAAAAAAfiAAAADw//99/v//fwAAAAAAAKD/DQAAAPj///////8PAAAAAAAA//8AAADA/w3+////PwIAAAAAAP//AQAAwB8A/////4cBAAAAAPj/PwAAAOAB+P///x8xAAAAAPD/PwAAAA6m//z//0cIAAAAAP7/DwAA4MH75///v0MAAAAA/P8/AADgIyfn////AQAAAAD//xcAAHg93P///58AAAAA//8fAAD4P+////8HAAAA4P//DADw//////8PAAAA/P8/AgDw//////8DAADA/+8PANz//////yEAAPz//QGA8P////+PARDw//kAgIj///9/IAAC/4cHAED+////IMDx/zAAAK7///8/Af//IRgA9////9/A/1/GEPj///////9PPAPv////879uHsD7//+Pp+v8gIH/fwA4xwcA/jMARPABCAcAUPgAxAiA/BEAAMAHIAB4AAA=';
var LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN'];
var ME = d.currentScript, OPT = (ME && ME.dataset) || {};
var root = d.documentElement, STORE = 'usanquiz_v1';
/* 공유 이미지의 지구본: [보는 경도, 보는 위도, 표시점 경도, 표시점 위도] */
var GLOBE = {
  'history-map': [118, 26, 127, 37.5], 'world-civ-map': [58, 20, 46, 31], 'roman-empire-map': [20, 32, 12.5, 41.9],
  'bible-map': [38, 22, 35.2, 31.8], 'crusades-map': [28, 26, 35.2, 31.8], 'exploration-map': [-28, 18, -9.1, 38.7],
  'money-power-map': [14, 36, 4.9, 52.4], 'ww1-map': [22, 34, 18.4, 43.9], 'ww2-map': [28, 38, 21, 52.2]
};
var T = {
  end:    ['지도를 끝까지 보셨습니다', 'You reached the end of the map', '地図を最後まで見ました', '您已看完這張地圖', '您已看完这张地图'],
  quiz:   ['{m} 퀴즈', 'Quiz: {m}', '{m} クイズ', '{m} 測驗', '{m} 测验'],
  qn:     ['문제 {i} / {t}', 'Question {i} of {t}', '問題 {i} / {t}', '第 {i} 題，共 {t} 題', '第 {i} 题，共 {t} 题'],
  right:  ['정답입니다', 'Correct', '正解です', '答對了', '答对了'],
  wrong:  ['정답은 {a}입니다', 'Answer: {a}', '正解は「{a}」です', '正確答案是「{a}」', '正确答案是“{a}”'],
  mine:   ['고른 답', 'Your pick', '選んだ答え', '您的選擇', '您的选择'],
  ans:    ['정답', 'Answer', '正解', '正確答案', '正确答案'],
  next:   ['다음 문제', 'Next question', '次の問題', '下一題', '下一题'],
  result: ['결과 보기', 'See result', '結果を見る', '查看結果', '查看结果'],
  score:  ['{t}문제 중 {n}문제를 맞혔습니다', 'You got {n} of {t} right', '{t}問中{n}問正解しました', '{t}題中答對{n}題', '{t}题中答对{n}题'],
  card:   ['{t}문제 중 {n}문제 정답', '{n} of {t} correct', '{t}問中{n}問正解', '{t}題中答對{n}題', '{t}题中答对{n}题'],
  kick:   ['지도 퀴즈', 'Map quiz', '地図クイズ', '地圖測驗', '地图测验'],
  invite: ['지도를 보고 풀어 보세요', 'Watch the map, then try it', '地図を見て解いてみてください', '看完地圖，一起來答題', '看完地图，一起来答题'],
  text:   ['{m} 지도 퀴즈에서 {t}문제 중 {n}문제를 맞혔습니다. 지도를 보고 풀어 보세요.', '{m} map quiz: {n} of {t} correct. Watch the map, then try it.', '「{m}」の地図クイズで{t}問中{n}問正解しました。地図を見て解いてみてください。', '「{m}」地圖測驗，{t}題中答對{n}題。看完地圖，一起來答題。', '“{m}”地图测验，{t}题中答对{n}题。看完地图，一起来答题。'],
  share:  ['점수 공유', 'Share your score', 'スコアを共有', '分享成績', '分享成绩'],
  send:   ['이미지로 공유', 'Share as image', '画像で共有', '以圖片分享', '以图片分享'],
  kakao:  ['카카오톡', 'KakaoTalk', 'カカオトーク', 'KakaoTalk', 'KakaoTalk'],
  save:   ['이미지 저장', 'Save image', '画像を保存', '儲存圖片', '保存图片'],
  copy:   ['링크 복사', 'Copy link', 'リンクをコピー', '複製連結', '复制链接'],
  copied: ['링크를 복사했습니다', 'Link copied', 'リンクをコピーしました', '已複製連結', '已复制链接'],
  kpaste: ['링크를 복사했습니다. 카카오톡 대화창에 붙여 넣으세요.', 'Link copied. Paste it into a KakaoTalk chat.', 'リンクをコピーしました。カカオトークの画面に貼り付けてください。', '已複製連結，請貼到 KakaoTalk 對話中。', '已复制链接，请粘贴到 KakaoTalk 对话中。'],
  nocopy: ['복사하지 못했습니다. 주소창의 주소를 이용해 주세요.', 'Copy failed. Please use the address bar.', 'コピーできませんでした。アドレスバーのURLをご利用ください。', '無法複製，請使用網址列的網址。', '无法复制，请使用地址栏的网址。'],
  noimg:  ['이미지를 만들지 못했습니다. 링크 복사를 이용해 주세요.', 'The image could not be made. Please copy the link instead.', '画像を作れませんでした。リンクのコピーをご利用ください。', '無法產生圖片，請改用複製連結。', '无法生成图片，请改用复制链接。'],
  saved:  ['이미지를 저장했습니다', 'Image saved', '画像を保存しました', '已儲存圖片', '已保存图片'],
  hold:   ['이미지를 길게 눌러 저장할 수도 있습니다', 'You can also press and hold the image to save it', '画像を長押しして保存することもできます', '也可以長按圖片儲存', '也可以长按图片保存'],
  wide:   ['가로', 'Wide', '横長', '橫式', '横版'],
  tall:   ['세로', 'Tall', '縦長', '直式', '竖版'],
  shape:  ['이미지 모양', 'Image shape', '画像の形', '圖片形狀', '图片形状'],
  nmap:   ['다음 지도', 'Next map', '次の地図', '下一張地圖', '下一张地图'],
  watch:  ['이어서 보기', 'Watch this map', '続けて見る', '繼續觀看', '继续观看'],
  other:  ['다른 지도', 'More maps', 'ほかの地図', '其他地圖', '其他地图'],
  scenes: ['{s}장면', '{s} scenes', '{s}場面', '{s}個場景', '{s}个场景'],
  seen:   ['지도 {t}편 중 {n}편을 끝까지 봤습니다', '{n} of {t} maps finished', '地図{t}本中{n}本を最後まで見ました', '{t}張地圖中已看完{n}張', '{t}张地图中已看完{n}张'],
  again:  ['다시 풀기', 'Try again', 'もう一度解く', '再答一次', '再答一次'],
  close:  ['닫기', 'Close', '閉じる', '關閉', '关闭'],
  alt:    ['점수 이미지: {m}, {c}', 'Score image: {m}, {c}', 'スコア画像: {m}、{c}', '成績圖片：{m}，{c}', '成绩图片：{m}，{c}']
};
var SANS = {
  'ko': "Pretendard,'Apple SD Gothic Neo','Noto Sans KR','Noto Sans CJK KR','Malgun Gothic',sans-serif",
  'en': "Pretendard,-apple-system,'Segoe UI',Roboto,'Noto Sans',sans-serif",
  'ja': "'Hiragino Sans','Yu Gothic','Noto Sans JP','Noto Sans CJK JP',Meiryo,sans-serif",
  'zh-TW': "'PingFang TC','Microsoft JhengHei','Noto Sans TC','Noto Sans CJK TC',sans-serif",
  'zh-CN': "'PingFang SC','Microsoft YaHei','Noto Sans SC','Noto Sans CJK SC',sans-serif"
};
var DISP = {
  'ko': "Hahmlet,'Nanum Myeongjo','Noto Serif KR','Noto Serif CJK KR',serif",
  'en': "Hahmlet,Georgia,'Times New Roman',serif",
  'ja': "'Hiragino Mincho ProN','Yu Mincho','Noto Serif JP','Noto Serif CJK JP',serif",
  'zh-TW': "'Songti TC','Noto Serif TC','Noto Serif CJK TC',PMingLiU,serif",
  'zh-CN': "'Songti SC','Noto Serif SC','Noto Serif CJK SC',SimSun,serif"
};

/* ───────── 공통 도구 ───────── */
function norm(l) {
  l = String(l || '').toLowerCase().replace('_', '-');
  if (/^zh/.test(l)) return /tw|hk|mo|hant/.test(l) ? 'zh-TW' : 'zh-CN';
  l = l.slice(0, 2); return LANGS.indexOf(l) >= 0 ? l : (l ? 'en' : 'ko');
}
function lang() { return S.lang || norm(root.getAttribute('lang')); }
function pick(a) { if (a == null) return ''; if (typeof a === 'string') return a; var v = a[LANGS.indexOf(lang())]; return v || a[1] || a[0] || ''; }
function t(k, o) { return pick(T[k]).replace(/\{(\w)\}/g, function (_, x) { return o && o[x] != null ? o[x] : ''; }); }
function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function btn(cls, txt, fn) { var b = el('button', cls, txt); b.type = 'button'; b.addEventListener('click', fn); return b; }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
function mapOf(slug) { for (var i = 0; i < DATA.maps.length; i++) if (DATA.maps[i].slug === slug) return DATA.maps[i]; return null; }
function load() { try { var v = JSON.parse(localStorage.getItem(STORE)); if (v && v.maps) return v; } catch (e) {} return { maps: {} }; }
function keep(slug, fn) { var v = load(); fn(v.maps[slug] = v.maps[slug] || { seen: 0, best: -1, plays: 0 }); try { localStorage.setItem(STORE, JSON.stringify(v)); } catch (e) {} }
function emit(type, more) {
  var o = { type: type, map: S.slug, lang: lang(), reason: S.reason }; for (var k in more || {}) o[k] = more[k];
  try { d.dispatchEvent(new CustomEvent('usanquiz', { detail: o })); } catch (e) {}
  if (Array.isArray(w.dataLayer)) w.dataLayer.push({ event: 'usanquiz_' + type, usanquiz: o });
}
function pageSlug() { var p = location.pathname.split('/').pop().replace(/\.html?$/, ''); try { p = decodeURIComponent(p); } catch (e) {} return OPT.map || p; }
function mapUrl(slug) { return new URL(slug + '.html', OPT.mapBase || location.href.split(/[?#]/)[0]).href; }
function thumbUrl(slug) { var m = mapOf(slug); if (m && m.thumb) return m.thumb; return (OPT.thumbs && OPT.thumbs !== '0') ? OPT.thumbs.replace('{slug}', slug) : new URL('assets/thumbs/' + slug + '.webp', OPT.mapBase || location.href.split(/[?#]/)[0]).href; }
/* 공유 주소는 언제나 공개 주소. 어느 버튼에서 왔는지 ref 로만 남긴다 */
function shareUrl(ch) {
  var q = '', p = w.USN_LINK && S.slug === pageSlug() ? w.USN_LINK.params() : {}; p.lang = lang();   /* 지금 보던 해 · 언어로 열린다 */
  ['year', 'scene', 'lang'].forEach(function (k) { if (p[k]) q += k + '=' + enc(p[k]) + '&'; });
  return (OPT.shareBase || 'https://usannote.com/') + S.slug + '.html?' + q + 'ref=quiz-' + ch;
}
/* 공유 버튼을 누른 순간을 알린다(실제로 공유를 마쳤을 때의 'share' 와 따로) */
function tap(ch, fn) { return function () { emit('share_tap', { channel: ch }); fn(); }; }

/* ───────── 상태 ───────── */
var S = { slug: '', lang: '', view: '', i: 0, set: [], hits: [], picked: -1, reason: '', shape: '', blob: null, imgUrl: '', job: 0 };
var host = null, sh = null, box = null, back = null, toastT = 0;

/* ───────── 화면 ───────── */
var CSS = [
':host{all:initial;position:fixed;inset:0;z-index:2147483000;--bg:#081226;--bg2:#0d1b36;--line:#24375c;--ink:#eef4fb;--mute:#a9b8d0;--gold:#f4c95d;--gold2:#ffe3a0;color-scheme:dark}',
'*,*::before,*::after{box-sizing:border-box}',
'.wrap{position:absolute;inset:0;container-type:size;container-name:wrap;display:flex;align-items:center;justify-content:center;background:rgba(3,8,18,.78);font-family:var(--sans);color:var(--ink);font-size:16px;line-height:1.55;-webkit-text-size-adjust:100%;opacity:0;transition:opacity .28s ease}',
'.wrap.on{opacity:1}',
/* 아이폰 가로 전체화면은 페이지가 화면을 CSS 로 돌린다. 같은 방향으로 함께 돌린다 */
':host(.land) .wrap{inset:auto;left:0;top:0;width:var(--ux-vh,100dvh);height:var(--ux-vw,100dvw);transform-origin:0 0;transform:translateX(var(--ux-vw,100dvw)) rotate(90deg)}',
':host(.land.ccw) .wrap{transform:translateY(var(--ux-vh,100dvh)) rotate(-90deg)}',
'.box{position:relative;width:min(640px,calc(100% - 32px));max-height:calc(100% - 32px);display:flex;flex-direction:column;background:linear-gradient(180deg,var(--bg2),var(--bg) 46%);border:1px solid var(--line);border-top:2px solid var(--gold);border-radius:14px;box-shadow:0 30px 80px rgba(0,0,0,.55);overflow:hidden;outline:none;transform:translateY(14px);transition:transform .32s cubic-bezier(.2,.8,.2,1)}',
'.on .box{transform:none}',
'.box.res{width:min(960px,calc(100% - 32px))}',
'.top{display:flex;align-items:center;gap:14px;padding:16px 16px 0 24px}',
'.ttl{flex:1;min-width:0}',
'.ttl p{margin:0;font-size:13.5px;color:var(--mute)}',
'.ttl h2{margin:0;font-family:var(--disp);font-weight:700;font-size:20px;line-height:1.35;color:var(--ink);text-wrap:balance}',
'button,a{font:inherit;color:inherit;-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
'button{cursor:pointer}',
':is(button,a):focus-visible{outline:2px solid var(--gold2);outline-offset:2px}',
'.x{flex:none;width:44px;height:44px;display:grid;place-items:center;background:none;border:0;border-radius:10px;color:var(--mute)}',
'@media (hover:hover){.x:hover{color:var(--ink);background:rgba(255,255,255,.06)}}',
'.x svg{width:18px;height:18px}',
'.body{padding:10px 24px 24px;overflow:auto;overscroll-behavior:contain;min-height:0;scrollbar-width:thin;scrollbar-color:var(--line) transparent}',
/* 항로: 문제 하나가 기항지 하나 */
'.route{display:block;width:100%;height:46px;margin:2px 0 6px}',
'.route text{font:700 12px var(--sans);fill:var(--mute)}',
'.route .now{fill:var(--gold2)}',
'.ask{margin:0 0 16px;font-family:var(--disp);font-weight:700;font-size:22px;line-height:1.45;text-wrap:pretty;word-break:keep-all;overflow-wrap:anywhere}',
':host(:lang(ja)) .ask,:host(:lang(zh)) .ask{word-break:normal}',
'.opts{display:grid;gap:10px}',
'.opt{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:52px;padding:10px 16px;text-align:left;background:rgba(255,255,255,.035);border:1px solid var(--line);border-radius:10px;font-size:17px;font-weight:600;line-height:1.35;transition:background .15s,border-color .15s}',
'@media (hover:hover){.opt:hover:not(:disabled){border-color:var(--gold);background:rgba(244,201,93,.08)}}',
'.opt:disabled{cursor:default;color:var(--ink)}',
'.opt em{flex:none;font-style:normal;font-size:13px;font-weight:700}',
'.opt.ok{background:var(--gold);border-color:var(--gold);color:#0a1426}',
'.opt.no{border:1px dashed var(--mute);background:none}',
'.opt.no em{color:var(--mute)}',
'.opt.dim{opacity:.55}',
'.why{margin:16px 0 0;padding:0 0 0 14px;border-left:2px solid var(--gold)}',
'.why b{display:block;font-size:16px;color:var(--gold2)}',
'.why p{margin:4px 0 0;font-size:15.5px;color:#d5dfee;text-wrap:pretty}',
'.go{display:flex;justify-content:flex-end;margin-top:18px}',
'.pri{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 22px;background:var(--gold);color:#0a1426;border:0;border-radius:10px;font-size:16px;font-weight:700;text-decoration:none;text-align:center}',
'@media (hover:hover){.pri:hover{background:var(--gold2)}}',
/* 결과 */
'.cols{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);gap:28px;align-items:start}',
'.shot{position:relative;background:#050c1a;border:1px solid var(--line);border-radius:10px;overflow:hidden;aspect-ratio:1200/630}',
'.shot.tall{aspect-ratio:auto;height:400px}',
'.shot img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:contain;-webkit-touch-callout:default}',
'.bar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:14px 0 10px}',
'.h{margin:0;font-size:15px;font-weight:700;color:var(--ink)}',
'.seg{display:inline-flex;border:1px solid var(--line);border-radius:9px;overflow:hidden}',
'.seg button{min-height:40px;padding:4px 14px;background:none;border:0;font-size:14px;color:var(--mute)}',
'.seg button[aria-pressed=true]{background:rgba(244,201,93,.16);color:var(--gold2);font-weight:700}',
'.acts{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}',
'.act{grid-column:span 2;min-height:46px;padding:6px 8px;background:rgba(255,255,255,.035);border:1px solid var(--line);border-radius:10px;font-size:14.5px;font-weight:600;line-height:1.3}',
'.act.half{grid-column:span 3}',
'.act.pri{grid-column:span 6;background:var(--gold);border-color:var(--gold);font-size:16px;font-weight:700}',
'@media (hover:hover){.act:not(.pri):hover{border-color:var(--gold);background:rgba(244,201,93,.08)}}',
'.hint{margin:8px 0 0;font-size:13px;color:var(--mute)}',
'.nx{display:block;margin-top:10px;text-decoration:none;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:rgba(255,255,255,.035)}',
'@media (hover:hover){.nx:hover{border-color:var(--gold)}}',
'.nx .pic{display:block;width:100%;height:168px;object-fit:cover;border-bottom:1px solid var(--line)}',
'.nx .in{display:block;padding:14px 16px 16px}',
'.nx b{display:block;font-family:var(--disp);font-size:20px;line-height:1.35}',
'.nx small{display:block;margin:4px 0 14px;font-size:14.5px;color:#d5dfee}',
'.nx .pri{width:100%}',
'.more{margin:16px 0 0;padding:0;list-style:none}',
'.more li{border-top:1px solid var(--line)}',
'.more a{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:46px;padding:8px 2px;text-decoration:none;font-size:15px;font-weight:600}',
'@media (hover:hover){.more a:hover{color:var(--gold2)}}',
'.more a span{flex:none;font-size:13.5px;font-weight:400;color:var(--mute)}',
'.foot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;font-size:13.5px;color:var(--mute)}',
'.txt{min-height:44px;padding:6px 0;background:none;border:0;color:var(--gold2);font-size:15px;font-weight:600;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}',
'.toast{position:absolute;left:50%;bottom:22px;transform:translate(-50%,8px);max-width:calc(100% - 32px);width:max-content;padding:11px 18px;background:var(--ink);color:#0a1426;border-radius:10px;font-size:14.5px;font-weight:600;line-height:1.4;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s}',
'.toast.on{opacity:1;transform:translate(-50%,0)}',
'@container wrap (max-width:719px){.cols{grid-template-columns:minmax(0,1fr);gap:22px}.nx .pic{height:132px}}',
/* 세로 휴대폰: 아래에서 올라오는 판 */
'@container wrap (max-width:559px){.box,.box.res{width:100%;max-height:calc(100% - 28px);border-radius:16px 16px 0 0;border-left:0;border-right:0;border-bottom:0;align-self:flex-end}.top{padding:14px 8px 0 20px}.body{padding:8px 20px calc(20px + env(safe-area-inset-bottom,0px))}.go .pri{width:100%}.shot.tall{height:360px}}',
/* 가로 휴대폰: 문제와 보기를 좌우로 */
'@container wrap (max-height:480px) and (min-width:560px){.box{width:min(860px,calc(100% - 24px));max-height:calc(100% - 16px)}.top{padding:6px 8px 0 20px}.ttl p{display:none}.ttl h2{font-size:17px}.body{padding:2px 20px 14px}.quiz{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);grid-template-areas:"l r" "f r";grid-template-rows:auto 1fr;column-gap:24px;align-items:start}.l{grid-area:l}.r{grid-area:r}.f{grid-area:f}.route{height:40px;margin:0 0 4px}.ask{font-size:19px;margin:0}.opts{gap:7px}.opt{min-height:44px;padding:7px 14px;font-size:16px}.why{margin-top:8px}.why p{font-size:14.5px;line-height:1.5}.go{margin-top:8px;justify-content:flex-start}.go .pri{min-height:44px}.shot.tall{height:300px}}',
'@container wrap (max-height:480px) and (min-width:560px){.box{width:min(620px,calc(100% - 24px));max-width:620px}.top{padding:4px 6px 0 16px}.ttl h2{font-size:15px}.body{padding:0 16px 12px}.quiz{display:block}.route{height:26px;margin:0 0 2px}.ask{font-size:16px;line-height:1.4;margin:0 0 8px}.opts{display:grid;grid-template-columns:1fr 1fr;gap:7px}.opt{min-height:44px;padding:6px 12px;font-size:14.5px;line-height:1.3}.why{margin-top:7px}.why p{font-size:13.5px;line-height:1.45}.go{margin-top:7px;justify-content:flex-end}}',
'@media (prefers-reduced-motion:reduce){.wrap,.box,.toast,.opt{transition:none}.box{transform:none}}'
].join('\n');

function icoX() { return '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'; }
/* 항로 그림. 채운 점 = 맞힌 문제, 빈 점 = 틀린 문제, 고리 = 지금 문제 */
function routeSvg() {
  var n = S.set.length, W = 560, x0 = 16, x1 = W - 16, y = 16, out = '', i;
  function X(k) { return n < 2 ? W / 2 : x0 + (x1 - x0) * k / (n - 1); }
  for (i = 0; i < n - 1; i++) {
    var a = X(i), b = X(i + 1), done = i < S.i;
    out += '<path d="M' + (a + 12) + ' ' + y + ' Q' + (a + b) / 2 + ' ' + (y - 14) + ' ' + (b - 12) + ' ' + y + '" fill="none" stroke="' + (done ? '#f4c95d' : '#3a5280') + '" stroke-width="1.6"' + (done ? '' : ' stroke-dasharray="3 6"') + '/>';
  }
  for (i = 0; i < n; i++) {
    var h = S.hits[i], now = i === S.i && h == null;
    out += '<circle cx="' + X(i) + '" cy="' + y + '" r="7" fill="' + (h === true ? '#f4c95d' : '#0d1b36') + '" stroke="' + (h != null || now ? '#f4c95d' : '#3a5280') + '" stroke-width="2"/>';
    if (h === false) out += '<path d="M' + (X(i) - 3.2) + ' ' + y + 'h6.4" stroke="#f4c95d" stroke-width="2"/>';
    if (now) out += '<circle cx="' + X(i) + '" cy="' + y + '" r="11" fill="none" stroke="#ffe3a0" stroke-opacity=".5" stroke-width="1.5"/>';
    out += '<text x="' + X(i) + '" y="42" text-anchor="' + (n > 1 && i === 0 ? 'start' : n > 1 && i === n - 1 ? 'end' : 'middle') + '"' + (i === S.i ? ' class="now"' : '') + ' dx="' + (n > 1 && i === 0 ? -5 : n > 1 && i === n - 1 ? 5 : 0) + '">' + (i + 1) + '</text>';
  }
  return '<svg class="route" viewBox="0 0 ' + W + ' 48" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + t('qn', { i: Math.min(S.i + 1, n), t: n }) + '">' + out + '</svg>';
}
function place() {
  if (!host) return;
  var f = d.fullscreenElement || d.webkitFullscreenElement, p = f && f !== root && f.tagName !== 'VIDEO' && f.tagName !== 'IFRAME' ? f : d.body;
  if (host.parentNode !== p) p.appendChild(host);
  var land = root.classList.contains('ux-fs') && root.classList.contains('ux-land');
  host.classList.toggle('land', land); host.classList.toggle('ccw', land && root.classList.contains('land-ccw'));
}
function toast(msg) {
  var x = sh && sh.querySelector('.toast'); if (!x) return;
  x.textContent = msg; x.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { x.classList.remove('on'); }, 3200);
}
function build() {
  host = d.createElement('usan-quiz'); sh = host.attachShadow({ mode: 'open' });
  var st = el('style'); st.textContent = CSS; sh.appendChild(st);
  var wr = el('div', 'wrap'); box = el('div', 'box'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'uqT'); box.tabIndex = -1;
  var to = el('div', 'toast'); to.setAttribute('role', 'status'); to.setAttribute('aria-live', 'polite');
  wr.appendChild(box); wr.appendChild(to); sh.appendChild(wr);
  /* 판 안의 터치가 아래 지도로 번지지 않게 한다 */
  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchmove', 'touchend', 'wheel'].forEach(function (n) { host.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
  place(); void wr.offsetWidth; requestAnimationFrame(function () { wr.classList.add('on'); }); setTimeout(function () { wr.classList.add('on'); }, 120);
}
function head(title, sub) {
  var h = el('div', 'top'), a = el('div', 'ttl'), h2 = el('h2', '', title); h2.id = 'uqT';
  if (sub) a.appendChild(el('p', '', sub)); a.appendChild(h2); h.appendChild(a);
  var x = btn('x', null, function () { close('button'); }); x.innerHTML = icoX(); x.setAttribute('aria-label', t('close')); h.appendChild(x); return h;
}
function draw(focus) {
  if (!host) return;
  host.setAttribute('lang', lang()); host.style.setProperty('--sans', SANS[lang()]); host.style.setProperty('--disp', DISP[lang()]);
  var keepY = box.querySelector('.body'); keepY = keepY && !focus ? keepY.scrollTop : 0;
  box.textContent = ''; box.classList.toggle('res', S.view === 'result');
  if (S.view === 'quiz') drawQuiz(); else drawResult();
  var b = box.querySelector('.body'); if (b) b.scrollTop = keepY;
  if (focus) box.focus({ preventScroll: true });
}
function drawQuiz() {
  var M = mapOf(S.slug), Q = S.set[S.i], n = S.set.length;
  box.appendChild(head(t('quiz', { m: pick(M.title) }), S.reason === 'manual' ? t('qn', { i: S.i + 1, t: n }) : t('end')));
  var body = el('div', 'body quiz'), L = el('div', 'l'), R = el('div', 'r'), F = el('div', 'f');
  L.innerHTML = routeSvg(); L.appendChild(el('p', 'ask', pick(Q.q.ask))); body.appendChild(L); body.appendChild(R);
  var g = el('div', 'opts'), done = S.picked >= 0;
  Q.order.forEach(function (o, k) {
    var b = btn('opt', null, function () { answer(k); }); b.appendChild(el('span', '', pick(Q.q.options[o])));
    if (done) {
      b.disabled = true;
      if (o === 0) { b.classList.add('ok'); b.appendChild(el('em', '', t('ans'))); }
      else if (k === S.picked) { b.classList.add('no'); b.appendChild(el('em', '', t('mine'))); }
      else b.classList.add('dim');
    }
    g.appendChild(b);
  });
  R.appendChild(g);
  if (done) {
    var y = el('div', 'why'); y.setAttribute('role', 'status');
    y.appendChild(el('b', '', S.hits[S.i] ? t('right') : t('wrong', { a: pick(Q.q.options[0]) }))); y.appendChild(el('p', '', pick(Q.q.why))); F.appendChild(y);
    var f = el('div', 'go'); f.appendChild(btn('pri', S.i + 1 < n ? t('next') : t('result'), advance)); F.appendChild(f); body.appendChild(F);
  }
  box.appendChild(body);
}
function answer(k) {
  if (S.view !== 'quiz' || S.picked >= 0) return;
  var ok = S.set[S.i].order[k] === 0; S.picked = k; S.hits[S.i] = ok; emit('answer', { no: S.i + 1, ok: ok });
  draw(); var go = box.querySelector('.go .pri'); if (go) { go.focus({ preventScroll: true }); go.scrollIntoView({ block: 'nearest' }); }
}
function advance() {
  if (S.picked < 0) return;
  if (S.i + 1 < S.set.length) { S.i++; S.picked = -1; draw(true); return; }
  S.view = 'result'; var n = hits(); keep(S.slug, function (m) { m.best = Math.max(m.best, n); m.plays++; m.seen = 1; m.at = Date.now(); });
  emit('finish', { score: n, total: S.set.length }); draw(true);
}
function hits() { return S.hits.filter(Boolean).length; }
/* 추천: 주제가 이어지는 순서대로, 아직 끝까지 보지 않은 지도를 먼저 */
function picks(slug) {
  var M = mapOf(slug), seen = load().maps, a = M.next.slice();
  DATA.maps.forEach(function (m) { if (m.slug !== slug && a.indexOf(m.slug) < 0) a.push(m.slug); });
  a = a.filter(function (s) { return s !== slug && mapOf(s) && mapOf(s).live !== false; });
  return a.filter(function (s) { return !(seen[s] && seen[s].seen); }).concat(a.filter(function (s) { return seen[s] && seen[s].seen; }));
}
function drawResult() {
  var M = mapOf(S.slug), n = hits(), tot = S.set.length, body = el('div', 'body'), c = el('div', 'cols'), A = el('section'), B = el('section');
  box.appendChild(head(t('score', { t: tot, n: n }), pick(M.title)));
  /* 왼쪽: 공유 */
  var tall = S.shape === 'tall', shot = el('div', 'shot' + (tall ? ' tall' : '')), img = el('img'); img.alt = t('alt', { m: pick(M.title), c: t('card', { t: tot, n: n }) }); shot.appendChild(img); A.appendChild(shot);
  var bar = el('div', 'bar'); bar.appendChild(el('h3', 'h', t('share'))); var seg = el('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', t('shape'));
  ['wide', 'tall'].forEach(function (k) { var b = btn('', t(k), function () { if (S.shape !== k) { S.shape = k; draw(); } }); b.setAttribute('aria-pressed', S.shape === k ? 'true' : 'false'); seg.appendChild(b); });
  bar.appendChild(seg); A.appendChild(bar);
  var g = el('div', 'acts'), files = canFiles();
  if (files) g.appendChild(btn('act pri', t('send'), tap('sheet', function () { shareSheet('sheet'); })));
  g.appendChild(btn('act', t('kakao'), tap('kakao', kakao)));
  g.appendChild(btn('act', 'Threads', tap('threads', function () { popup('threads', 'https://www.threads.com/intent/post?text=' + enc(shareText()) + '&url=' + enc(shareUrl('threads'))); })));
  g.appendChild(btn('act', 'X', tap('x', function () { popup('x', 'https://x.com/intent/tweet?text=' + enc(shareText()) + '&url=' + enc(shareUrl('x'))); })));
  g.appendChild(btn('act half', t('save'), tap('save', save)));
  g.appendChild(btn('act half', t('copy'), tap('link', function () { copy(shareUrl('link'), t('copied'), 'link'); })));
  A.appendChild(g);
  if (touch()) A.appendChild(el('p', 'hint', t('hold')));
  /* 오른쪽: 다음 지도 */
  var ps = picks(S.slug), seen = load().maps, live = DATA.maps.filter(function (m) { return m.live !== false; }), cnt = live.filter(function (m) { return seen[m.slug] && seen[m.slug].seen; }).length;
  if (ps.length) {
    var N = mapOf(ps[0]); B.appendChild(el('h3', 'h', t('nmap')));
    var a = link('nx', N.slug); if (OPT.thumbs !== '0') { var pic = el('img', 'pic'); pic.alt = ''; pic.decoding = 'async'; pic.onerror = function () { pic.remove(); }; pic.src = thumbUrl(N.slug); a.appendChild(pic); }
    var inn = el('span', 'in'); inn.appendChild(el('b', '', pick(N.title))); inn.appendChild(el('small', '', line2(N))); inn.appendChild(el('span', 'pri', t('watch'))); a.appendChild(inn); B.appendChild(a);
    if (ps.length > 1) { var ul = el('ul', 'more'); ul.setAttribute('aria-label', t('other')); ps.slice(1, 3).forEach(function (s) { var m = mapOf(s), li = el('li'), k = link('', s); k.appendChild(d.createTextNode(pick(m.title))); if (m.scenes) k.appendChild(el('span', '', t('scenes', { s: m.scenes }))); li.appendChild(k); ul.appendChild(li); }); B.appendChild(ul); }
  }
  var ft = el('div', 'foot'); ft.appendChild(el('span', '', t('seen', { t: live.length, n: cnt }))); ft.appendChild(btn('txt', t('again'), function () { start(S.reason); emit('retry'); draw(true); })); B.appendChild(ft);
  c.appendChild(A); c.appendChild(B); body.appendChild(c); box.appendChild(body);
  makeImage(img);
}
function line2(m) { return [pick(m.tease), m.scenes ? t('scenes', { s: m.scenes }) : ''].filter(Boolean).join(' · '); }
function link(cls, slug) { var a = el('a', cls); a.href = mapUrl(slug); if (OPT.mapTarget) { a.target = OPT.mapTarget; a.rel = 'noopener'; } a.addEventListener('click', function () { emit('next', { to: slug }); }); return a; }

/* ───────── 공유 이미지 ───────── */
var DOTS = null;
function dots() {
  if (DOTS) return DOTS; DOTS = []; var s = atob(MASK), k = 0;
  for (var la = -58; la <= 82; la += 2) { var n = Math.round(180 * Math.cos(la * Math.PI / 180)); for (var i = 0; i < n; i++, k++) if (s.charCodeAt(k >> 3) >> (k & 7) & 1) DOTS.push([-180 + 360 * i / n, la]); }
  return DOTS;
}
function globe(c, cx, cy, R, v) {
  var r = Math.PI / 180, l0 = v[0] * r, p0 = v[1] * r, sp = Math.sin(p0), cp = Math.cos(p0);
  function P(lo, la) { var l = lo * r - l0, p = la * r, z = sp * Math.sin(p) + cp * Math.cos(p) * Math.cos(l); return [cx + R * Math.cos(p) * Math.sin(l), cy - R * (cp * Math.sin(p) - sp * Math.cos(p) * Math.cos(l)), z]; }
  var g = c.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R); g.addColorStop(0, '#16305c'); g.addColorStop(.7, '#0c1d3d'); g.addColorStop(1, '#081329');
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
  c.lineWidth = 1; c.strokeStyle = 'rgba(150,180,225,.13)'; var a, b, q, on;
  for (a = -180; a < 180; a += 20) { c.beginPath(); on = false; for (b = -80; b <= 80; b += 4) { q = P(a, b); if (q[2] > 0) { on ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); on = true; } else on = false; } c.stroke(); }
  for (b = -60; b <= 80; b += 20) { c.beginPath(); on = false; for (a = -180; a <= 180; a += 4) { q = P(a, b); if (q[2] > 0) { on ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); on = true; } else on = false; } c.stroke(); }
  dots().forEach(function (o) { q = P(o[0], o[1]); if (q[2] < .04) return; c.fillStyle = 'rgba(244,201,93,' + (.16 + .5 * q[2]).toFixed(2) + ')'; c.beginPath(); c.arc(q[0], q[1], R * .0072 * (.55 + .45 * q[2]), 0, 7); c.fill(); });
  c.strokeStyle = 'rgba(244,201,93,.55)'; c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
  q = P(v[2], v[3]); g = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], R * .2); g.addColorStop(0, 'rgba(255,227,160,.75)'); g.addColorStop(1, 'rgba(255,227,160,0)');
  c.fillStyle = g; c.beginPath(); c.arc(q[0], q[1], R * .2, 0, 7); c.fill(); c.fillStyle = '#fff6dc'; c.beginPath(); c.arc(q[0], q[1], R * .021, 0, 7); c.fill();
}
/* 글이 칸을 넘지 않게 줄바꿈하고, 줄 수가 넘으면 글자를 줄인다 */
function fit(c, txt, font, size, min, W, max) {
  var cjk = /^(ja|zh)/.test(lang());
  for (; ; size -= 2) {
    c.font = font.replace('$', size); var out = [], cur = '';
    (cjk ? Array.from(txt) : txt.split(' ')).forEach(function (u) { var n = cur ? cur + (cjk ? '' : ' ') + u : u; if (cur && c.measureText(n).width > W) { out.push(cur); cur = u; } else cur = n; }); out.push(cur);
    if (size <= min || out.length <= max && out.every(function (s) { return c.measureText(s).width <= W; })) return { size: size, lines: out };
  }
}
function render(o) {
  var tall = o.shape === 'tall', W = tall ? 1080 : 1200, H = tall ? 1350 : 630, cv = d.createElement('canvas'); cv.width = W; cv.height = H; cv.lang = lang();
  var c = cv.getContext('2d'), M = mapOf(o.slug), X = tall ? 84 : 72, TW = tall ? W - X * 2 : 600, disp = "700 $px " + DISP[lang()], sans = SANS[lang()], y, f;
  var bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0d1b36'); bg.addColorStop(1, '#060d1c'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
  if (tall) globe(c, W / 2 + 40, 330, 400, GLOBE[o.slug] || [60, 25, 60, 25]); else globe(c, 988, 322, 330, GLOBE[o.slug] || [60, 25, 60, 25]);
  if (tall) { bg = c.createLinearGradient(0, 380, 0, 800); bg.addColorStop(0, 'rgba(7,15,32,0)'); bg.addColorStop(1, '#070f20'); c.fillStyle = bg; c.fillRect(0, 380, W, H - 380); }
  c.fillStyle = '#f4c95d'; c.fillRect(0, 0, W, 8); c.textBaseline = 'alphabetic';
  y = tall ? 700 : 96; c.font = '600 ' + (tall ? 36 : 28) + 'px ' + sans; c.fillStyle = '#ffe3a0'; c.fillText(t('kick'), X, y);
  f = fit(c, pick(M.title), disp, tall ? 88 : 66, 40, TW, 2); c.fillStyle = '#eef4fb'; y += tall ? 22 : 14; f.lines.forEach(function (s) { y += f.size * 1.2; c.fillText(s, X, y); });
  /* 점수 */
  var big = tall ? 190 : 150, base = tall ? 1100 : 418; if (f.lines.length > 1) { big = tall ? 170 : 124; base = tall ? 1118 : 424; }
  c.font = '700 ' + big + 'px ' + DISP.en; c.fillStyle = '#f4c95d'; c.fillText(String(o.score), X - 4, base); var x = X + c.measureText(String(o.score)).width + big * .14;
  c.font = '700 ' + Math.round(big * .5) + 'px ' + DISP.en; c.fillStyle = '#a9b8d0'; c.fillText('/ ' + o.total, x, base); x += c.measureText('/ ' + o.total).width + big * .36;
  /* 항로 */
  var ex = tall ? W - X : 620, ry = base - big * .3, n = o.total, st = n > 1 ? (ex - 16 - x) / (n - 1) : 0, i;
  for (i = 0; i < n - 1; i++) { c.beginPath(); c.moveTo(x + 16 + st * i + 24, ry); c.quadraticCurveTo(x + 16 + st * (i + .5), ry - st * .3, x + 16 + st * (i + 1) - 24, ry); c.strokeStyle = 'rgba(244,201,93,.7)'; c.lineWidth = 3; c.stroke(); }
  for (i = 0; i < n; i++) { var px = x + 16 + st * i; c.beginPath(); c.arc(px, ry, 15, 0, 7); c.fillStyle = o.hits[i] ? '#f4c95d' : '#0a1529'; c.fill(); c.strokeStyle = '#f4c95d'; c.lineWidth = 4; c.stroke(); if (!o.hits[i]) { c.beginPath(); c.moveTo(px - 6, ry); c.lineTo(px + 6, ry); c.stroke(); } }
  /* 아래 문구 */
  f = fit(c, t('card', { t: o.total, n: o.score }), '700 $px ' + sans, tall ? 44 : 34, 22, TW, 1); c.fillStyle = '#eef4fb'; y = tall ? 1194 : 486; c.fillText(f.lines[0], X, y);
  f = fit(c, t('invite'), '400 $px ' + sans, tall ? 36 : 27, 20, TW, 1); c.fillStyle = '#c3cfe2'; c.fillText(f.lines[0], X, y + (tall ? 54 : 42));
  /* 서명은 늘 오른쪽 아래의 공식 우산 하나(assets/usannote-watermark.js, 규격 S28) */
  var U = window.UsanWatermark; if (U && U.stamp && window.UsanLogoLive) U.stamp(c, U.color(), W - (tall ? X : 48), tall ? 1306 : H - 22, tall ? 36 : 28, SANS.en);
  return cv;
}
function signReady() {   /* 서명 코드는 그림을 만들 때 처음 한 번만 받는다. 못 받으면 서명 없이 만든다 */
  return new Promise(function (ok) {
    function go() { window.UsanWatermark ? UsanWatermark.ready().then(ok, ok) : ok(); } if (window.UsanWatermark) return go();
    var s = d.createElement('script'); s.src = '/assets/usannote-watermark.js?v=1.2'; s.onload = go; s.onerror = ok; d.head.appendChild(s); setTimeout(ok, 4000);
  });
}
function fontsReady() {
  var a = [], s = pick(mapOf(S.slug).title) + t('card', { t: 3, n: 3 }) + t('invite') + '0123/';
  try { a = [d.fonts.load('700 60px Hahmlet', s), d.fonts.load('700 30px Pretendard', s), d.fonts.load('400 30px Pretendard', s)]; } catch (e) {}
  return Promise.race([Promise.all(a).catch(function () {}), new Promise(function (r) { setTimeout(r, 1500); })]);
}
function makeImage(img) {
  var job = ++S.job; S.blob = null;
  Promise.all([fontsReady(), signReady()]).then(function () {
    if (job !== S.job) return;
    var cv = render({ slug: S.slug, score: hits(), total: S.set.length, hits: S.hits.slice(), shape: S.shape });
    cv.toBlob(function (b) {
      if (job !== S.job) return; if (!b) return toast(t('noimg'));
      S.blob = b; if (S.imgUrl) URL.revokeObjectURL(S.imgUrl); S.imgUrl = URL.createObjectURL(b); img.src = S.imgUrl; emit('image', { shape: S.shape, bytes: b.size });
    }, 'image/png');
  }).catch(function () { if (job === S.job) toast(t('noimg')); });
}

/* ───────── 공유 ───────── */
function enc(s) { return encodeURIComponent(s); }
function touch() { try { return matchMedia('(pointer:coarse)').matches; } catch (e) { return false; } }
function shareText() { return t('text', { m: pick(mapOf(S.slug).title), t: S.set.length, n: hits() }); }
function file() { return S.blob ? new File([S.blob], 'usannote_' + S.slug + '_' + hits() + '-' + S.set.length + '.png', { type: 'image/png' }) : null; }
function canFiles() { try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [new File([new Uint8Array(1)], 'a.png', { type: 'image/png' })] })); } catch (e) { return false; } }
function shareSheet(ch) {
  var f = file(), o = { text: shareText() + ' ' + shareUrl(ch) }; if (f && canFiles()) o.files = [f];
  return navigator.share(o).then(function () { emit('share', { channel: ch, image: !!o.files }); }).catch(function (e) { if (!e || e.name !== 'AbortError') copy(shareUrl(ch), t('copied'), ch); });
}
/* 카카오 SDK 가 이미 준비된 페이지면 카카오톡 공유 창, 휴대폰이면 공유 시트(카카오톡 선택), 둘 다 없으면 링크 복사 */
function kakao() {
  var K = w.Kakao; try { if (K && K.isInitialized && K.isInitialized() && K.Share) { K.Share.sendScrap({ requestUrl: shareUrl('kakao') }); emit('share', { channel: 'kakao', image: false }); return; } } catch (e) {}
  if (navigator.share && touch()) { shareSheet('kakao'); return; }
  copy(shareUrl('kakao'), t('kpaste'), 'kakao');
}
function popup(ch, url) { emit('share', { channel: ch, image: false }); w.open(url, '_blank', 'noopener,noreferrer'); }
function save() {
  var f = file(); if (!f) return toast(t('noimg'));
  var a = el('a'); a.href = S.imgUrl; a.download = f.name; sh.appendChild(a); a.click(); a.remove(); toast(t('saved')); emit('share', { channel: 'save', image: true });
}
function copy(s, msg, ch) {
  function ok() { toast(msg); emit('share', { channel: ch, image: false }); }
  function old() { var x = el('textarea'); x.value = s; x.style.cssText = 'position:fixed;left:0;top:0;opacity:0'; sh.appendChild(x); x.select(); var y = false; try { y = d.execCommand('copy'); } catch (e) {} x.remove(); y ? ok() : toast(t('nocopy')); }
  if (navigator.clipboard && w.isSecureContext) navigator.clipboard.writeText(s).then(ok, old); else old();
}

/* ───────── 열고 닫기 ───────── */
function start(reason) {
  var M = mapOf(S.slug); S.view = 'quiz'; S.i = 0; S.picked = -1; S.hits = []; S.reason = reason; S.blob = null; S.job++;
  S.set = M.questions.map(function (q) { return { q: q, order: shuffle(q.options.map(function (_, i) { return i; })) }; });
}
function open(o) {
  o = o || {}; var slug = o.map || S.slug || pageSlug(); if (!mapOf(slug) || host) return false;
  S.slug = slug; S.lang = o.lang ? norm(o.lang) : ''; S.shape = touch() && w.innerHeight > w.innerWidth ? 'tall' : 'wide'; back = d.activeElement;
  start(o.reason || 'manual'); build(); draw(true); keysOn(true); emit('open'); return true;
}
function close(how) {
  if (!host) return; emit('close', { how: how || 'api', view: S.view }); keysOn(false); S.job++; if (S.imgUrl) { URL.revokeObjectURL(S.imgUrl); S.imgUrl = ''; }
  host.remove(); host = sh = box = null; if (back && back.focus) try { back.focus({ preventScroll: true }); } catch (e) {} back = null;
}
/* 판이 열려 있는 동안 방향키·스페이스가 아래 지도를 움직이지 않게 한다 */
function keys(e) {
  e.stopImmediatePropagation();
  if (e.type !== 'keydown') return;
  if (e.key === 'Escape') { e.preventDefault(); close('escape'); return; }
  if (e.key === 'Tab') {
    var f = Array.prototype.filter.call(box.querySelectorAll('button,a[href]'), function (x) { return !x.disabled; }), a = sh.activeElement, i = f.indexOf(a); if (!f.length) return;
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i < 0 && a !== box || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
    return;
  }
  if (S.view === 'quiz' && S.picked < 0 && /^[1-9]$/.test(e.key) && +e.key <= S.set[S.i].order.length) { e.preventDefault(); answer(+e.key - 1); }
}
function keysOn(on) { ['keydown', 'keyup', 'keypress'].forEach(function (n) { w[on ? 'addEventListener' : 'removeEventListener'](n, keys, true); }); }

/* ───────── 지도 끝 알아내기 ─────────
   ended   마지막 장면이 스스로 끝까지 재생됨(끌거나 건너뛴 것은 제외)
   voice   마지막 장면의 음성 해설이 끝남
   visited 탐험 모드에서 모든 장면을 열어 본 뒤 마지막 장면에서 8초 동안 손을 대지 않음 */
var W = { prev: null, seen: {}, used: false, kept: false, wait: 0, down: false, idle: Date.now(), reason: '' };
function R() { return w.ROME && w.ROME.cur && w.ROME.seq ? w.ROME : null; }
function lastScene() { var s = R().seq(); return s[s.length - 1]; }
function gate() { try { var g = w.USAN_DGATE; return g && g.state ? g.state() : null; } catch (e) { return null; } }
/* 퀴즈는 ⚙ 설정의 '퀴즈 표시'를 켠 사람에게만 나온다. 처음 값은 꺼짐이고 모든 지도에 함께 적용된다. 값을 읽고 쓰는 곳은 여기 하나다 */
var ON = 'usannote_quiz_on_v1';
function on(v) { try { if (v === undefined) return localStorage.getItem(ON) === '1'; if (v) localStorage.setItem(ON, '1'); else localStorage.removeItem(ON); } catch (e) { return false; } return !!v; }
function hit(reason) { if (W.used || W.wait || host || W.kept && !on()) return; W.reason = reason; W.wait = Date.now() + (+OPT.delay || 1600); }
function tick() {
  var r = R(); if (!r || W.used) return;
  var cur = r.cur(), g = gate(), p = W.prev, now = Date.now(), voice = d.getElementById('docentAudio');
  W.seen[cur] = 1; W.prev = g ? { scene: g.scene, pct: g.pct, playing: g.playing } : null;
  if (g && p && cur === lastScene() && g.scene === cur && p.scene === cur && p.playing && p.pct >= 70 && g.pct >= 99.5 && !g.playing) hit('ended');
  if (!W.wait && cur === lastScene() && root.classList.contains('mv-explore') && !(g && g.playing) && now - W.idle > 8000 && r.seq().every(function (i) { return W.seen[i]; })) hit('visited');
  if (!W.wait) return;
  /* 기다리는 사이 다시 재생하거나 다른 장면으로 가면 띄우지 않는다 */
  if (g && g.playing || voice && !voice.paused && !voice.ended || cur !== lastScene()) { W.wait = 0; return; }
  if (now < W.wait || W.down || d.hidden) return;
  W.wait = 0; W.kept = true; keep(S.slug, function (m) { m.seen = 1; m.at = now; });   /* 본 지도 기록은 퀴즈를 꺼 두어도 남는다 */
  if (on()) { W.used = true; open({ reason: W.reason }); }
}
function watch() {
  setInterval(tick, 120);
  d.addEventListener('ended', function (e) { if (e.target && e.target.id === 'docentAudio' && R() && R().cur() === lastScene()) hit('voice'); }, true);
  w.addEventListener('pointerdown', function () { W.down = true; W.idle = Date.now(); }, true);
  ['pointerup', 'pointercancel', 'blur'].forEach(function (n) { w.addEventListener(n, function () { W.down = false; W.idle = Date.now(); }, true); });
  ['wheel', 'keydown', 'pointermove'].forEach(function (n) { w.addEventListener(n, function () { W.idle = Date.now(); }, { capture: true, passive: true }); });
}

/* ───────── 문제 추가 ───────── */
/* 같은 모양의 지도 묶음을 더한다. 같은 slug 는 새것으로 바꾼다 */
function register(maps) { (Array.isArray(maps) ? maps : [maps]).forEach(function (m) { if (!m || !m.slug || !m.questions || !m.questions.length) return; m.next = m.next || []; DATA.maps = DATA.maps.filter(function (x) { return x.slug !== m.slug; }).concat(m); }); return DATA.maps.length; }
/* quiz_bank_260.json 의 편 하나를 이 모듈 모양으로 바꾼다. 난이도마다 1문제씩 3문제. 은행에 없는 언어는 영어로 나온다 */
function fromBank(bank, slug, more) {
  var e = bank.episodes.filter(function (x) { return x.slug === slug; })[0]; if (!e) return null;
  function five(o) { return LANGS.map(function (l) { return o[l] || ''; }); }
  var qs = ['easy', 'medium', 'hard'].map(function (k) { return e.questions.filter(function (q) { return q.difficulty === k; })[0]; }).filter(Boolean).map(function (q) {
    var ids = [0, 1, 2, 3].filter(function (i) { return i !== q.answerIndex; }); ids.unshift(q.answerIndex);
    return { scene: q.sourceRef && q.sourceRef.scene, ask: five(q.question), why: five(q.explanation), options: ids.map(function (i) { return LANGS.map(function (l) { return q.options[l] ? q.options[l][i] : ''; }); }) };
  });
  var m = { slug: slug, title: five(e.title), tease: ['', '', '', '', ''], scenes: 0, next: [], live: false, questions: qs }; for (var k in more || {}) m[k] = more[k]; return m;
}

/* ───────── 시작 ───────── */
S.slug = pageSlug();
w.USANQuiz = { version: '1.1.0', on: on, open: open, close: function () { close('api'); }, isOpen: function () { return !!host; }, register: register, fromBank: fromBank, picks: picks, drawGlobe: globe, render: function (o) { S.lang = o.lang ? norm(o.lang) : S.lang; return render(o); }, data: function () { return DATA; }, reset: function () { try { localStorage.removeItem(STORE); } catch (e) {} },
  setMap: function (slug) { if (!mapOf(slug)) return false; S.slug = slug; W.used = W.kept = false; W.wait = 0; W.prev = null; W.seen = {}; return true; },
  state: function () { return { map: S.slug, view: host ? S.view : '', i: S.i, hits: S.hits.slice(), reason: S.reason, used: W.used, image: S.blob ? S.blob.size : 0 }; } };
new MutationObserver(function () { if (host) draw(); }).observe(root, { attributes: true, attributeFilter: ['lang'] });
new MutationObserver(place).observe(root, { attributes: true, attributeFilter: ['class'] });
['fullscreenchange', 'webkitfullscreenchange'].forEach(function (n) { d.addEventListener(n, place); });
var framed = false; try { framed = w.top !== w.self; } catch (e) { framed = true; }
if (OPT.auto !== '0' && !/[?&](preview=60|clean=1)(&|$)/.test(location.search) && !(framed && OPT.frame !== '1')) watch();
})(window, document);
