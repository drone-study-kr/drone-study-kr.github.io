#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""위인 초상화(assets/portraits/512)를 작품마다 잇는 자료를 만들고, 이어지지 않은 초상화를 찾는다

  python3 scripts/build_portraits.py            people.json · 96px 그림 · 보고서를 다시 만든다
  python3 scripts/build_portraits.py --check    원본과 어긋났거나, 깨진 연결·미연결 초상화가 있으면 1로 끝난다
  python3 scripts/build_portraits.py --scan     장면 글에 이름이 나오는데 학습 카드에 초상이 없는 곳만 보여 준다

만드는 것
  assets/portraits/people.json   이름을 누르면 뜨는 초상 팝업(assets/heritage/usn-heritage.js), 3D 영상의 인물 칩
                                 (assets/portraits/usn-people-film.js), 연표의 작은 초상(assets/my-timeline/), One Earth 카드(one-earth/app.js)가 함께 읽는다
  assets/portraits/96/<이름>.webp 연표와 칩에 쓰는 작은 그림
  docs/PORTRAIT_REPORT.md        연결 보고서

이름·직함·생몰은 사람이 확인한 episodes/*/episode.json 의 figures 에서만 읽는다. 여기에 새 사실을 적지 않는다.
여기에 적는 것은 본문에 실제로 나오는 다른 표기(ALIAS)와, 이름은 같지만 다른 사람·작전·도시인 곳(NOT · SKIP)뿐이다.
테두리 색은 자료에 적지 않는다. 화면이 assets/theme-map.json 의 장르 색을 쓴다.
"""
import argparse, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = 'assets/portraits/512'
SMALL = 'assets/portraits/96'
OUT = 'assets/portraits/people.json'
REPORT = 'docs/PORTRAIT_REPORT.md'
EPS = ['exploration', 'history', 'world-civ', 'roman-empire', 'bible', 'crusades', 'money-power', 'ww1', 'ww2', 'alexander', 'mongol-empire']
FILMS = {'discovery-3d': 'exploration', 'korea-3d': 'history', 'worldciv-3d': 'world-civ', 'roman-empire-3d': 'roman-empire', 'bible-3d': 'bible',
         'crusades-3d': 'crusades', 'moneypower-3d': 'money-power', 'ww1-3d': 'ww1', 'ww2-3d': 'ww2'}
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']

# 정식 이름 말고 본문에 나오는 표기. 차례는 ko|en|ja|zh-TW|zh-CN, 여럿이면 쉼표
ALIAS = {
    'nebuchadnezzar': '느부갓네살|Nebuchadnezzar|ネブカドネザル|尼布甲尼撒|尼布甲尼撒',
    'cyrus': '고레스,키루스|Cyrus|キュロス|居魯士,古列|居鲁士,古列',
    'paul': '|Paul|||',
    'urban': '우르바누스|Urban II|ウルバヌス|烏爾班|乌尔班',
    'alexios1': '|Alexios I|||',
    'bohemond': '보에몽|Bohemond|ボエモン|博希蒙德|博希蒙德',
    'baldwin1': '보두앵|Baldwin|ボードゥアン|鮑德溫|鲍德温',
    'bernard': '베르나르|Bernard|ベルナルドゥス|伯納德|伯纳德',
    'richard1': '리처드|Richard|リチャード|理查|理查',
    'philip2': '필리프|Philip II,Philip|フィリップ|腓力|腓力',
    'barbarossa': '바르바로사|Frederick I,Barbarossa|バルバロッサ|巴巴羅薩|巴巴罗萨',
    'innocent3': '인노첸시오|Innocent III|インノケンティウス|英諾森|英诺森',
    'dandolo': '단돌로|Dandolo|ダンドロ|丹多洛|丹多洛',
    'michael8': '미카엘 8세|Michael VIII|ミカエル8世|米海爾八世|米海尔八世',
    'baybars': '|Baybars|||',
    'khalil': '칼릴|Khalil|ハリール|哈利勒|哈利勒',
    'beaujeu': '보주|Beaujeu|ボージュー|博熱|博热',
    'const11': '|Constantine XI|コンスタンティヌス11世||',
    'henry': '엔히크|Prince Henry,Henry|エンリケ|恩里克|恩里克',
    'joao1': '|John I|||',
    'joao2': '|John II|||',
    'dias': '디아스|Dias|ディアス|迪亞士,迪亞斯|迪亚士,迪亚斯',
    'columbus': '콜럼버스|Columbus|コロンブス|哥倫布|哥伦布',
    'isabella': '이사벨|Isabella I,Isabella|イサベル|伊莎貝拉|伊莎贝拉',
    'fernando': '페르난도|Ferdinand II|フェルナンド||',
    'alexander6': '|Alexander VI|||',
    'cabral': '카브랄|Cabral|カブラル|卡布拉爾|卡布拉尔',
    'gama': '다 가마|da Gama,Da Gama|ガマ|達伽馬|达伽马,达·伽马,瓦斯科·达·伽马',
    'manuel1': '|Manuel I|||',
    'albuquerque': '알부케르크|Albuquerque|アルブケルケ|阿爾布克爾克|阿尔布克尔克',
    'magellan': '마젤란|Magellan|マゼラン|麥哲倫|麦哲伦',
    'pigafetta': '피가페타|Pigafetta|ピガフェッタ|皮加費塔|皮加费塔',
    'charles5': '카를 1세|Charles I|カルロス1世|卡洛斯五世,卡洛斯一世|卡洛斯五世,卡洛斯一世',
    'elcano': '엘카노|Elcano|エルカーノ,エルカノ|埃爾卡諾|埃尔卡诺',
    'felipe2': '|Philip II|||',
    'wanli': '만력제|Wanli Emperor|万暦帝|萬曆帝|万历帝',
    'ieyasu': '이에야스|Ieyasu|家康|家康|家康',
    'legazpi': '레가스피|Legazpi|レガスピ|黎牙實比,雷加斯皮|黎牙实比,莱加斯皮',
    'moctezuma': '목테수마|Moctezuma|モクテスマ|蒙特蘇馬|蒙特苏马',
    'cortes': '코르테스|Cortés|コルテス|科爾特斯|科尔特斯',
    'pizarro': '피사로|Pizarro|ピサロ|皮薩羅|皮萨罗',
    'dangun': '단군|Dangun|檀君|檀君|檀君',
    'hanwudi': '한무제|Emperor Wu|漢武帝,武帝||',
    'geunchogo': '|Geunchogo|||', 'gogukwon': '|Gogukwon|||', 'jangsu': '|Jangsu|||', 'jinheung': '|Jinheung|||',
    'gwanggaeto': '광개토왕|Gwanggaeto|広開土王|廣開土王|广开土王',
    'eulji': '|Eulji|||',
    'suyangdi': '수양제,양제|Emperor Yang|煬帝|煬帝|炀帝',
    'taizong': '당태종|Emperor Taizong|||',
    'uija': '|Uija|||', 'munmu': '|Munmu|||',
    'wanggeon': '왕건|Wang Geon|王建|王建|王建',
    'hyeonjong': '현종|Hyeonjong|顕宗|顯宗|显宗',
    'yiseonggye': '이성계|Yi Seong-gye|李成桂|李成桂|李成桂',
    'sejong': '|Sejong|||', 'injo': '|Injo|||', 'rhee': '|Rhee|||',
    'hongtaiji': '홍타이지|Qing Emperor Taizong|ホンタイジ|皇太極|皇太极',
    'daewongun': '대원군|Daewongun|大院君|大院君|大院君',
    'macarthur': '맥아더|MacArthur|マッカーサー|麥克阿瑟|麦克阿瑟',
    'aquinas': '아퀴나스|Aquinas|アクィナス|阿奎那|阿奎那',
    'cosimo': '코시모|Cosimo|コジモ|科西莫,柯西莫|科西莫',
    'mackay': '맥케이|Mackay|マッケイ|麥凱|麦凯',
    'smith': '|Adam Smith|||',
    'fdr': '루스벨트,루즈벨트|Roosevelt|ルーズベルト,ローズベルト|羅斯福|罗斯福',
    'nixon': '닉슨|Nixon|ニクソン|尼克森|尼克松',
    'buffett': '버핏|Buffett|バフェット|巴菲特|巴菲特',
    'hannibal': '한니발|Hannibal|ハンニバル|漢尼拔|汉尼拔',
    'caesar': '카이사르|Caesar|カエサル|凱撒|凯撒',
    'antony': '|Antony|||',
    'cleopatra': '클레오파트라|Cleopatra|クレオパトラ|克麗奧佩脫拉|克利奥帕特拉',
    'shapur1': '샤푸르|Shapur|シャープール|沙普爾|沙普尔',
    'constantine': '콘스탄티누스|Constantine|コンスタンティヌス|君士坦丁|君士坦丁',
    'theodosius': '테오도시우스|Theodosius|テオドシウス|狄奧多西|狄奥多西',
    'alaric': '알라리쿠스,알라리크|Alaric|アラリック|亞拉里克,阿拉里克|亚拉里克,阿拉里克',
    'justinian': '유스티니아누스|Justinian|ユスティニアヌス|查士丁尼|查士丁尼',
    'franzf': '페르디난트|Franz Ferdinand|フェルディナント|斐迪南|斐迪南',
    'grey': '그레이|Grey|グレイ|格雷|格雷',
    'hindenburg': '힌덴부르크|Hindenburg|ヒンデンブルク|興登堡|兴登堡',
    'joffre': '조프르|Joffre|ジョフル|霞飛|霞飞',
    'cavell': '캐벌|Cavell|キャベル|卡維爾|卡维尔',
    'kemal': '케말|Kemal|ケマル|凱末爾|凯末尔',
    'petain': '페탱|Pétain|ペタン|貝當|贝当',
    'brusilov': '브루실로프|Brusilov|ブルシーロフ|勃魯西洛夫|勃鲁西洛夫',
    'jellicoe': '젤리코|Jellicoe|ジェリコー|傑利科|杰利科',
    'scheer': '셰어|Scheer|シェア|舍爾|舍尔',
    'lenin': '레닌|Lenin|レーニン|列寧|列宁',
    'wilson': '윌슨|Wilson|ウィルソン|威爾遜|威尔逊',
    'churchill': '처칠|Churchill|チャーチル|邱吉爾|丘吉尔',
    'nimitz': '니미츠|Nimitz|ニミッツ|尼米茲|尼米兹',
    'doolittle': '둘리틀|Doolittle|ドゥーリトル|杜立德|杜立德',
    'chuikov': '추이코프|Chuikov|チュイコフ|崔可夫|崔可夫',
    'eisenhower': '아이젠하워|Eisenhower|アイゼンハワー|艾森豪|艾森豪威尔',
    'leclerc': '르클레르|Leclerc|ルクレール|勒克萊爾|勒克莱尔',
    'truman': '트루먼|Truman|トルーマン|杜魯門|杜鲁门',
}
# 이름이 들어 있지만 그 사람이 아닌 말. 이 자리는 누를 수 없고 세지도 않는다 (ko|en|ja|zh-TW|zh-CN)
NOT = ['위만조선,레닌그라드,스미스소니언,바르바로사 작전,솔로몬 제도,그레이트|Leningrad,Operation Barbarossa,Smithsonian,Solomon Islands|レニングラード,スミソニアン,バルバロッサ作戦,シェアする,ソロモン諸島,ロムルス・アウグストゥス|君士坦丁堡,安東尼努斯,巴巴羅薩行動,列寧格勒,腓力斯,所羅門群島,羅慕路斯·奧古斯都|君士坦丁堡,安东尼努斯,巴巴罗萨行动,列宁格勒,腓力斯,所罗门群岛,罗慕路斯·奥古斯都']
# 이름은 같지만 다른 사람이거나 호칭인 장면 (편, 장면 번호, 인물): 까닭. 이 장면에서는 누를 수도 없다
OTHER = {
    ('crusades', 5, 'baldwin1'): '라틴 제국의 보두앵 1세(플랑드르 백작). 초상은 예루살렘 왕 보두앵 1세',
    ('crusades', 5, 'alexios1'): '트라브존의 알렉시오스 1세 메갈레스 콤네노스. 초상은 비잔티움의 알렉시오스 1세',
    ('roman-empire', 6, 'caesar'): '사두정치의 부황제 호칭',
    ('roman-empire', 6, 'augustus'): '사두정치의 정황제 호칭',
    ('alexander', 1, 'cleopatra'): '필리포스 2세의 딸 클레오파트라. 초상은 이집트의 클레오파트라 7세',
    ('ww2', 4, 'barbarossa'): '독일의 소련 침공 작전 이름',
}
# 같은 사람이지만 학습 카드에는 올리지 않은 장면: 까닭. 이름을 누르면 초상은 뜬다
MENTION = {
    ('bible', 3, 'abraham'): '앞 시대의 회상', ('bible', 3, 'solomon'): '다음 장면을 미리 알림', ('bible', 6, 'david'): '앞 시대의 회상',
    ('exploration', 4, 'columbus'): '앞 장면의 회상', ('exploration', 8, 'columbus'): '‘콜럼버스 교환’이라는 말',
    ('history', 4, 'gwanggaeto'): '다음 장면을 미리 알림', ('history', 4, 'jangsu'): '다음 장면을 미리 알림',
    ('roman-empire', 3, 'augustus'): '다음 장면을 미리 알림', ('roman-empire', 4, 'trajan'): '다음 장면을 미리 알림',
    ('roman-empire', 6, 'constantine'): '다음 장면을 미리 알림', ('roman-empire', 7, 'theodosius'): '다음 장면을 미리 알림', ('roman-empire', 8, 'alaric'): '다음 장면을 미리 알림',
    ('world-civ', 1, 'khufu'): '모아 보기 장면. 4장면에 있음', ('world-civ', 8, 'hammurabi'): '정리 장면. 3장면에 있음',
    ('money-power', 8, 'buffett'): '얼굴 대신 머리글자 메달이라 명언 카드에만 쓴다',
}
# 인물이 아닌 도안
THING = {'gojoseon-law': '인물이 아니라 8조법 도안. 한국사 1장면 명언 카드에 쓴다'}
# 3D 영상에서 뺄 곳 (영상, 장, 박자, 인물): 까닭
FILM_SKIP = {('crusades-3d', 7, 5, 'baldwin1'): '라틴 제국의 보두앵 1세(플랑드르 백작)'}
# One Earth 에서 뺄 곳 (항목, 인물): 까닭
OE_SKIP = {('her-theodosian-walls', 'theodosius'): '테오도시우스 2세 때의 성벽. 초상은 테오도시우스 1세'}
# 연표에서 뺄 곳 (사건, 인물): 까닭
EV_SKIP = {
    ('as1a', 'cleopatra'): '필리포스 2세의 딸', ('cs5c', 'baldwin1'): '라틴 제국의 보두앵 1세',
    ('rs6e', 'caesar'): '사두정치의 호칭', ('rs6e', 'augustus'): '사두정치의 호칭',
}


def load(p):
    return json.load(open(os.path.join(ROOT, p), encoding='utf-8'))


def text(o, skip=()):
    if isinstance(o, str):
        return re.sub('<[^>]+>', '', o) + ' ¶ '
    if isinstance(o, list):
        return ''.join(text(x) for x in o)
    if isinstance(o, dict):
        return ''.join(text(v) for k, v in o.items() if k not in skip)
    return ''


def ko(c):
    """영상 대본의 글은 한국어 글 하나이거나 {ko, en} 이다"""
    if isinstance(c, dict):
        return ko(c.get('ko') or c.get('text') or '')
    return ' '.join(ko(x) for x in c) if isinstance(c, list) else c if isinstance(c, str) else ''


class People:
    def __init__(self):
        self.ep = {s: load('episodes/%s/episode.json' % s) for s in EPS}
        self.src = load(DIR + '/sources.json')['portraits']
        self.files = sorted(f[:-5] for f in os.listdir(os.path.join(ROOT, DIR)) if f.endswith('.webp'))
        self.fig, self.broken = {}, []
        for s in EPS:
            F = self.ep[s].get('figures', {})
            for k, f in F.items():
                self.fig.setdefault(k, f)
                name = re.sub(r'\?.*$', '', f['img']).rsplit('/', 1)[-1][:-5]
                if name not in self.files:
                    self.broken.append('%s: figures.%s 의 그림 없음 %s' % (s, k, f['img']))
            for n, S in enumerate(self.ep[s]['scenes'], 1):
                self.broken += ['%s %d장면: figures 에 없는 인물 %s' % (s, n, k) for k in S.get('figures') or [] if k not in F]
        self.names = [[] for _ in LANGS]
        for k, f in self.fig.items():
            if k in THING:
                continue
            for i in range(5):
                for a in dict.fromkeys([f['n'][i]] + self.alias(k, i)):
                    self.names[i].append((a, k))
        for i, l in enumerate(NOT[0].split('|')):
            self.names[i] += [(a, None) for a in l.split(',') if a]
        for l in self.names:
            l.sort(key=lambda x: -len(x[0]))

    @staticmethod
    def alias(k, i):
        return [a for a in ALIAS.get(k, '||||').split('|')[i].split(',') if a]

    def find(self, s, i=0, who=None):
        """글 s 에 나오는 인물 {이름: 앞뒤 글}. 화면(usn-heritage.js)과 같은 규칙: 긴 이름이 먼저, 낱말 가운데는 아님, 뒤에 다른 대수가 붙으면 다른 사람"""
        used, out = [], {}
        for a, k in self.names[i]:
            if who is not None and k is not None and k not in who:
                continue
            at = s.find(a)
            while at >= 0:
                b = at + len(a)
                if not (i == 0 and re.match('[가-힣]', s[at - 1:at] or ' ') or i == 1 and ((s[at - 1:at] or ' ').isalpha() or (s[b:b + 1] or ' ').isalpha())
                        or re.match(NUM, s[b:b + 6]) or any(at < y and b > x for x, y in used)):
                    used.append((at, b))
                    if k:
                        out.setdefault(k, s[max(0, at - 20):b + 16].replace('\n', ' '))
                at = s.find(a, at + 1)
        return out


NUM = r'^ ?\d+세|^ [IVX]+\b|^\d+世|^[一二三四五六七八九十]+世'


def film(slug):
    if slug == 'roman-empire-3d':
        t = open(os.path.join(ROOT, slug + '.html'), encoding='utf-8').read()
        return json.JSONDecoder().raw_decode(t, t.index('{', t.index('window.__SCENE_TIMELINE||') + 1))[0]
    return load('discovery-timeline-v2.json' if slug == 'discovery-3d' else slug[:-3] + '-timeline.json')


def build():
    P = People()
    scenes, films, events, gaps, drop = {}, {}, {}, [], []
    for s in EPS:                                                       # ① 지도의 학습 카드와 명언 카드
        for n, S in enumerate(P.ep[s]['scenes'], 1):
            have = S.get('figures') or []
            for k in have:
                scenes.setdefault(k, {}).setdefault(s, []).append(n)
            q = S.get('quote') or {}
            for k in (q.get('fig'), q.get('sheet')):
                if k in P.ep[s].get('figures', {}):
                    scenes.setdefault(k, {}).setdefault(s, [])
                    if n not in scenes[k][s]:
                        scenes[k][s].append(n)
                    break
            for k, c in P.find(text(S, ('link', 'i18n', 'figures', 'legend', 'labels'))).items():
                if k not in have and (s, n, k) not in OTHER and (s, n, k) not in MENTION:
                    gaps.append((s, n, k, c))
    for slug in FILMS:                                                  # ② 3D 영상: 장면·박자마다
        L = []
        for a, S in enumerate(film(slug)['scenes']):
            for b, B in enumerate(S['beats']):
                h = P.find(' ¶ '.join([ko(B.get('captions') or ''), ko(B.get('name') or '')]))
                h = [k for k in h if (slug, a + 1, b + 1, k) not in FILM_SKIP]
                if h:
                    L.append([a, b, sorted(h)])
        films[slug] = L
    tx = load('assets/my-timeline/text-ko.json')                        # ③ 연표(내 연표 · 전체 연표 · 지구본 재생). 사건 번호는 One Earth 의 'ev-' + 번호와 같다
    for i, r in tx.items():
        h = [k for k in P.find(' ¶ '.join(r)) if (i, k) not in EV_SKIP]
        if h:
            events[i] = sorted(h, key=lambda k: (r[0].find(P.fig[k]['n'][0].split()[-1]) < 0, list(P.fig).index(k)))
    earth = {}                                                          # ④ One Earth 박물관. 연표에서 온 사건(ev-)은 연표와 같은 사람을 쓴다
    for i, r in load('one-earth/data/text-ko.json').items():
        h = events.get(i[3:], []) if i.startswith('ev-') else [k for k in P.find(' ¶ '.join(r)) if (i, k) not in OE_SKIP]
        if h:
            earth[i] = h
    people = {}
    for k, f in P.fig.items():
        if k in THING:
            continue
        w = [s + '-map' for s in EPS if s in scenes.get(k, {})]
        e = dict(n=f['n'], r=f['r'], k=P.src.get(k, {}).get('kind', 'im'), w=w)
        a = [P.alias(k, i) for i in range(5)]
        if any(a):
            e['a'] = a
        x = {}
        for (s, n, p) in OTHER:
            if p == k and s + '-map' in w:
                x.setdefault(s + '-map', []).append(n)
        if x:
            e['x'] = x
        people[k] = e
    data = dict(_='scripts/build_portraits.py 가 만든다. 손으로 고치지 않는다. people: n 이름 · r 직함과 생몰 · a 본문의 다른 표기 · k 그림 종류(im 상상화, old 옛 초상, own 도안) · w 이름을 누를 수 있는 지도 · x 이름만 같은 장면. '
                'block: 이름이 들어 있지만 그 사람이 아닌 말. films: [장면, 박자, 인물]. events: 연표 사건 번호마다의 인물. earth: One Earth 항목 번호마다의 인물. 글의 차례는 ko, en, ja, zh-TW, zh-CN',
                people=people, block=[[a for a in l.split(',') if a] for l in NOT[0].split('|')], films=films, events=events, earth=earth)
    return P, data, scenes, gaps


def report(P, D, scenes, gaps):
    inv = {}
    for s, L in D['films'].items():
        for a, b, ids in L:
            for k in ids:
                inv.setdefault(k, {}).setdefault(s, set()).add(a + 1)
    evs = {}
    for i, ids in D['events'].items():
        for k in ids:
            evs.setdefault(k, []).append(i)
    title = {s: P.ep[s]['title']['ko'] for s in EPS}
    nm = lambda k: P.fig[k]['n'][0] if k in P.fig else k
    none = [k for k in P.files if k not in scenes]
    who = [k for k in P.files if k not in THING]
    nofilm, noev = [k for k in who if k not in inv], [k for k in who if k not in evs]
    oes = {}
    for i, ids in D['earth'].items():
        for k in ids:
            oes.setdefault(k, []).append(i)
    nooe = [k for k in who if k not in oes]
    quotes = []
    for s in EPS:
        F = P.ep[s].get('figures', {})
        for n, S in enumerate(P.ep[s]['scenes'], 1):
            q = S.get('quote')
            if q and q.get('fig') not in F and q.get('sheet') not in F:
                quotes.append('%s %d장면 · %s' % (title[s], n, q['who']))
    o = ['# 위인 초상화 연결 보고서', '', '`python3 scripts/build_portraits.py`가 만든다. 손으로 고치지 않는다.', '',
         '| 항목 | 수 |', '|---|---|',
         '| 초상화 파일(`assets/portraits/512/*.webp`) | %d |' % len(P.files),
         '| 어느 작품에도 이어지지 않은 초상화 | %d |' % len(none),
         '| 깨진 연결(그림이 없는 인물, 목록에 없는 인물) | %d |' % len(P.broken),
         '| 장면 글에 나오는데 학습 카드에 빠진 인물 | %d |' % len(gaps),
         '| 지도에서 이름을 눌러 초상을 볼 수 있는 인물 | %d |' % len(D['people']),
         '| 3D 영상에 인물 칩이 뜨는 인물 / 박자 | %d / %d |' % (len(inv), sum(len(L) for L in D['films'].values())),
         '| 연표 사건에 초상이 붙는 인물 / 사건 | %d / %d |' % (len(evs), len(D['events'])),
         '| One Earth 카드에 초상이 붙는 인물 / 항목 | %d / %d |' % (len({k for v in D['earth'].values() for k in v}), len(D['earth'])), '',
         '## 1. 어느 작품에도 이어지지 않은 초상화', '', ', '.join('%s(`%s`)' % (nm(k), k) for k in none) or '없음', '',
         '## 2. 자리마다 아직 이어지지 않은 초상화', '',
         '그 자리의 글에 이름이 나오지 않아 붙일 곳이 없는 인물이다. 대본이나 연표 글에 이름이 들어가면 다시 만들 때 저절로 이어진다.', '',
         '- **3D 영상(%d명)**: %s' % (len(nofilm), ', '.join(nm(k) for k in nofilm)),
         '- **연표(%d명)**: %s' % (len(noev), ', '.join(nm(k) for k in noev)),
         '- **One Earth(%d명)**: %s' % (len(nooe), ', '.join(nm(k) for k in nooe)),
         '- **인물이 아닌 도안**: %s' % '; '.join('`%s` %s' % x for x in THING.items()), '',
         '## 3. 초상화가 없는 지도', '', '| 지도 | 학습 카드에 초상이 있는 장면 | 인물 수 |', '|---|---|---|']
    for s in EPS:
        S = P.ep[s]['scenes']
        o.append('| %s | %d / %d | %d |' % (title[s], sum(bool(x.get('figures')) for x in S), len(S), sum(s in v for v in scenes.values())))
    o += ['', '명언 카드에 초상이 없는 사람: ' + ('; '.join(quotes) or '없음'), '',
          '## 4. 일부러 잇지 않은 곳', '', '이름만 같은 다른 사람이거나 호칭이다. 이 장면에서는 이름을 눌러도 초상이 뜨지 않는다.', '']
    o += ['- %s %d장면 · %s: %s' % (title[s], n, nm(k), why) for (s, n, k), why in OTHER.items()]
    o += ['- %s 3D 영상 %d장 %d번째 · %s: %s' % (title[FILMS[s]], a, b, nm(k), why) for (s, a, b, k), why in FILM_SKIP.items()]
    o += ['- One Earth `%s` · %s: %s' % (i, nm(k), why) for (i, k), why in OE_SKIP.items()]
    o += ['- 연표 `%s` · %s: %s' % (i, nm(k), why) for (i, k), why in EV_SKIP.items()]
    o += ['', '같은 사람이지만 그 장면의 때에 움직인 인물이 아니라 학습 카드에는 올리지 않았다. 이름을 누르면 초상은 뜬다.', '']
    o += ['- %s %d장면 · %s: %s' % (title[s], n, nm(k), why) for (s, n, k), why in MENTION.items()]
    o += ['', '## 5. 초상화마다 이어진 곳', '', '| 인물 | 파일 | 지도(장면) | 3D 영상(장) | 연표 사건 | One Earth 항목 |', '|---|---|---|---|---|---|']
    for k in P.files:
        m = ', '.join('%s %s' % (title[s], '·'.join(map(str, sorted(v)))) for s, v in scenes.get(k, {}).items())
        f = ', '.join('%s %s' % (title[FILMS[s]], '·'.join(map(str, sorted(v)))) for s, v in inv.get(k, {}).items())
        o.append('| %s | `%s` | %s | %s | %s | %s |' % (nm(k), k, m or '**없음**', f or '-', len(evs.get(k, [])) or '-', len(oes.get(k, [])) or '-'))
    return '\n'.join(o) + '\n', none


def small(files):
    from PIL import Image
    os.makedirs(os.path.join(ROOT, SMALL), exist_ok=True)
    for k in files:
        a, b = (os.path.join(ROOT, d, k + '.webp') for d in (DIR, SMALL))
        if not os.path.exists(b) or '--render' in sys.argv:
            Image.open(a).convert('RGBA').resize((96, 96), Image.LANCZOS).save(b, quality=82, method=6)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--scan', action='store_true')
    ap.add_argument('--render', action='store_true', help='96px 그림을 모두 다시 만든다')
    a = ap.parse_args()
    P, D, scenes, gaps = build()
    js = json.dumps(D, ensure_ascii=False, separators=(',', ':')) + '\n'
    md, none = report(P, D, scenes, gaps)
    bad = ['깨진 연결: ' + x for x in P.broken] + ['이어지지 않은 초상화: ' + k for k in none] + ['학습 카드에 빠진 인물: %s %d장면 %s | %s' % g for g in gaps]
    if not a.check and not a.scan:
        small(P.files)
        open(os.path.join(ROOT, OUT), 'w', encoding='utf-8').write(js)
        open(os.path.join(ROOT, REPORT), 'w', encoding='utf-8').write(md)
    if not a.scan:
        for p, s in ((OUT, js), (REPORT, md)):
            f = os.path.join(ROOT, p)
            if not os.path.exists(f) or open(f, encoding='utf-8').read() != s:
                bad.append('원본과 다름: %s (python3 scripts/build_portraits.py)' % p)
        bad += ['작은 그림 없음: ' + k for k in P.files if not os.path.exists(os.path.join(ROOT, SMALL, k + '.webp'))]
    print('\n'.join(bad) or '위반 0건')
    print('초상화 %d장 · 이름 팝업 %d명 · 영상 박자 %d곳 · 연표 사건 %d건 · people.json %d바이트' % (len(P.files), len(D['people']), sum(len(x) for x in D['films'].values()), len(D['events']), len(js.encode())))
    sys.exit(1 if bad else 0)
