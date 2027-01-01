/* 우산노트 추천 영화 + 공식 예고편 팝업 v1.3 (2027-01-01) — 역사 지도 10편 · 역사 3D 9편 · 세계 12대 해전 · 적벽대전이 함께 쓴다

   규칙
   1. 영화 스틸컷·포스터·YouTube 썸네일을 쓰지 않는다. 카드에는 제목 · 개봉연도 · 감독 · 역사 연결 1줄 · 단추만 둔다
   2. yt 에는 배급사·제작사 공식 채널의 예고편 ID 만 적는다. ch 는 확인한 채널 이름, 확인한 날은 아래 CHECKED.
      확인법: https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=<ID>
        정상 = 공개 + 외부 재생 허용, author_name 이 공식 채널인지 본다. 401 = 외부 재생 막힘, 403 = 비공개, 404 = 없음
      공식 채널에 없는 영화만 예고편 전문 채널 Rotten Tomatoes Classic Trailers 의 ID 를 쓰고 by: 'rt' 를 적는다(2027-01-01 사람이 정함). 화면에는 '공식'을 붙이지 않고 채널 이름을 보여 준다
      거기에도 없으면 yt 를 비워 둔다. 그러면 단추가 'YouTube 에서 찾아보기'(검색 결과 링크)로 바뀐다. 개인이 올린 영상의 ID 는 넣지 않는다
   3. YouTube 에는 [공식 예고편 보기]를 눌렀을 때만 접속한다(privacy.html 의 영상 안내와 같다). 재생기 위에는 아무것도 겹치지 않는다
   4. 예고편을 열면 작품의 재생과 소리를 멈춘다. 닫아도 스스로 다시 재생하지 않는다
   5. 뒤로 가기는 assets/shell/usn-back.js 가 맡는다(규격 S23): 예고편 → 영화 목록 → 작품 차례로 하나씩 닫힌다. #usnFilms 의 hidden 과 data-film 으로 떠 있는지 알린다

   붙이는 법: </body> 앞(공용 셸·player.js 뒤)에  <script src="assets/films/usn-films.js?v=1.3.2" data-set="ww2" data-work="ww2-map" defer></script>
     data-set  = 아래 SETS 의 이름
     data-work = 색을 가져올 작품 이름(assets/theme-map.json 의 works)
   단추 자리: 공용 셸을 쓰는 편은 거리 칩 줄(.usn-chips) 맨 앞이라 서명·자막·지명이 알아서 비킨다.
              3D 영상 지도(#u3d-ui)는 넓은 화면에서 위쪽 막대, 좁은 화면에서 아래 막대 바로 위 왼쪽이다 */
(function (W, D) {
'use strict';
if (W.USN_FILMS) return;
var CHECKED = '2027-01-01';

var FILMS = {
  dunkirk: { y: 2017, yt: 'F-eMt3SrfFU', ch: 'Warner Bros.',
    t: { ko: '덩케르크', en: 'Dunkirk', ja: 'ダンケルク', 'zh-TW': '敦克爾克大行動', 'zh-CN': '敦刻尔克' },
    d: { ko: '크리스토퍼 놀런', en: 'Christopher Nolan', ja: 'クリストファー・ノーラン', 'zh-TW': '克里斯多福·諾蘭', 'zh-CN': '克里斯托弗·诺兰' },
    s: { ko: '1940년 프랑스 해안에 갇힌 연합군의 철수를 땅, 바다, 하늘에서 그립니다.', en: 'The 1940 evacuation of Allied troops trapped on the French coast, seen from land, sea and air.', ja: '1940年、フランスの海岸に追い詰められた連合軍の撤退を、陸・海・空から描きます。', 'zh-TW': '1940年，受困法國海岸的盟軍撤退，分別從陸、海、空三個視角呈現。', 'zh-CN': '1940年，被困法国海岸的盟军撤退，分别从陆、海、空三个视角呈现。' } },
  ryan: { y: 1998, yt: '9CiW_DgxCnQ', by: 'rt', ch: 'Rotten Tomatoes Classic Trailers',
    t: { ko: '라이언 일병 구하기', en: 'Saving Private Ryan', ja: 'プライベート・ライアン', 'zh-TW': '搶救雷恩大兵', 'zh-CN': '拯救大兵瑞恩' },
    d: { ko: '스티븐 스필버그', en: 'Steven Spielberg', ja: 'スティーヴン・スピルバーグ', 'zh-TW': '史蒂芬·史匹柏', 'zh-CN': '史蒂文·斯皮尔伯格' },
    s: { ko: '1944년 6월 노르망디 상륙작전의 오마하 해변과 그 직후의 프랑스가 무대입니다.', en: 'Set on Omaha Beach during the Normandy landings of June 1944 and in France just after.', ja: '1944年6月、ノルマンディー上陸作戦のオマハ・ビーチと、その直後のフランスが舞台です。', 'zh-TW': '故事發生在1944年6月諾曼第登陸的奧馬哈海灘，以及登陸後的法國。', 'zh-CN': '故事发生在1944年6月诺曼底登陆的奥马哈海滩，以及登陆后的法国。' } },
  midway: { y: 2019, yt: 'l9laReRAYFk', ch: 'Lionsgate Movies',
    t: { ko: '미드웨이', en: 'Midway', ja: 'ミッドウェイ', 'zh-TW': '決戰中途島', 'zh-CN': '决战中途岛' },
    d: { ko: '롤란트 에머리히', en: 'Roland Emmerich', ja: 'ローランド・エメリッヒ', 'zh-TW': '羅蘭·艾默瑞奇', 'zh-CN': '罗兰·艾默里奇' },
    s: { ko: '1941년 진주만 공습에서 1942년 6월 미드웨이 해전까지를 따라갑니다.', en: 'Follows the Pacific War from Pearl Harbor in 1941 to the Battle of Midway in June 1942.', ja: '1941年の真珠湾攻撃から1942年6月のミッドウェー海戦までを追います。', 'zh-TW': '從1941年珍珠港事件，一路拍到1942年6月的中途島海戰。', 'zh-CN': '从1941年珍珠港事件，一路拍到1942年6月的中途岛海战。' } },
  f1917: { y: 2019, yt: 'YqNYrYUiMfg', ch: 'Universal Pictures',
    t: { ko: '1917', en: '1917', ja: '1917 命をかけた伝令', 'zh-TW': '1917', 'zh-CN': '1917' },
    d: { ko: '샘 멘데스', en: 'Sam Mendes', ja: 'サム・メンデス', 'zh-TW': '山姆·曼德斯', 'zh-CN': '萨姆·门德斯' },
    s: { ko: '1917년 4월 서부전선, 공격 중지 명령을 전하러 가는 영국군 병사 두 명의 이야기입니다.', en: 'Western Front, April 1917: two British soldiers carry an order to call off an attack.', ja: '1917年4月の西部戦線。攻撃中止の命令を届けに向かう、二人のイギリス兵の物語です。', 'zh-TW': '1917年4月的西方戰線，兩名英軍士兵奉命送出停止進攻的命令。', 'zh-CN': '1917年4月的西线战场，两名英军士兵奉命送出停止进攻的命令。' } },
  quiet: { y: 2022, yt: 'hf8EYbVxtCY', ch: 'Netflix',
    t: { ko: '서부 전선 이상 없다', en: 'All Quiet on the Western Front', ja: '西部戦線異状なし', 'zh-TW': '西線無戰事', 'zh-CN': '西线无战事' },
    d: { ko: '에드바르트 베르거', en: 'Edward Berger', ja: 'エドワード・ベルガー', 'zh-TW': '愛德華·貝爾格', 'zh-CN': '爱德华·贝格尔' },
    s: { ko: '독일군 병사의 눈으로 본 참호전과 1918년 11월 휴전 직전의 전선입니다.', en: 'Trench warfare through a German soldier’s eyes, up to the armistice of November 1918.', ja: 'ドイツ兵の目から見た塹壕戦と、1918年11月の休戦直前の前線を描きます。', 'zh-TW': '透過德軍士兵的眼睛，看壕溝戰與1918年11月停戰前夕的前線。', 'zh-CN': '透过德军士兵的眼睛，看堑壕战与1918年11月停战前夕的前线。' } },
  grow: { y: 2018, yt: 'IrabKK9Bhds', ch: 'Warner Bros.',
    t: { ko: '데이 쉘 낫 그로우 올드', en: 'They Shall Not Grow Old', ja: '彼らは生きていた', 'zh-TW': '他們不再老去', 'zh-CN': '他们已不再变老' },
    d: { ko: '피터 잭슨', en: 'Peter Jackson', ja: 'ピーター・ジャクソン', 'zh-TW': '彼得·傑克森', 'zh-CN': '彼得·杰克逊' },
    s: { ko: '당시에 찍은 1차 대전 기록 영상을 복원해 색을 입힌 다큐멘터리입니다.', en: 'A documentary built from restored and colorized footage shot during the First World War.', ja: '第一次世界大戦中に撮影された記録映像を修復し、色を付けたドキュメンタリーです。', 'zh-TW': '將第一次世界大戰當時拍下的影像修復並上色的紀錄片。', 'zh-CN': '将第一次世界大战当时拍下的影像修复并上色的纪录片。' } },
  gladiator: { y: 2000, yt: 'P5ieIbInFpg', ch: 'Paramount Movies',
    t: { ko: '글래디에이터', en: 'Gladiator', ja: 'グラディエーター', 'zh-TW': '神鬼戰士', 'zh-CN': '角斗士' },
    d: { ko: '리들리 스콧', en: 'Ridley Scott', ja: 'リドリー・スコット', 'zh-TW': '雷利·史考特', 'zh-CN': '雷德利·斯科特' },
    s: { ko: '180년 마르쿠스 아우렐리우스가 숨진 뒤의 로마입니다. 주인공 막시무스는 가공인물입니다.', en: 'Rome after the death of Marcus Aurelius in AD 180. The hero, Maximus, is fictional.', ja: '180年、マルクス・アウレリウス帝の死後のローマ。主人公マキシマスは架空の人物です。', 'zh-TW': '180年馬可·奧理略去世後的羅馬。主角麥希穆斯是虛構人物。', 'zh-CN': '180年马可·奥勒留去世后的罗马。主角马克西姆斯是虚构人物。' } },
  benhur: { y: 1959, yt: 'f2y1gDeZ230', ch: 'Warner Bros. Entertainment',
    t: { ko: '벤허', en: 'Ben-Hur', ja: 'ベン・ハー', 'zh-TW': '賓漢', 'zh-CN': '宾虚' },
    d: { ko: '윌리엄 와일러', en: 'William Wyler', ja: 'ウィリアム・ワイラー', 'zh-TW': '威廉·惠勒', 'zh-CN': '威廉·惠勒' },
    s: { ko: '1세기 로마 지배 아래의 유대를 그린 소설이 원작이며, 전차 경주 장면으로 유명합니다.', en: 'From a novel set in first-century Judea under Roman rule, famous for its chariot race.', ja: '1世紀、ローマ支配下のユダヤを描いた小説が原作。戦車競走の場面で知られます。', 'zh-TW': '改編自小說，背景是1世紀羅馬統治下的猶太，以戰車競賽場面聞名。', 'zh-CN': '改编自小说，背景是1世纪罗马统治下的犹太，以战车竞赛场面闻名。' } },
  c1492: { y: 1992, yt: 'b061n9YMVRI', ch: 'Gaumont',
    t: { ko: '1492 콜럼버스', en: '1492: Conquest of Paradise', ja: '1492 コロンブス', 'zh-TW': '哥倫布傳', 'zh-CN': '1492：征服天堂' },
    d: { ko: '리들리 스콧', en: 'Ridley Scott', ja: 'リドリー・スコット', 'zh-TW': '雷利·史考特', 'zh-CN': '雷德利·斯科特' },
    s: { ko: '콜럼버스의 1492년 첫 항해와 그 뒤의 식민지 통치를 다룹니다.', en: 'Columbus’s first voyage of 1492 and the colonial rule that followed.', ja: 'コロンブスの1492年の最初の航海と、その後の植民地統治を描きます。', 'zh-TW': '講述哥倫布1492年的首次航行，以及之後的殖民統治。', 'zh-CN': '讲述哥伦布1492年的首次航行，以及之后的殖民统治。' } },
  master: { y: 2003, yt: 'tHTHCNYiiHk', by: 'rt', ch: 'Rotten Tomatoes Classic Trailers',
    t: { ko: '마스터 앤드 커맨더: 위대한 정복자', en: 'Master and Commander: The Far Side of the World', ja: 'マスター・アンド・コマンダー', 'zh-TW': '怒海爭鋒：極地征伐', 'zh-CN': '怒海争锋：极地远征' },
    d: { ko: '피터 위어', en: 'Peter Weir', ja: 'ピーター・ウィアー', 'zh-TW': '彼得·威爾', 'zh-CN': '彼得·威尔' },
    s: { ko: '대항해시대보다 늦은 1805년 나폴레옹 전쟁기가 배경이지만, 범선 생활과 해전을 가까이 볼 수 있습니다.', en: 'Set in 1805, well after the Age of Discovery, but a close look at life and battle under sail.', ja: '舞台は大航海時代より後の1805年、ナポレオン戦争期。帆船の暮らしと海戦を間近に見られます。', 'zh-TW': '背景是晚於大航海時代的1805年拿破崙戰爭，但能近距離看到帆船生活與海戰。', 'zh-CN': '背景是晚于大航海时代的1805年拿破仑战争，但能近距离看到帆船生活与海战。' } },
  silence: { y: 2016, yt: 'IqrgxZLd_gE', ch: 'Paramount Pictures',
    t: { ko: '사일런스', en: 'Silence', ja: '沈黙 -サイレンス-', 'zh-TW': '沉默', 'zh-CN': '沉默' },
    d: { ko: '마틴 스코세이지', en: 'Martin Scorsese', ja: 'マーティン・スコセッシ', 'zh-TW': '馬丁·史柯西斯', 'zh-CN': '马丁·斯科塞斯' },
    s: { ko: '동아시아 항로를 따라 17세기 금교령 아래의 일본에 들어간 포르투갈 선교사들의 이야기입니다.', en: 'Portuguese missionaries follow the sea routes to 17th-century Japan, where their faith is banned.', ja: '東アジア航路をたどり、17世紀の禁教下の日本に入ったポルトガル人宣教師の物語です。', 'zh-TW': '葡萄牙傳教士沿著東亞航線，進入17世紀禁教下的日本。', 'zh-CN': '葡萄牙传教士沿着东亚航线，进入17世纪禁教下的日本。' } },
  kingdom: { y: 2005, yt: 'KartNo8EDWY', by: 'rt', ch: 'Rotten Tomatoes Classic Trailers',
    t: { ko: '킹덤 오브 헤븐', en: 'Kingdom of Heaven', ja: 'キングダム・オブ・ヘブン', 'zh-TW': '王者天下', 'zh-CN': '天国王朝' },
    d: { ko: '리들리 스콧', en: 'Ridley Scott', ja: 'リドリー・スコット', 'zh-TW': '雷利·史考特', 'zh-CN': '雷德利·斯科特' },
    s: { ko: '1187년 하틴 전투와 살라딘의 예루살렘 공성전을 다룹니다. 감독판을 추천합니다.', en: 'The Battle of Hattin and Saladin’s siege of Jerusalem in 1187. The director’s cut is recommended.', ja: '1187年のハッティンの戦いとサラディンのエルサレム攻囲を描きます。ディレクターズ・カット版がおすすめです。', 'zh-TW': '描寫1187年的哈丁戰役與薩拉丁圍攻耶路撒冷。推薦觀看導演版。', 'zh-CN': '描写1187年的哈丁战役与萨拉丁围攻耶路撒冷。推荐观看导演剪辑版。' } },
  robin: { y: 2010, yt: 'fQ6zXDSgwIY', by: 'rt', ch: 'Rotten Tomatoes Classic Trailers',
    t: { ko: '로빈 후드', en: 'Robin Hood', ja: 'ロビン・フッド', 'zh-TW': '羅賓漢', 'zh-CN': '罗宾汉' },
    d: { ko: '리들리 스콧', en: 'Ridley Scott', ja: 'リドリー・スコット', 'zh-TW': '雷利·史考特', 'zh-CN': '雷德利·斯科特' },
    s: { ko: '제3차 십자군에 나섰던 리처드 1세가 1199년에 숨진 뒤의 잉글랜드입니다. 주인공은 전설 속 인물입니다.', en: 'England after Richard I, veteran of the Third Crusade, dies in 1199. The hero is legendary.', ja: '第3回十字軍に出たリチャード1世が1199年に没した後のイングランド。主人公は伝説の人物です。', 'zh-TW': '曾參加第三次十字軍的理查一世於1199年去世後的英格蘭。主角是傳說人物。', 'zh-CN': '曾参加第三次十字军的理查一世于1199年去世后的英格兰。主角是传说人物。' } },
  myeong: { y: 2014, yt: 'spQtwggaCy4', ch: 'CJ ENM Movie',
    t: { ko: '명량', en: 'The Admiral: Roaring Currents', ja: 'バトル・オーシャン 海上決戦', 'zh-TW': '鳴梁：怒海交鋒', 'zh-CN': '鸣梁海战' },
    d: { ko: '김한민', en: 'Kim Han-min', ja: 'キム・ハンミン', 'zh-TW': '金漢珉', 'zh-CN': '金韩民' },
    s: { ko: '1597년 정유재란 때 이순신의 조선 수군이 울돌목에서 싸운 명량 해전입니다.', en: 'The Battle of Myeongnyang in 1597, where Yi Sun-sin’s fleet fought in a narrow strait.', ja: '1597年、李舜臣の朝鮮水軍が狭い海峡で戦った鳴梁海戦を描きます。', 'zh-TW': '描寫1597年李舜臣率朝鮮水軍在狹窄海峽迎戰的鳴梁海戰。', 'zh-CN': '描写1597年李舜臣率朝鲜水军在狭窄海峡迎战的鸣梁海战。' } },
  ansi: { y: 2018, yt: '7qXD8jC2Cic', ch: 'It’sNEW (NEW)',
    t: { ko: '안시성', en: 'The Great Battle', ja: '安市城 グレート・バトル', 'zh-TW': '浴血圍城88天', 'zh-CN': '安市城' },
    d: { ko: '김광식', en: 'Kim Kwang-sik', ja: 'キム・グァンシク', 'zh-TW': '金光植', 'zh-CN': '金光植' },
    s: { ko: '645년 당 태종의 침공에 맞선 고구려 안시성의 방어전입니다.', en: 'Goguryeo’s defense of Ansi Fortress against Emperor Taizong of Tang in 645.', ja: '645年、唐の太宗の侵攻に立ち向かった高句麗・安市城の防衛戦です。', 'zh-TW': '描寫645年高句麗安市城抵禦唐太宗進攻的守城戰。', 'zh-CN': '描写645年高句丽安市城抵御唐太宗进攻的守城战。' } },
  namhan: { y: 2017, yt: 'DNplhSG1LoI', ch: 'CJ ENM Movie',
    t: { ko: '남한산성', en: 'The Fortress', ja: '天命の城', 'zh-TW': '南漢山城', 'zh-CN': '南汉山城' },
    d: { ko: '황동혁', en: 'Hwang Dong-hyuk', ja: 'ファン・ドンヒョク', 'zh-TW': '黃東赫', 'zh-CN': '黄东赫' },
    s: { ko: '1636년 병자호란, 청군에 포위된 남한산성 안에서 화친과 항전을 두고 다투는 조정입니다.', en: 'The Qing invasion of 1636: a besieged Joseon court argues over peace or resistance.', ja: '1636年の丙子胡乱。清軍に包囲された南漢山城で、和睦か抗戦かを争う朝廷を描きます。', 'zh-TW': '1636年丙子胡亂，被清軍圍困的南漢山城裡，朝廷為議和或抗戰而爭論。', 'zh-CN': '1636年丙子胡乱，被清军围困的南汉山城里，朝廷为议和或抗战而争论。' } },
  hansan: { y: 2022, yt: 'GduEtmvwcI0', ch: '롯데엔터테인먼트',
    t: { ko: '한산: 용의 출현', en: 'Hansan: Rising Dragon', ja: 'ハンサン ―龍の出現―', 'zh-TW': '韓山島海戰', 'zh-CN': '闲山岛海战' },
    d: { ko: '김한민', en: 'Kim Han-min', ja: 'キム・ハンミン', 'zh-TW': '金漢珉', 'zh-CN': '金韩民' },
    s: { ko: '1592년 이순신이 학익진으로 일본 수군을 꺾은 한산도 대첩입니다.', en: 'The Battle of Hansan Island in 1592, won by Yi Sun-sin with the crane-wing formation.', ja: '1592年、李舜臣が鶴翼の陣で日本水軍を破った閑山島海戦を描きます。', 'zh-TW': '描寫1592年李舜臣以鶴翼陣擊敗日本水軍的閑山島海戰。', 'zh-CN': '描写1592年李舜臣以鹤翼阵击败日本水军的闲山岛海战。' } },
  exodus: { y: 2014, yt: 't-8YsulfxVI', ch: '20th Century Studios',
    t: { ko: '엑소더스: 신들과 왕들', en: 'Exodus: Gods and Kings', ja: 'エクソダス：神と王', 'zh-TW': '出埃及記：天地王者', 'zh-CN': '法老与众神' },
    d: { ko: '리들리 스콧', en: 'Ridley Scott', ja: 'リドリー・スコット', 'zh-TW': '雷利·史考特', 'zh-CN': '雷德利·斯科特' },
    s: { ko: '람세스 2세 시대의 이집트를 무대로 성경의 출애굽 이야기를 옮겼습니다.', en: 'Retells the biblical Exodus in the Egypt of Ramesses II.', ja: 'ラムセス2世時代のエジプトを舞台に、聖書の出エジプトの物語を描きます。', 'zh-TW': '以拉美西斯二世時代的埃及為舞台，重述聖經的出埃及故事。', 'zh-CN': '以拉美西斯二世时代的埃及为舞台，重述圣经的出埃及故事。' } },
  mohenjo: { y: 2016, yt: 'UPZ5FKEB02I', ch: 'UTV Motion Pictures',
    t: { ko: '모헨조 다로', en: 'Mohenjo Daro', ja: 'モヘンジョ・ダロ', 'zh-TW': '摩亨佐達羅', 'zh-CN': '摩亨佐达罗' },
    d: { ko: '아슈토시 고와리케르', en: 'Ashutosh Gowariker', ja: 'アシュトーシュ・ゴーワリケール', 'zh-TW': '阿素托史·哥瓦力克', 'zh-CN': '阿素托史·哥瓦力克' },
    s: { ko: '인더스 문명의 도시 모헨조다로를 무대로 한 가상의 이야기입니다.', en: 'A fictional story set in Mohenjo-daro, a city of the Indus civilization.', ja: 'インダス文明の都市モヘンジョ・ダロを舞台にした架空の物語です。', 'zh-TW': '以印度河文明的城市摩亨佐達羅為舞台的虛構故事。', 'zh-CN': '以印度河文明的城市摩亨佐达罗为舞台的虚构故事。' } },
  ten: { y: 1956, yt: 'KBzbyIPWVT4', ch: 'Paramount Movies',
    t: { ko: '십계', en: 'The Ten Commandments', ja: '十戒', 'zh-TW': '十誡', 'zh-CN': '十诫' },
    d: { ko: '세실 B. 데밀', en: 'Cecil B. DeMille', ja: 'セシル・B・デミル', 'zh-TW': '西席·地密爾', 'zh-CN': '塞西尔·B·戴米尔' },
    s: { ko: '모세의 출애굽과 시나이산에서 십계명을 받는 이야기를 옮겼습니다.', en: 'Moses leads the Exodus and receives the Ten Commandments at Mount Sinai.', ja: 'モーセの出エジプトと、シナイ山で十戒を授かる物語を描きます。', 'zh-TW': '描寫摩西帶領出埃及，並在西奈山領受十誡。', 'zh-CN': '描写摩西带领出埃及，并在西奈山领受十诫。' } },
  paul: { y: 2018, yt: 'LyOqQZUDdO4', ch: 'AFFIRM Films',
    t: { ko: '바울', en: 'Paul, Apostle of Christ', ja: 'パウロ 愛と赦しの物語', 'zh-TW': '使徒保羅', 'zh-CN': '使徒保罗' },
    d: { ko: '앤드루 하이엇', en: 'Andrew Hyatt', ja: 'アンドリュー・ハイアット', 'zh-TW': '安德魯·海亞特', 'zh-CN': '安德鲁·海亚特' },
    s: { ko: '네로 황제 때 로마 감옥에 갇힌 바울과 그를 찾아온 누가의 이야기입니다.', en: 'Luke visits Paul, imprisoned in Rome under the emperor Nero.', ja: 'ネロ帝の時代、ローマの牢にいるパウロと、彼を訪ねるルカの物語です。', 'zh-TW': '尼祿皇帝時期，路加到羅馬監獄探望被囚的保羅。', 'zh-CN': '尼禄皇帝时期，路加到罗马监狱探望被囚的保罗。' } },
  default97: { y: 2018, yt: 'vk9NsxK-a6g', ch: 'CJ ENM Movie',
    t: { ko: '국가부도의 날', en: 'Default', ja: '国家が破産する日', 'zh-TW': '分秒幣爭', 'zh-CN': '国家破产之日' },
    d: { ko: '최국희', en: 'Choi Kook-hee', ja: 'チェ・グクヒ', 'zh-TW': '崔國熙', 'zh-CN': '崔国熙' },
    s: { ko: '1997년 외환위기, IMF에 구제금융을 요청하기 직전의 한국을 그린 극영화입니다.', en: 'A drama set in Korea in 1997, just before it asked the IMF for a bailout.', ja: '1997年の通貨危機、IMFに支援を求める直前の韓国を描いた劇映画です。', 'zh-TW': '以1997年外匯危機為背景，描寫韓國向IMF求援前夕的劇情片。', 'zh-CN': '以1997年外汇危机为背景，描写韩国向IMF求援前夕的剧情片。' } },
  bigshort: { y: 2015, yt: 'vgqG3ITMv1Q', ch: 'Paramount Pictures',
    t: { ko: '빅쇼트', en: 'The Big Short', ja: 'マネー・ショート 華麗なる大逆転', 'zh-TW': '大賣空', 'zh-CN': '大空头' },
    d: { ko: '애덤 매케이', en: 'Adam McKay', ja: 'アダム・マッケイ', 'zh-TW': '亞當·麥凱', 'zh-CN': '亚当·麦凯' },
    s: { ko: '2008년 금융위기에 앞서 미국 주택시장의 붕괴에 돈을 건 투자자들의 이야기입니다.', en: 'Investors who bet against the U.S. housing market before the financial crisis of 2008.', ja: '2008年の金融危機を前に、アメリカ住宅市場の崩壊に賭けた投資家たちの物語です。', 'zh-TW': '2008年金融危機前，一群投資人押注美國房市崩盤的故事。', 'zh-CN': '2008年金融危机前，一群投资人押注美国楼市崩盘的故事。' } },
  redcliff: { y: 2008, yt: 'pd0bqLQrtdE', ch: 'Magnolia Pictures & Magnet Releasing',
    t: { ko: '적벽대전', en: 'Red Cliff', ja: 'レッドクリフ', 'zh-TW': '赤壁', 'zh-CN': '赤壁' },
    d: { ko: '오우삼', en: 'John Woo', ja: 'ジョン・ウー', 'zh-TW': '吳宇森', 'zh-CN': '吴宇森' },
    s: { ko: '208년 조조의 대군에 손권과 유비가 함께 맞선 적벽대전입니다.', en: 'Sun Quan and Liu Bei join forces against Cao Cao at the Battle of Red Cliffs in 208.', ja: '208年、曹操の大軍に孫権と劉備が手を組んで挑んだ赤壁の戦いを描きます。', 'zh-TW': '描寫208年孫權與劉備聯手對抗曹操大軍的赤壁之戰。', 'zh-CN': '描写208年孙权与刘备联手对抗曹操大军的赤壁之战。' } },
  alexander: { y: 2004, yt: 'Bh6LKIdxqCU', by: 'rt', ch: 'Rotten Tomatoes Classic Trailers',
    t: { ko: '알렉산더', en: 'Alexander', ja: 'アレキサンダー', 'zh-TW': '亞歷山大大帝', 'zh-CN': '亚历山大大帝' },
    d: { ko: '올리버 스톤', en: 'Oliver Stone', ja: 'オリバー・ストーン', 'zh-TW': '奧利佛·史東', 'zh-CN': '奥利弗·斯通' },
    s: { ko: '마케도니아에서 페르시아와 인도까지 이어진 알렉산드로스의 원정과 생애입니다.', en: 'The life and campaigns of Alexander, from Macedon to Persia and India.', ja: 'マケドニアからペルシア、インドへ続いたアレクサンドロスの遠征と生涯を描きます。', 'zh-TW': '描寫亞歷山大從馬其頓遠征波斯與印度的一生。', 'zh-CN': '描写亚历山大从马其顿远征波斯与印度的一生。' } }
};

/* 작품 묶음 */
var SETS = {
  ww2: ['dunkirk', 'ryan', 'midway'], ww1: ['f1917', 'quiet', 'grow'], rome: ['gladiator', 'benhur'], discovery: ['c1492', 'master', 'silence'],
  crusades: ['kingdom', 'robin'], korea: ['myeong', 'ansi', 'namhan'], civ: ['exodus', 'mohenjo'], bible: ['ten', 'paul'], money: ['default97', 'bigshort'],
  naval: ['hansan', 'myeong', 'midway'], chibi: ['redcliff'], alexander: ['alexander']
};

var UI = {
  btn: { ko: '추천 영화', en: 'Films', ja: '関連映画', 'zh-TW': '推薦電影', 'zh-CN': '推荐电影' },
  head: { ko: '이 시대를 다룬 영화', en: 'Films set in this era', ja: 'この時代を描いた映画', 'zh-TW': '描寫這個時代的電影', 'zh-CN': '描写这个时代的电影' },
  sub: { ko: '극영화에는 사실과 다른 각색이 들어 있습니다.', en: 'Feature films take liberties with the facts.', ja: '劇映画には史実と異なる脚色が含まれます。', 'zh-TW': '劇情片含有與史實不同的改編。', 'zh-CN': '剧情片含有与史实不同的改编。' },
  dir: { ko: '감독', en: 'Dir.', ja: '監督', 'zh-TW': '導演', 'zh-CN': '导演' },
  play: { ko: '공식 예고편 보기', en: 'Watch official trailer', ja: '公式予告編を見る', 'zh-TW': '觀看官方預告片', 'zh-CN': '观看官方预告片' },
  play2: { ko: '예고편 보기', en: 'Watch trailer', ja: '予告編を見る', 'zh-TW': '觀看預告片', 'zh-CN': '观看预告片' },
  trailer2: { ko: '예고편', en: 'Trailer', ja: '予告編', 'zh-TW': '預告片', 'zh-CN': '预告片' },
  find: { ko: 'YouTube에서 찾아보기', en: 'Search on YouTube', ja: 'YouTubeで探す', 'zh-TW': '在 YouTube 搜尋', 'zh-CN': '在 YouTube 搜索' },
  none: { ko: '배급사 공식 채널에서 예고편을 찾지 못해 검색 결과로 연결합니다.', en: 'No trailer found on the distributor’s official channel, so this opens search results.', ja: '配給会社の公式チャンネルに予告編が見つからないため、検索結果を開きます。', 'zh-TW': '在發行商官方頻道找不到預告片，因此連到搜尋結果。', 'zh-CN': '在发行商官方频道找不到预告片，因此链接到搜索结果。' },
  open: { ko: 'YouTube에서 바로 보기', en: 'Watch on YouTube', ja: 'YouTubeで見る', 'zh-TW': '在 YouTube 觀看', 'zh-CN': '在 YouTube 观看' },
  help: { ko: '재생되지 않으면 YouTube에서 보세요.', en: 'If it does not play, watch it on YouTube.', ja: '再生できないときはYouTubeでご覧ください。', 'zh-TW': '若無法播放，請到 YouTube 觀看。', 'zh-CN': '若无法播放，请到 YouTube 观看。' },
  trailer: { ko: '공식 예고편', en: 'Official trailer', ja: '公式予告編', 'zh-TW': '官方預告片', 'zh-CN': '官方预告片' },
  close: { ko: '닫기', en: 'Close', ja: '閉じる', 'zh-TW': '關閉', 'zh-CN': '关闭' }
};

var me = D.currentScript || D.querySelector('script[src*="usn-films.js"]'), root = D.documentElement;
var set = SETS[me && me.getAttribute('data-set')], work = me && me.getAttribute('data-work') || '';
if (!set || /[?&](clean|shorts|still|notext)\b/.test(location.search)) return;   /* 촬영 화면에는 나오지 않는다 */

var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 10.2h16v8.300a1.500 1.500 0 0 1-1.500 1.500h-13a1.500 1.500 0 0 1-1.500-1.500z"/><path d="M4 10.200 3.300 7.100a1.300 1.300 0 0 1 1-1.560l13.300-2.800a1.300 1.300 0 0 1 1.540 1l.5 2.400z"/><path d="m8.200 4.900 2.300 3.800M13 3.900l2.300 3.800"/></svg>';
var X = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>';
var PLAY = '<svg class="f" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.200v13.600L19 12z"/></svg>';
var OUT = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14 5h5v5M19 5l-8 8M10 6H6.500A1.500 1.500 0 0 0 5 7.500v10A1.500 1.500 0 0 0 6.500 19h10a1.500 1.500 0 0 0 1.500-1.500V14"/></svg>';

function lang() { var l = (root.getAttribute('data-lang') || root.lang || 'ko').toLowerCase(); return /^zh/.test(l) ? (/tw|hk|hant/.test(l) ? 'zh-TW' : 'zh-CN') : UI.btn[l.slice(0, 2)] ? l.slice(0, 2) : 'en'; }
function T(o) { return o[lang()]; }
function el(t, c, h) { var e = D.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; }
function put(p, t, c, s) { var e = el(t, c); e.textContent = s; p.appendChild(e); return e; }

/* ── 색: 작품의 장르 색 60%. 값은 theme-map.json 에서만 온다 ── */
function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
function paint(cat, band) {
  var c = rgb(cat), b = rgb(band), m = c.map(function (x, i) { return Math.round(x * .6 + b[i] * .4); }), s = 'rgb(' + m.join(',') + ')';
  [btn, host].forEach(function (e) { e.style.setProperty('--fc', cat); e.style.setProperty('--f60', s); e.style.setProperty('--fb', band); });
}
var URL0 = me.src;
fetch(new URL('../theme-map.json?v=9', URL0).href).then(function (r) { return r.json(); }).then(function (j) {
  var k, c = null; for (k in j.categories) if (j.categories[k].works.indexOf(work) >= 0) c = j.categories[k];
  if (c) paint(c.color, c.band);
}).catch(function () {});

/* ── 단추 ── */
var css = el('style'); css.id = 'usn-films-css';
css.textContent = '.usn-films-b.usn-films-b{position:relative;box-sizing:border-box;flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;margin:0;border:1px solid var(--fc,rgba(220,232,248,.4));background:var(--f60,#24364C);color:#fff;font-weight:700;line-height:1;white-space:nowrap;cursor:pointer;pointer-events:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
  '.usn-films-b svg{flex:none;width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.700;stroke-linecap:round;stroke-linejoin:round}.usn-films-b:focus-visible{outline:2px solid #fff;outline-offset:2px}@media(hover:hover){.usn-films-b:hover{filter:brightness(1.14)}}' +
  '.usn-chips>.usn-films-b.usn-films-b{height:34px;padding:0 12px 0 10px;border-radius:17px;font-size:12.5px}.usn-chips>.usn-films-b::before{content:"";position:absolute;inset:-5px 0}.usn-chips>.usn-films-b.ic{width:34px;padding:0}.usn-films-b.ic span{display:none}' +
  '#u3d-ui .usn-films-b{min-height:44px;padding:0 14px 0 12px;border-radius:12px;font-family:inherit;font-size:13px}#u3d-ui .u3d-bottom>.usn-films-b{position:absolute;left:calc(10px + env(safe-area-inset-left,0px));bottom:calc(100% - 14px)}#u3d-ui.u3d-need-sound .u3d-bottom>.usn-films-b{bottom:calc(100% + 42px)}';
D.head.appendChild(css);
var btn = el('button', 'usn-films-b', ICON + '<span></span>'); btn.type = 'button'; btn.setAttribute('aria-haspopup', 'dialog');
btn.addEventListener('click', function (e) { e.stopPropagation(); openList(); });
function label() { var t = T(UI.btn), s = btn.lastChild; if (s.textContent !== t) { s.textContent = t; btn.title = t; btn.setAttribute('aria-label', t); } }
/* 글자까지 한 줄에 들어가지 않는 좁은 화면과, 가로로 누운 폰의 명작관·스페셜(지명이 칩 줄 가까이 온다)에서는 그림만 남긴다 */
function fit() { var p = btn.parentNode; if (!p || !p.classList.contains('usn-chips')) return; btn.classList.remove('ic'); var w = root.classList.contains('ux-land') ? innerHeight : innerWidth; btn.classList.toggle('ic', p.offsetWidth > w - 20 || (innerHeight <= 480 && !/-map(\.html)?$/.test(location.pathname))); }
var wide = W.matchMedia('(min-width:700px)'), tries = 0;
function seat() {
  var ui = D.getElementById('u3d-ui');
  if (ui) { var top = ui.querySelector('.u3d-top'), low = ui.querySelector('.u3d-bottom'), gap = top && top.querySelector('.u3d-gap'); if (!top || !low) return; if (wide.matches) top.insertBefore(btn, gap); else low.appendChild(btn); return; }
  var chips = D.querySelector('.usn-chips');
  if (chips) { chips.insertBefore(btn, chips.firstChild); fit(); return; }
  if (++tries < 120) setTimeout(seat, 250);   /* 공용 셸은 지도가 준비된 뒤에 칩을 만든다 */
}
if (wide.addEventListener) wide.addEventListener('change', seat);
W.addEventListener('resize', fit);

/* ── 창: 페이지마다 단추·글자 규칙이 강해 섀도 DOM 안에 그린다 ── */
var host = el('div'), sh = host.attachShadow({ mode: 'open' }), list = null, film = null, back = null;
host.id = 'usnFilms'; host.hidden = true;
sh.innerHTML = '<style>' +
  ':host{all:initial;position:fixed;inset:0;z-index:2147483000;display:block;color-scheme:dark;font-family:"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Hiragino Sans","Noto Sans JP","PingFang TC","PingFang SC","Microsoft YaHei",system-ui,sans-serif;color:#F4F1EA;-webkit-text-size-adjust:100%}:host([hidden]){display:none}' +
  ':host(.land){inset:0 auto auto 100vw;width:100vh;height:100vw;transform-origin:0 0;transform:rotate(90deg)}' +
  '*{box-sizing:border-box;margin:0}.veil{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:calc(12px + env(safe-area-inset-top,0px)) calc(12px + env(safe-area-inset-right,0px)) calc(12px + env(safe-area-inset-bottom,0px)) calc(12px + env(safe-area-inset-left,0px));background:rgba(4,8,16,.72);animation:in .18s ease}.veil.film{background:rgba(4,8,16,.88)}@keyframes in{from{opacity:0}}' +
  '.box{position:relative;display:flex;flex-direction:column;width:100%;max-width:520px;max-height:100%;overflow:hidden;border:1px solid var(--fc,#56779B);border-radius:16px;background:var(--fb,#132336);box-shadow:0 18px 50px rgba(0,4,14,.55)}' +
  '.top{flex:none;display:flex;align-items:center;gap:12px;padding:12px 8px 10px 18px}.top div{flex:1;min-width:0}h2{font-size:17px;font-weight:700;line-height:1.35}.top p{margin-top:2px;font-size:13px;line-height:1.45;color:#C6CAD2}' +
  'button,a{-webkit-tap-highlight-color:transparent;touch-action:manipulation;font:inherit;color:inherit;cursor:pointer}:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
  '.x{flex:none;display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:10px;background:none}svg{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.800;stroke-linecap:round;stroke-linejoin:round}svg.f{fill:currentColor;stroke:none}' +
  'ul{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;list-style:none;padding:0 18px 6px}li{padding:14px 0 16px;border-top:1px solid rgba(255,255,255,.14)}h3{font-size:17px;font-weight:700;line-height:1.35}.m{margin-top:3px;font-size:13.5px;line-height:1.45;color:#C6CAD2}.s{margin-top:7px;font-size:15px;line-height:1.55}.n{margin-top:8px;font-size:12.5px;line-height:1.5;color:#C6CAD2}' +
  '.b{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;margin-top:11px;padding:0 16px 0 13px;border:1px solid var(--fc,#56779B);border-radius:11px;background:var(--f60,#3C5671);font-size:14.5px;font-weight:700;line-height:1.2;text-decoration:none;color:#fff}.b.o{background:none;border-color:rgba(255,255,255,.36)}.b svg{width:18px;height:18px}@media(hover:hover){.b:hover,.x:hover{filter:brightness(1.16)}.x:hover{background:rgba(255,255,255,.1)}}' +
  ':host(:lang(ko)) *{word-break:keep-all}h2,h3,.s,.m,.n,.top p{overflow-wrap:break-word}' +
  '.film .box{max-width:min(960px,calc((100vh - 168px)*16/9))}:host(.land) .film .box{max-width:min(960px,calc((100vw - 168px)*16/9))}.v{flex:none;width:100%;aspect-ratio:16/9;background:#000}.v iframe{display:block;width:100%;height:100%;border:0}.foot{flex:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px;padding:11px 18px 13px}.foot p{font-size:13px;line-height:1.45;color:#C6CAD2}.foot .b{margin:0}' +
  '@media(max-height:480px){.film .top{padding:3px 4px 3px 14px}.film .top p{display:none}.film .foot{padding:7px 14px}.film .foot p{display:none}.film .foot .b{min-height:40px}.film .box{max-width:min(960px,calc((100vh - 134px)*16/9))}}' +
  '@media(prefers-reduced-motion:reduce){.veil{animation:none}}</style>';
['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchmove', 'touchend', 'wheel'].forEach(function (t) { host.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });

function veil(kind, title, note, close) {
  var v = el('div', 'veil ' + kind), b = el('div', 'box'), h = el('div', 'top'), d = el('div'), x = el('button', 'x', X);
  b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', title);
  put(d, 'h2', '', title); if (note) put(d, 'p', '', note);
  x.type = 'button'; x.title = T(UI.close); x.setAttribute('aria-label', T(UI.close)); x.addEventListener('click', close);
  h.appendChild(d); h.appendChild(x); b.appendChild(h); v.appendChild(b); v.addEventListener('click', function (e) { if (e.target === v) close(); });
  return v;
}
function link(c, href, icon, t) { var a = el('a', 'b' + c, icon + '<span></span>'); a.lastChild.textContent = t; a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; }
function drawList() {
  var v = veil('list', T(UI.head), T(UI.sub), closeAll), u = el('ul');
  set.forEach(function (k) {
    var f = FILMS[k], li = el('li'), b; put(li, 'h3', '', T(f.t)); put(li, 'p', 'm', f.y + ' · ' + T(UI.dir) + ' ' + T(f.d)); put(li, 'p', 's', T(f.s));
    if (f.yt) { b = el('button', 'b', PLAY + '<span></span>'); b.type = 'button'; b.lastChild.textContent = T(f.by ? UI.play2 : UI.play); b.setAttribute('data-film', k); b.setAttribute('aria-label', T(f.t) + ' · ' + T(f.by ? UI.play2 : UI.play)); b.addEventListener('click', function () { openFilm(k, b); }); li.appendChild(b); }
    else { b = link(' o', 'https://www.youtube.com/results?search_query=' + encodeURIComponent(f.t.en + ' ' + f.y + ' official trailer'), OUT, T(UI.find)); li.appendChild(b); put(li, 'p', 'n', T(UI.none)); }
    u.appendChild(li);
  });
  v.firstChild.appendChild(u); if (list) list.replaceWith(v); else sh.appendChild(v); list = v;
}
function rest() { /* 작품의 재생과 소리를 멈춘다 */
  try { var g = W.USAN_GUARD; if (g && g.hold) { g.hold(); g.show(); } } catch (e) {}
  var p = D.getElementById('u3dPlay'); if (p && p.getAttribute('data-playing') === '1') p.click();
}
function openList() {
  var fs = D.fullscreenElement || D.webkitFullscreenElement, at = fs && fs !== root ? fs : D.body; if (host.parentNode !== at) at.appendChild(host);
  host.lang = lang(); host.classList.toggle('land', root.classList.contains('ux-land')); host.hidden = false; drawList(); W.addEventListener('keydown', keys, true); list.querySelector('.x').focus({ preventScroll: true });
}
function openFilm(k, from) {
  rest(); back = from; var f = FILMS[k], t = T(f.t), v = veil('film', t, T(f.by ? UI.trailer2 : UI.trailer) + ' · ' + f.ch, closeFilm), b = v.firstChild, s = el('div', 'v'), i = el('iframe'), ft = el('div', 'foot'), l = lang();
  i.title = t + ' · ' + T(f.by ? UI.trailer2 : UI.trailer); i.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; i.allowFullscreen = true; i.referrerPolicy = 'strict-origin-when-cross-origin';
  i.src = 'https://www.youtube-nocookie.com/embed/' + f.yt + '?autoplay=1&rel=0&playsinline=1&hl=' + l;
  s.appendChild(i); b.appendChild(s); put(ft, 'p', '', T(UI.help)); ft.appendChild(link(' o', 'https://www.youtube.com/watch?v=' + f.yt, OUT, T(UI.open))); b.appendChild(ft);
  film = v; film._k = k; host.setAttribute('data-film', k); list.inert = true; sh.appendChild(v); v.querySelector('.x').focus({ preventScroll: true });
}
function closeFilm() { if (!film) return; film.remove(); film = null; host.removeAttribute('data-film'); if (list) list.inert = false; if (back && back.isConnected) back.focus({ preventScroll: true }); back = null; }
function closeAll() { closeFilm(); if (list) list.remove(); list = null; host.hidden = true; W.removeEventListener('keydown', keys, true); if (btn.isConnected) btn.focus({ preventScroll: true }); }
function keys(e) { /* 창이 떠 있는 동안 작품의 단축키(Space · 화살표 · C)는 쉬고, Tab 은 창 안에서만 돈다 */
  e.stopImmediatePropagation();
  if (e.key === 'Escape') { e.preventDefault(); if (film) closeFilm(); else closeAll(); return; }
  if (e.key !== 'Tab') return;
  var q = [].slice.call((film || list).querySelectorAll('button,a[href],iframe')), i = q.indexOf(sh.activeElement);
  if (e.shiftKey ? i <= 0 : i === q.length - 1) { e.preventDefault(); q[e.shiftKey ? q.length - 1 : 0].focus(); }
}

new MutationObserver(function () { label(); fit(); host.classList.toggle('land', root.classList.contains('ux-land')); if (list && host.lang !== lang()) { host.lang = lang(); if (!film) drawList(); } }).observe(root, { attributes: true, attributeFilter: ['lang', 'data-lang', 'class'] });
label(); seat();
W.USN_FILMS = { version: '1.3', checked: CHECKED, films: FILMS, sets: SETS, set: set, open: openList, close: closeAll, closeFilm: closeFilm };
})(window, document);
