#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""나만의 커스텀 연표에 쓰는 사건 목록 만들기

  python3 scripts/build_my_timeline.py           assets/my-timeline/events.json 과 text-<언어>.json 5개를 새로 쓴다
  python3 scripts/build_my_timeline.py --check   쓰지 않고, 저장된 파일이 지금 자료와 다르면 종료 코드 1

자료   : episodes/*/episode.json 의 핀(이름·연도·한 줄 설명, 5개국어)과 korea-3d-hub.html 의 시대별 사건. 글은 여기서 고치지 않는다
다시 돌릴 때: 위 두 곳의 사건 이름·연도·설명을 고치거나 지도를 새로 더했을 때. 새 지도는 EP 에 한 줄 더한다
여기서만 정하는 것: 장르(전쟁·경제·사회·과학·문화), 시대, 줄 세우는 값, 허브에만 있는 사건의 외국어 제목

사건 ID(편 글자 + 핀 번호, 허브는 k + 번호)는 공유 링크에 그대로 들어간다. 한 번 공개한 ID 는 바꾸거나 다른 사건에 다시 쓰지 않는다
"""
import json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = os.path.join(ROOT, 'assets', 'my-timeline')
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']

# 편: (폴더, ID 앞 글자, 기본 장르). 장르 w 전쟁 · e 경제 · s 사회(정치·외교·제도) · t 과학(기술·항해) · c 문화(종교·예술·기록)
EP = [('history', 'h', 'w'), ('world-civ', 'v', 'c'), ('alexander', 'a', 'w'), ('roman-empire', 'r', 's'), ('bible', 'b', 'c'),
      ('crusades', 'c', 'w'), ('exploration', 'x', 't'), ('money-power', 'm', 'e'), ('ww1', 'o', 'w'), ('ww2', 't', 'w')]
THEME = {'w': 'war', 'e': 'economy', 's': 'world_history', 't': 'science_space', 'c': 'religion_civ'}   # 색은 assets/theme-map.json 의 것을 그대로 쓴다
GENRE = {
    'history': dict(c='j1a j1c e1c e2c', s='j1b j2a j3b j3c e2a e7b e8c n1a n1b n1c n2a n2b n3c n6a c1a c1b c1c c3c c4c c5a c5b c6a c6b c6c c8b', t='j2b', e='j2c e3c'),
    'world-civ': dict(s='s1a s1c s1d s2b s3a s5a s6b s7a', e='s3b s5c s7b', t='s5b'),
    'alexander': dict(s='s1a s1b s3b s5b s7b s7d s7e s8d', c='s3a s5a s5c', e='s3d s6d', t='s8f'),
    'roman-empire': dict(w='s1b s1c s1d s1e s2a s2b s2c s2d s2e s3a s3b s3c s3d s4a s4b s4d s5b s5d s6b s6c s6d s7a s8b s9a s9b s9c s9d s9e s10c s10e', c='s7b s7c s8a'),
    'bible': dict(s='b2a b3a b3b b4b b4c b4d b5b b5c b8a b8b', w='b3c b5a'),
    'crusades': dict(s='s1a s1b s1c s1d s3a s3d s5d s5e s6b s7b s7g', e='s5a s8a s8b s8c s8d', c='s8e s8f'),
    'exploration': dict(w='s1a s1c s1d s1e s2a s6d', e='s1b s2d s5e s7a s7b s7c s7d s7e s8b s8c s8e', s='s2c s4a s4b s4d s4e s8a s8d'),
    'money-power': {},
    'ww1': dict(s='s1d s5d s6a s6b s6c s6d s8a s8b s8c s8d s8e'),
    'ww2': dict(s='s1a s9a s9e s10d s10f'),
}
SKIP = {'world-civ': {'s8a', 's8b', 's8c', 's8d'}}       # 연도가 없는 총정리 핀
# 줄 세우는 값을 글에서 그대로 읽을 수 없는 핀
ORDER = {'hj1a': -1000, 'hj1b': -400, 'hj1c': -399, 'hj2b': -190, 'hj2c': -180, 'hj3a': -108.1, 'hj3b': -108, 'hj3c': -99, 'he1b': 369, 'he3c': 557, 'hn1b': 685, 'hn1c': 818, 'hc5b': 1911,
         'mm2c': 1300, 'mm2d': 1301, 'mm7b': 1946, 'mm7c': 1946.1, 'mm7d': 1946.2, 'mm7e': 1946.3, 'mm5b': 1850, 'mm5c': 1850.1, 'mm5d': 1850.2, 'mm5e': 1850.3,
         'mm3b': 1420, 'mm3c': 1421, 'mm3d': 1422, 'mm3e': 1423, 'mm3f': 1424, 'mm4b': 1650, 'bb4c': -700, 'bb4d': -586.1, 'bb5c': -538, 'bb4b': -870, 'bb3a': -1010,
         'rs10d': 490, 'cs8a': 1200, 'cs8b': 1201, 'cs8c': 1150, 'cs8d': 1202, 'cs8e': 1151, 'cs8f': 1152, 'xs8b': 1550, 'xs8c': 1551, 'xs8e': 1590,
         'os1d': 1907, 'os8d': 1922, 'cs7g': 1291.9, 'ts9d': 1945.353,
         'hc7d': 1950.74, 'hc8b': 1953.58, 'ts10f': 1945.9, 'os8c': 1918.84, 'mm7a': 1944.5, 'mm4c': 1637.083, 'hn3c': 993.9, 'hn6c': 1232.95, 'he8c': 676.9, 'he5a': 645.1}
# 지구본 재생(assets/my-timeline/globe-tour.js)이 쓰는 좌표 [경도, 위도]. 핀의 ll 과 허브 사건의 좌표를 그대로 읽는다.
# 좌표가 없는 핀은 그 편의 대표 좌표로 세우고 끝에 1 을 붙인다(화면에 '대표 위치'라고 적힌다). 여기에도 없으면 좌표 없이 두고, 지구본은 그 사건을 건너뛰며 몇 건인지 알린다
REP = {'history': [127.8, 36.4], 'roman-empire': [12.49, 41.89], 'bible': [35.23, 31.78], 'crusades': [35.23, 31.78]}
# 지도에서 이웃 핀과 겹치지 않게 비켜 세운 핀은 지구본에서 실제 자리에 세운다. 값은 지구 타임머신의 같은 사건(베이 함락)과 같다(T09)
REAL = {'rs1b': [12.4, 42.02]}                            # 베이: 지도 핀 [10.7, 42.9]은 엘바섬 쪽 해안이라 실제 자리에서 170km 떨어져 있다
SHORT = {'ts9d'}                                         # 날짜만 있고 해가 없는 글은 핀의 짧은 연도를 쓴다

# 허브 사건: (번호, 연도 글, 제목, 장르, 줄 값, 같은 사건인 지도 핀 또는 '', en, ja, zh-TW, zh-CN)
# 이름과 해가 같은 사건만 지도 핀과 하나로 묶는다. 묶인 사건은 지도 쪽 이름·설명을 쓴다
HUB = [
    ('01', '구석기', '연천 전곡리 유적', 'c', -700000, '', 'Jeongok-ri site, Yeoncheon', '漣川・全谷里遺跡', '漣川全谷里遺址', '涟川全谷里遗址'),
    ('02', '구석기', '공주 석장리 유적', 'c', -699999, '', 'Seokjang-ri site, Gongju', '公州・石壮里遺跡', '公州石壯里遺址', '公州石壮里遗址'),
    ('03', '신석기', '서울 암사동 유적', 'c', -4000, '', 'Amsa-dong site, Seoul', 'ソウル・岩寺洞遺跡', '首爾岩寺洞遺址', '首尔岩寺洞遗址'),
    ('04', '신석기', '제주 고산리 유적', 'c', -8000, '', 'Gosan-ri site, Jeju', '済州・高山里遺跡', '濟州高山里遺址', '济州高山里遗址'),
    ('05', '신석기', '부산 동삼동 조개더미', 'c', -5500, '', 'Dongsam-dong shell mound, Busan', '釜山・東三洞貝塚', '釜山東三洞貝塚', '釜山东三洞贝冢'),
    ('06', '청동기', '부여 송국리 유적', 'c', -600, '', 'Songguk-ri site, Buyeo', '扶余・松菊里遺跡', '扶餘松菊里遺址', '扶余松菊里遗址'),
    ('07', '청동기', '고창 고인돌', 'c', -900, '', 'Gochang dolmens', '高敞の支石墓', '高敞支石墓', '高敞支石墓'),
    ('08', '기원전 2333년', '고조선 건국', 's', -2333, '', 'Founding of Gojoseon', '古朝鮮の建国', '古朝鮮建國', '古朝鲜建国'),
    ('09', '기원전 3세기 초', '연 진개의 침입', 'w', -290, '', 'Invasion by Qin Kai of Yan', '燕の秦開の侵入', '燕將秦開入侵', '燕将秦开入侵'),
    ('10', '기원전 194년', '위만의 집권', 's', -194, 'hj2a', '', '', '', ''),
    ('11', '기원전 194년', '준왕의 남하', 's', -193.9, '', 'King Jun moves south', '準王の南下', '準王南遷', '准王南迁'),
    ('12', '기원전 108년', '왕검성 함락', 'w', -108.1, 'hj3a', '', '', '', ''),
    ('13', '부여', '사출도와 영고', 's', -60, '', 'Sachuldo provinces and the Yeonggo festival', '四出道と迎鼓', '四出道與迎鼓', '四出道与迎鼓'),
    ('14', '고구려', '졸본에서 건국', 's', -37, '', 'Goguryeo founded at Jolbon', '卒本での建国', '於卒本建國', '于卒本建国'),
    ('15', '옥저', '민며느리제', 'c', -30, '', 'Child-bride custom (minmyeoneuri)', 'ミンミョヌリ制（幼い嫁を迎える婚姻）', '童養媳式婚俗', '童养媳式婚俗'),
    ('16', '동예', '책화와 무천', 'c', -29, '', 'Chaekhwa boundary rule and the Mucheon festival', '責禍と舞天', '責禍與舞天', '责祸与舞天'),
    ('17', '삼한', '소도와 천군', 'c', -28, '', 'Sodo sanctuaries and the Cheongun priests', '蘇塗と天君', '蘇塗與天君', '苏涂与天君'),
    ('18', '변한', '철의 나라', 'e', -27, '', 'Land of iron', '鉄の国', '鐵之國', '铁之国'),
    ('19', '313년', '낙랑군 축출', 'w', 313, '', 'Expulsion of the Lelang Commandery', '楽浪郡の駆逐', '驅逐樂浪郡', '驱逐乐浪郡'),
    ('20', '356년 즉위', '내물 마립간', 's', 356, '', 'Naemul Maripgan of Silla', '奈勿麻立干', '奈勿麻立干', '奈勿麻立干'),
    ('21', '371년', '평양성 전투', 'w', 371, 'he1a', '', '', '', ''),
    ('22', '372년', '소수림왕의 개혁', 's', 372, '', 'Reforms of King Sosurim', '小獣林王の改革', '小獸林王的改革', '小兽林王的改革'),
    ('23', '375년 무렵', '『서기』 편찬', 'c', 375, '', 'Compilation of the Seogi', '『書記』の編纂', '編纂《書記》', '编纂《书记》'),
    ('24', '384년', '백제의 불교 수용', 'c', 384, '', 'Baekje adopts Buddhism', '百済の仏教受容', '百濟接受佛教', '百济接受佛教'),
    ('25', '400년', '신라에 침입한 왜 격퇴', 'w', 400, '', 'Wa forces driven out of Silla', '新羅に侵入した倭を撃退', '擊退入侵新羅的倭軍', '击退入侵新罗的倭军'),
    ('26', '414년', '광개토 대왕릉비', 'c', 414, 'he2c', '', '', '', ''),
    ('27', '427년', '평양 천도', 's', 427, 'he2a', '', '', '', ''),
    ('28', '433년', '나제 동맹', 's', 433, '', 'Silla–Baekje alliance', '羅済同盟', '羅濟同盟', '罗济同盟'),
    ('29', '475년', '한성 함락', 'w', 475, 'he2b', '', '', '', ''),
    ('30', '5세기', '충주 고구려비', 'c', 480, '', 'Goguryeo stele of Chungju', '忠州高句麗碑', '忠州高句麗碑', '忠州高句丽碑'),
    ('31', '512년', '우산국 복속', 'w', 512, '', 'Submission of Usan-guk', '于山国の服属', '于山國歸服', '于山国归服'),
    ('32', '527년', '불교 공인', 'c', 527, '', 'Silla recognizes Buddhism', '新羅の仏教公認', '新羅公認佛教', '新罗公认佛教'),
    ('33', '538년', '사비 천도', 's', 538, '', 'Baekje moves its capital to Sabi', '泗沘遷都', '遷都泗沘', '迁都泗沘'),
    ('34', '554년', '관산성 전투', 'w', 554, 'he3a', '', '', '', ''),
    ('35', '562년', '대가야 정복', 'w', 562, 'he3b', '', '', '', ''),
    ('36', '568년', '황초령 순수비', 'c', 568, '', 'Hwangchoryeong monument of King Jinheung', '黄草嶺巡狩碑', '黃草嶺巡狩碑', '黄草岭巡狩碑'),
    ('37', '612년', '살수 대첩', 'w', 612, 'he4a', '', '', '', ''),
    ('38', '645년', '안시성 싸움', 'w', 645, 'he5a', '', '', '', ''),
    ('39', '660년', '황산벌 전투', 'w', 660, 'he6a', '', '', '', ''),
    ('40', '663년', '백강 전투', 'w', 663, '', 'Battle of Baekgang', '白江の戦い（白村江の戦い）', '白江之戰（白江口之戰）', '白江口之战'),
    ('41', '668년', '평양성 함락', 'w', 668, 'he7a', '', '', '', ''),
    ('42', '675년', '매소성 전투', 'w', 675, 'he8a', '', '', '', ''),
    ('43', '676년', '기벌포 전투', 'w', 676, 'he8b', '', '', '', ''),
    ('44', '681년', '신문왕의 왕권 강화', 's', 681, '', 'King Sinmun strengthens royal power', '神文王の王権強化', '神文王強化王權', '神文王强化王权'),
    ('45', '698년', '발해 건국', 's', 698, 'hn1a', '', '', '', ''),
    ('46', '732년', '장문휴의 등주 공격', 'w', 732, '', 'Jang Mun-hyu attacks Dengzhou', '張文休の登州攻撃', '張文休進攻登州', '张文休进攻登州'),
    ('47', '751년', '불국사와 석굴암', 'c', 751, '', 'Bulguksa Temple and Seokguram Grotto', '仏国寺と石窟庵', '佛國寺與石窟庵', '佛国寺与石窟庵'),
    ('48', '8세기 중엽', '상경 천도', 's', 755, '', 'Balhae moves its capital to Sanggyeong', '上京遷都', '遷都上京', '迁都上京'),
    ('49', '828년', '청해진 설치', 'e', 828, '', 'Cheonghaejin base established', '清海鎮の設置', '設置清海鎮', '设置清海镇'),
    ('50', '889년', '원종과 애노의 난', 's', 889, '', 'Revolt of Wonjong and Aeno', '元宗・哀奴の乱', '元宗・哀奴之亂', '元宗、哀奴之乱'),
    ('51', '900년', '후백제 건국', 's', 900, '', 'Founding of Later Baekje', '後百済の建国', '後百濟建國', '后百济建国'),
    ('52', '901년', '후고구려 건국', 's', 901, '', 'Founding of Later Goguryeo', '後高句麗の建国', '後高句麗建國', '后高句丽建国'),
    ('53', '918년', '고려 건국', 's', 918, 'hn2a', '', '', '', ''),
    ('54', '927년', '공산 전투', 'w', 927, '', 'Battle of Gongsan', '公山の戦い', '公山之戰', '公山之战'),
    ('55', '930년', '고창 전투', 'w', 930, '', 'Battle of Gochang', '古昌の戦い', '古昌之戰', '古昌之战'),
    ('56', '936년', '일리천 전투', 'w', 936, 'hn2c', '', '', '', ''),
    ('57', '956년', '노비안검법', 's', 956, '', 'Slave Review Act', '奴婢按検法', '奴婢按檢法', '奴婢按检法'),
    ('58', '993년', '서희의 담판', 's', 993.9, 'hn3c', '', '', '', ''),
    ('59', '1019년', '귀주 대첩', 'w', 1019, 'hn4a', '', '', '', ''),
    ('60', '1107년', '동북 9성', 'w', 1107.95, '', 'Nine Fortresses of the Northeast', '東北九城', '東北九城', '东北九城'),
    ('61', '1126년', '이자겸의 난', 's', 1126, '', 'Revolt of Yi Ja-gyeom', '李資謙の乱', '李資謙之亂', '李资谦之乱'),
    ('62', '1135년', '묘청의 서경 천도 운동', 's', 1135, '', 'Myocheong’s movement to move the capital to Seogyeong', '妙清の西京遷都運動', '妙清的西京遷都運動', '妙清的西京迁都运动'),
    ('63', '1145년', '『삼국사기』 편찬', 'c', 1145, '', 'Compilation of the Samguk Sagi', '『三国史記』の編纂', '編纂《三國史記》', '编纂《三国史记》'),
    ('64', '1170년', '무신 정변', 's', 1170, '', 'Military coup of 1170', '武臣政変', '武臣政變', '武臣政变'),
    ('65', '1176년', '망이·망소이의 난', 's', 1176, '', 'Revolt of Mangi and Mangsoi', '亡伊・亡所伊の乱', '亡伊・亡所伊之亂', '亡伊、亡所伊之乱'),
    ('66', '1198년', '만적의 봉기 시도', 's', 1198, '', 'Manjeok’s attempted uprising', '万積の蜂起未遂', '萬積密謀起義', '万积密谋起义'),
    ('67', '1232년', '강화 천도', 's', 1232.5, 'hn6a', '', '', '', ''),
    ('68', '1232년', '처인성 전투', 'w', 1232.9, 'hn6c', '', '', '', ''),
    ('69', '1236년 ~ 1251년', '팔만대장경 판각', 'c', 1236, '', 'Carving of the Tripitaka Koreana', '八万大蔵経の板刻', '雕造八萬大藏經', '雕造八万大藏经'),
    ('70', '1270년', '삼별초, 진도로', 'w', 1270, '', 'The Sambyeolcho move to Jindo', '三別抄、珍島へ', '三別抄移師珍島', '三别抄移师珍岛'),
    ('71', '1273년', '제주 항파두리', 'w', 1273, '', 'Hangpaduri Fortress, Jeju', '済州・缸坡頭里', '濟州缸坡頭里', '济州缸坡头里'),
    ('72', '1274년·1281년', '일본 원정', 'w', 1274, '', 'Expeditions against Japan', '日本遠征（元寇）', '遠征日本', '远征日本'),
    ('73', '1356년', '쌍성총관부 수복', 'w', 1356, '', 'Recovery of the Ssangseong Prefecture', '双城総管府の奪還', '收復雙城總管府', '收复双城总管府'),
    ('74', '1366년', '전민변정도감', 's', 1366, '', 'Directorate for land and slave reform', '田民弁整都監', '田民辨整都監', '田民辨整都监'),
    ('75', '1377년', '『직지심체요절』', 't', 1377, '', 'Jikji, printed with metal type', '『直指心体要節』', '《直指心體要節》', '《直指心体要节》'),
    ('76', '1380년', '진포 대첩', 'w', 1380.5, '', 'Battle of Jinpo', '鎮浦の戦い', '鎮浦大捷', '镇浦大捷'),
    ('77', '1380년', '황산 대첩', 'w', 1380.6, '', 'Battle of Hwangsan', '荒山の戦い', '荒山大捷', '荒山大捷'),
    ('78', '1388년', '위화도 회군', 's', 1388, '', 'Wihwado Retreat', '威化島回軍', '威化島回軍', '威化岛回军'),
    ('79', '1394년', '한양 천도', 's', 1394, '', 'Capital moved to Hanyang', '漢陽遷都', '遷都漢陽', '迁都汉阳'),
    ('80', '1419년', '대마도 정벌', 'w', 1419, '', 'Expedition to Tsushima', '対馬征伐（応永の外寇）', '征討對馬島', '征讨对马岛'),
    ('81', '1433년 무렵', '4군 설치', 's', 1433, 'hc1b', '', '', '', ''),
    ('82', '1434년 무렵', '6진 설치', 's', 1434, 'hc1c', '', '', '', ''),
    ('83', '1446년', '훈민정음 반포', 'c', 1446, '', 'Promulgation of Hunminjeongeum', '訓民正音の頒布', '頒布訓民正音', '颁布训民正音'),
    ('84', '1485년', '『경국대전』 시행', 's', 1485, '', 'Gyeongguk Daejeon code takes effect', '『経国大典』の施行', '施行《經國大典》', '施行《经国大典》'),
    ('85', '1543년', '백운동 서원', 'c', 1543, '', 'Baegundong Confucian academy', '白雲洞書院', '白雲洞書院', '白云洞书院'),
    ('86', '1592년 4월', '탄금대 전투', 'w', 1592.3, '', 'Battle of Tangeumdae', '弾琴台の戦い', '彈琴臺之戰', '弹琴台之战'),
    ('87', '1592년 7월', '한산도 대첩', 'w', 1592.5, 'hc2b', '', '', '', ''),
    ('88', '1592년 10월', '진주 대첩', 'w', 1592.75, '', 'Battle of Jinju', '晋州の戦い', '晉州大捷', '晋州大捷'),
    ('89', '1593년 1월', '평양성 탈환', 'w', 1593, '', 'Recapture of Pyongyang Fortress', '平壌城の奪還', '收復平壤城', '收复平壤城'),
    ('90', '1593년 2월', '행주 대첩', 'w', 1593.1, 'hc2c', '', '', '', ''),
    ('91', '1597년', '명량 대첩', 'w', 1597.7, 'hc2d', '', '', '', ''),
    ('92', '1636년', '병자호란', 'w', 1636.9, 'hc3b', '', '', '', ''),
    ('93', '1608년', '대동법 시작', 'e', 1608, '', 'Uniform Land Tax Law begins', '大同法の開始', '大同法開始施行', '大同法开始施行'),
    ('94', '1696년', '안용복의 활동', 's', 1696, '', 'An Yong-bok’s voyage to Japan', '安龍福の活動', '安龍福的活動', '安龙福的活动'),
    ('95', '1712년', '백두산정계비', 's', 1712, '', 'Baekdusan boundary stele', '白頭山定界碑', '白頭山定界碑', '白头山定界碑'),
    ('96', '1796년', '수원 화성 완공', 't', 1796, '', 'Hwaseong Fortress completed', '水原華城の完成', '水原華城竣工', '水原华城竣工'),
    ('97', '1811년', '홍경래의 난', 's', 1811, '', 'Hong Gyeong-nae Rebellion', '洪景来の乱', '洪景來之亂', '洪景来之乱'),
    ('98', '1818년', '『목민심서』', 'c', 1818, '', 'Mongmin Simseo', '『牧民心書』', '《牧民心書》', '《牧民心书》'),
    ('99', '1862년', '임술 농민 봉기', 's', 1862, '', 'Peasant uprisings of 1862', '壬戌農民蜂起', '壬戌農民起義', '壬戌农民起义'),
    ('100', '1866년', '병인양요', 'w', 1866.7, 'hc4a', '', '', '', ''),
    ('101', '1871년', '신미양요', 'w', 1871.3, 'hc4b', '', '', '', ''),
    ('102', '1876년', '강화도 조약', 's', 1876.1, 'hc4c', '', '', '', ''),
    ('103', '1882년·1884년', '임오군란과 갑신정변', 's', 1882, '', 'Imo Mutiny and Gapsin Coup', '壬午軍乱と甲申政変', '壬午軍亂與甲申政變', '壬午军乱与甲申政变'),
    ('104', '1885년', '거문도 사건', 's', 1885, '', 'Port Hamilton incident (Geomundo)', '巨文島事件', '巨文島事件', '巨文岛事件'),
    ('105', '1894년 4월', '황토현 전투', 'w', 1894.3, '', 'Battle of Hwangtohyeon', '黄土峴の戦い', '黃土峴之戰', '黄土岘之战'),
    ('106', '1894년 11월', '우금치 전투', 'w', 1894.85, '', 'Battle of Ugeumchi', '牛金峙の戦い', '牛金峙之戰', '牛金峙之战'),
    ('107', '1895년', '을미사변과 을미의병', 's', 1895, '', 'Assassination of Queen Min and the Eulmi righteous armies', '乙未事変と乙未義兵', '乙未事變與乙未義兵', '乙未事变与乙未义兵'),
    ('108', '1897년', '대한 제국 선포', 's', 1897, '', 'Proclamation of the Korean Empire', '大韓帝国の宣布', '大韓帝國宣布成立', '大韩帝国宣布成立'),
    ('109', '1898년', '만민 공동회', 's', 1898, '', 'Manmin Gongdonghoe mass assemblies', '万民共同会', '萬民共同會', '万民共同会'),
    ('110', '1900년', '칙령 제41호', 's', 1900, '', 'Imperial Ordinance No. 41', '勅令第41号', '敕令第41號', '敕令第41号'),
    ('111', '1905년', '을사늑약', 's', 1905, '', 'Eulsa Treaty (forced, 1905)', '乙巳勒約（第二次日韓協約）', '乙巳勒約', '乙巳勒约'),
    ('112', '1906년', '을사의병', 'w', 1906, '', 'Eulsa righteous armies', '乙巳義兵', '乙巳義兵', '乙巳义兵'),
    ('113', '1907년', '국채 보상 운동', 'e', 1907, '', 'National Debt Repayment Movement', '国債報償運動', '國債報償運動', '国债报偿运动'),
    ('114', '1909년', '안중근의 하얼빈 의거', 's', 1909, '', 'An Jung-geun’s act at Harbin', '安重根のハルビン義挙', '安重根哈爾濱義舉', '安重根哈尔滨义举'),
    ('115', '1919년 3월', '3·1 운동', 's', 1919.2, '', 'March First Movement', '三・一運動', '三一運動', '三一运动'),
    ('116', '1919년 4월', '대한민국 임시 정부', 's', 1919.3, '', 'Provisional Government of the Republic of Korea', '大韓民国臨時政府', '大韓民國臨時政府', '大韩民国临时政府'),
    ('117', '1920년 6월', '봉오동 전투', 'w', 1920.4, 'hc5c', '', '', '', ''),
    ('118', '1920년 10월', '청산리 대첩', 'w', 1920.8, 'hc5d', '', '', '', ''),
    ('119', '1923년', '암태도 소작 쟁의', 's', 1923, '', 'Amtaedo tenant farmers’ dispute', '岩泰島小作争議', '岩泰島佃農抗爭', '岩泰岛佃农抗争'),
    ('120', '1923년', '형평 운동', 's', 1923.1, '', 'Hyeongpyeong (equality) movement', '衡平運動', '衡平運動', '衡平运动'),
    ('121', '1929년', '원산 총파업', 's', 1929, '', 'Wonsan General Strike', '元山ゼネスト', '元山總罷工', '元山总罢工'),
    ('122', '1929년', '광주 학생 항일 운동', 's', 1929.8, '', 'Gwangju Student Independence Movement', '光州学生抗日運動', '光州學生抗日運動', '光州学生抗日运动'),
    ('123', '1948년', '대한민국 정부 수립', 's', 1948.6, 'hc6c', '', '', '', ''),
    ('124', '1948년', '제주 4·3 사건', 's', 1948.3, '', 'Jeju April 3 Incident', '済州四・三事件', '濟州四三事件', '济州四三事件'),
    ('125', '1950년 9월', '인천 상륙 작전', 'w', 1950.7, 'hc7c', '', '', '', ''),
    ('126', '1950년 12월', '흥남 철수', 'w', 1950.95, '', 'Hungnam evacuation', '興南撤収', '興南撤退', '兴南撤退'),
    ('127', '1960년', '4·19 혁명', 's', 1960, '', 'April 19 Revolution', '四・一九革命', '四一九革命', '四一九革命'),
    ('128', '1980년', '5·18 민주화 운동', 's', 1980, '', 'May 18 Democratization Movement', '五・一八民主化運動', '五一八民主化運動', '五一八民主化运动'),
    ('129', '1987년', '6월 민주 항쟁', 's', 1987, '', 'June Democratic Struggle', '六月民主抗争', '六月民主抗爭', '六月民主抗争'),
    ('130', '2000년', '남북 정상 회담', 's', 2000, '', 'Inter-Korean summit', '南北首脳会談', '南北韓高峰會', '朝韩首脑会晤'),
]
WORD = {'구석기': ('Paleolithic', '旧石器時代', '舊石器時代', '旧石器时代'), '신석기': ('Neolithic', '新石器時代', '新石器時代', '新石器时代'), '청동기': ('Bronze Age', '青銅器時代', '青銅器時代', '青铜器时代'),
        '부여': ('Buyeo', '夫余', '夫餘', '夫余'), '고구려': ('Goguryeo', '高句麗', '高句麗', '高句丽'), '옥저': ('Okjeo', '沃沮', '沃沮', '沃沮'), '동예': ('Dongye', '東濊', '東濊', '东濊'),
        '삼한': ('Samhan', '三韓', '三韓', '三韩'), '변한': ('Byeonhan', '弁韓', '弁韓', '弁韩'),
        '기원전 3세기 초': ('early 3rd c. BC', '紀元前3世紀初め', '西元前3世紀初', '公元前3世纪初'), '5세기': ('5th century', '5世紀', '5世紀', '5世纪'), '8세기 중엽': ('mid-8th century', '8世紀中頃', '8世紀中葉', '8世纪中叶'),
        '356년 즉위': ('Enthroned 356', '356年 即位', '356年即位', '356年即位')}
MON = 'January February March April May June July August September October November December'.split()

# 시대: 한국사는 허브의 시대 구분을 그대로 쓰고(왜란·호란은 따로 둔다), 세계사는 해로 나눈다
ERAS = {
    'k0': ('선사', 'Prehistory', '先史', '史前', '史前'), 'k1': ('고조선', 'Gojoseon', '古朝鮮', '古朝鮮', '古朝鲜'), 'k2': ('여러 나라', 'Early states', '諸国の成長', '列國', '列国'),
    'k3': ('삼국', 'Three Kingdoms', '三国', '三國', '三国'), 'k4': ('남북국', 'North–South States', '南北国', '南北國', '南北国'), 'k5': ('후삼국', 'Later Three Kingdoms', '後三国', '後三國', '后三国'),
    'k6': ('고려', 'Goryeo', '高麗', '高麗', '高丽'), 'k7': ('조선 전기', 'Early Joseon', '朝鮮前期', '朝鮮前期', '朝鲜前期'), 'k8': ('왜란·호란', 'Imjin & Manchu wars', '倭乱・胡乱', '倭亂・胡亂', '倭乱、胡乱'),
    'k9': ('조선 후기', 'Late Joseon', '朝鮮後期', '朝鮮後期', '朝鲜后期'), 'ka': ('개항기', 'Opening of ports', '開港期', '開港期', '开港期'), 'kb': ('대한 제국', 'Korean Empire', '大韓帝国', '大韓帝國', '大韩帝国'),
    'kc': ('일제 강점기', 'Japanese occupation', '日本統治期', '日治時期', '日本殖民统治时期'), 'kd': ('현대', 'Contemporary', '現代', '現代', '现代'),
    'w0': ('고대', 'Ancient', '古代', '古代', '古代'), 'w1': ('중세', 'Medieval', '中世', '中世紀', '中世纪'), 'w2': ('근세', 'Early modern', '近世', '近世', '近世'), 'w3': ('근대', 'Modern', '近代', '近代', '近代'), 'w4': ('현대', 'Contemporary', '現代', '現代', '现代')}
HUB_ERA = ['k0', 'k1', 'k2', 'k3', 'k3', 'k3', 'k3', 'k4', 'k5', 'k6', 'k6', 'k6', 'k7', 'k8', 'k9', 'ka', 'kb', 'kc', 'kd']
HIST_ERA = {1: 'k1', 2: 'k1', 3: 'k2', 12: 'k4', 13: 'k5', 14: 'k6', 15: 'k6', 16: 'k6', 17: 'k6', 18: 'k7', 19: 'k8', 20: 'k8', 21: 'ka', 22: 'kc', 23: 'kd', 24: 'kd', 25: 'kd'}
PIN_ERA = {'hj3a': 'k1', 'hc5a': 'kb'}


SEASON = {'초': .02, '봄': .2, '여름': .5, '가을': .75, '말': .95}


def world_era(y):
    return 'w0' if y <= 480 else 'w1' if y < 1454 else 'w2' if y < 1789 else 'w3' if y < 1914 else 'w4'


def order(txt, short):
    """한국어 연도 글의 첫 해(와 달·날)를 숫자 하나로. 기원전은 음수"""
    t = txt or short
    m = re.search(r'(기원전|BC|서기|AD)?\s*(\d{1,4})\s*(세기)?', t)
    if not m:
        return None
    bc, n = m[1] in ('기원전', 'BC'), int(m[2])
    if m[3]:
        return -n * 100 if bc else (n - 1) * 100 + 1
    y, rest = (-n if bc else n), t[m.end():]
    d = re.match(r'\s*[년.]?\s*(?:윤)?(\d{1,2})(?:\s*[~–]\s*\d{1,2})?\s*(?:월|\.)\s*(?:(\d{1,2})일?)?', rest)
    if d and 1 <= int(d[1]) <= 12:
        y += (int(d[1]) - 1) / 12 + (int(d[2] or 1) - 1) / 372
    else:
        y += next((v for k, v in SEASON.items() if re.match(r'\s*년?\s*' + k, rest)), 0)
    return round(y, 3)


def hub_year(t, i):
    """허브의 한국어 연도 글을 다른 언어로"""
    if i == 0:
        return t
    if t in WORD:
        return WORD[t][i - 1]
    bc = t.startswith('기원전')
    y = re.findall(r'(\d+)년', t)
    mo = re.search(r'(\d+)월$', t)
    if not y or re.sub(r'기원전|무렵|[\d년월 ·~]', '', t):
        raise SystemExit('연도 글을 옮길 수 없습니다: ' + t)
    about = '무렵' in t
    if i == 1:
        s = (' – ' if '~' in t else ' · ').join(y)
        return ('c. ' if about else '') + (MON[int(mo[1]) - 1] + ' ' if mo else '') + s + (' BC' if bc else '')
    pre = {2: '紀元前', 3: '西元前', 4: '公元前'}[i] if bc else ''
    s = ('〜' if i == 2 else '～' if i == 3 else '～').join(v + '年' for v in y) if '~' in t else ('・' if i < 4 else '、').join(v + '年' for v in y)
    return pre + s + (mo[1] + '月' if mo else '') + ({2: '頃', 3: '前後', 4: '前后'}[i] if about else '')


YEAR_HEAD = re.compile(r'^(?:기원전\s*|紀元前|西元前|公元前|BC\s*)?\d{1,4}年?(?:\s*[·・~〜～–\-]\s*\d{1,4}年?)?(?:\s*BC)?\s*[·・]\s*(?=\D)')


def clean(name):
    """한국사 핀 이름 앞의 해는 연도 칸과 겹치므로 뺀다: '993 · 서희의 외교 담판' → '서희의 외교 담판'"""
    return YEAR_HEAD.sub('', name).strip()


def place(ll, folder):
    """events.json 의 좌표 칸: [경도, 위도], 대표 좌표면 [경도, 위도, 1], 없으면 []"""
    near = not ll
    ll = ll or REP.get(folder)
    if not ll:
        return []
    lon, lat = (float(v) for v in ll)
    lon = (lon + 180) % 360 - 180                        # 날짜변경선을 넘겨 적은 핀(±270)도 지구본에서는 ±180
    if not -90 <= lat <= 90:
        raise SystemExit('좌표 차례가 [경도, 위도] 가 아닙니다: %r' % (ll,))
    return [round(lon, 2), round(lat, 2)] + ([1] if near else [])


def hub_data():
    """korea-3d-hub.html 안의 시대 배열을 읽는다. 겉모양만 보고 글자·숫자·배열을 JSON 으로 바꾼다"""
    s = open(os.path.join(ROOT, 'korea-3d-hub.html'), encoding='utf-8').read()
    i = s.index('oi=[{s:"') + 3
    j, depth, q = i, 0, ''
    while True:
        ch = s[j]
        if q:
            if ch == '\\':
                j += 1
            elif ch == q:
                q = ''
        elif ch in '"`':
            q = ch
        elif ch in '[{':
            depth += 1
        elif ch in ']}':
            depth -= 1
            if not depth:
                break
        j += 1
    out = []
    for era in re.split(r'(?<=\})\s*,\s*(?=\{s:")', s[i + 1:j]):
        ev = era[era.index(',ev:[') + 5:]
        rows = re.findall(r'\["((?:[^"\\]|\\.)*)","((?:[^"\\]|\\.)*)","((?:[^"\\]|\\.)*)",(-?[\d.]+),(-?[\d.]+),"', ev)
        out.append([tuple(json.loads('"' + v + '"') for v in r[:3]) + ([float(r[3]), float(r[4])],) for r in rows])
    return out


def build():
    theme = json.load(open(os.path.join(ROOT, 'assets', 'theme-map.json'), encoding='utf-8'))['categories']
    ev, text, works = {}, {l: {} for l in LANGS}, []
    for folder, key, base in EP:
        d = json.load(open(os.path.join(ROOT, 'episodes', folder, 'episode.json'), encoding='utf-8'))
        g = {p: k for k, v in GENRE[folder].items() for p in v.split()}
        works.append({'k': key, 'slug': d['slug'], 't': [clean_title(d['title'][l], l) for l in LANGS]})
        for si, sc in enumerate(d['scenes']):
            for pi, p in enumerate(sc.get('pins', [])):
                if p['id'] in SKIP.get(folder, ()):
                    continue
                i = key + p['id']
                if i in ev:
                    raise SystemExit('ID 가 겹칩니다: ' + i)
                o = ORDER.get(i, order(p.get('yearTxt'), p.get('year', '')))
                if o is None:
                    raise SystemExit('ORDER 에 줄 세우는 값이 필요합니다: %s %s' % (i, p['name']))
                era = (PIN_ERA.get(i) or HIST_ERA.get(sc['no'], 'k3')) if folder == 'history' else world_era(o)
                ev[i] = [o, g.pop(p['id'], base), era, sc['no']] + place(REAL.get(i) or p.get('ll'), folder)
                for l in LANGS:
                    if l == 'ko':
                        x = p
                    else:
                        x = (p.get('i18n') or {}).get(l)
                        if not x:
                            tr = d['i18n'][l]['scenes'][si]['pins']
                            x = tr[pi] if pi < len(tr) else {}
                    row = [clean(x.get('name', '')), (x.get('yearTxt') if i not in SHORT else '') or x.get('year') or p.get('year') or '', x.get('exam') or '']
                    if not all(row):
                        raise SystemExit('빈 글이 있습니다: %s %s %r' % (i, l, row))
                    text[l][i] = row
        if g:
            raise SystemExit('GENRE 에 없는 핀: %s %s' % (folder, list(g)))
    # 허브
    have = {(y, t): (n, d, ll) for n, era in enumerate(hub_data()) for y, t, d, ll in era}
    alias, left = {}, set(have)
    for no, y, t, g, o, same, en, ja, tw, cn in HUB:
        if (y, t) not in have:
            raise SystemExit('허브에 없는 사건입니다: %s %s' % (y, t))
        n, desc, ll = have[(y, t)]
        left.discard((y, t))
        if same:
            if same not in ev:
                raise SystemExit('묶을 핀이 없습니다: ' + same)
            alias[y + '|' + t] = same
            continue
        i = 'k' + no
        alias[y + '|' + t] = i
        ev[i] = [o, g, HUB_ERA[n], 0] + place(ll, '')
        for k, l in enumerate(LANGS):
            name = (t, en, ja, tw, cn)[k]
            if not name:
                raise SystemExit('제목 번역이 없습니다: %s %s' % (i, l))
            text[l][i] = [name, hub_year(y, k), desc if l == 'ko' else '']     # 허브의 설명은 한국어뿐이다
    if left:
        raise SystemExit('HUB 에 더할 사건: %s' % sorted(left))
    ids = sorted(ev, key=lambda i: (ev[i][0], i))
    main = {'_': 'scripts/build_my_timeline.py 가 만든다. 손으로 고치지 않는다. ev = ID: [줄 값, 장르, 시대, 지도 장면 번호, 경도, 위도, 대표 좌표면 1]',
            'genres': {k: theme[v]['color'] for k, v in THEME.items()}, 'eras': ERAS, 'works': works, 'ev': {i: ev[i] for i in ids}, 'hub': alias}
    files = {'events.json': main}
    for l in LANGS:
        files['text-%s.json' % l] = {i: text[l][i] for i in ids}
    return files


def clean_title(t, l):
    """'대항해시대 지도' → '대항해시대'"""
    return re.sub(r'\s*(지도|Map|地図|地圖|地图)$', '', t).strip()


def dump(o):
    """한 줄에 하나씩: 바뀐 사건만 diff 에 보인다"""
    return '{\n' + ',\n'.join('%s:%s' % (json.dumps(k), json.dumps(v, ensure_ascii=False, separators=(',', ':'))) for k, v in o.items()) + '\n}\n'


def main():
    files, bad = build(), 0
    for f, o in files.items():
        p, s = os.path.join(OUT, f), dump(o)
        if '--check' in sys.argv:
            if not os.path.exists(p) or open(p, encoding='utf-8').read() != s:
                print('다름: assets/my-timeline/' + f)
                bad = 1
        else:
            os.makedirs(OUT, exist_ok=True)
            open(p, 'w', encoding='utf-8').write(s)
            print('%-16s %6.1f KB' % (f, len(s.encode()) / 1024))
    print('사건 %d개 · 허브 연결 %d개%s' % (len(files['events.json']['ev']), len(files['events.json']['hub']), ' · 다시 만들어야 합니다: python3 scripts/build_my_timeline.py' if bad else ''))
    return bad


if __name__ == '__main__':
    sys.exit(main())
