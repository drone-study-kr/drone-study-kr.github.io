#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""위인 초상화를 지도 · 3D 영상 · 이름 팝업 · 위인 연표에 잇는 자료 assets/people/people.json 을 만든다

  python3 scripts/build_people.py            만든다
  python3 scripts/build_people.py --check    원본과 같은지, 초상화 전수가 이어졌는지, 깨진 링크가 없는지 본다(어긋나면 1)
  python3 scripts/build_people.py --names    이름이 실제 글에 몇 번 나오는지(5개국어)와, 한국어에만 걸리고 다른 언어에는 안 걸리는 것

이름과 직함은 episodes/<편>/episode.json 의 figures, 장면 제목과 연도는 같은 파일의 scenes · i18n, 그림의 종류는 assets/portraits/512/sources.json 에서만 읽는다.
여기에 새 사실을 적지 않는다. 아래 ALIAS 에는 본문에 나오는 다른 표기만, CROSS 에는 다른 편의 본문에 이름이 나오는 사람만 적는다.
"""
import argparse, glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT, PIC = os.path.join(ROOT, 'assets/people/people.json'), os.path.join(ROOT, 'assets/portraits/512')
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
# 편 → (지도 쪽, 3D 영상 쪽, 영상 대본, 영상 번역). 차례는 위인 연표에서 쓰지 않는다
WORKS = {
    'alexander': ('alexander-map', None, None, None),
    'bible': ('bible-map', 'bible-3d', 'bible-timeline.json', 'bible'),
    'crusades': ('crusades-map', 'crusades-3d', 'crusades-timeline.json', 'crusades'),
    'exploration': ('exploration-map', 'discovery-3d', 'discovery-timeline-v2.json', None),
    'history': ('history-map', 'korea-3d', 'korea-timeline.json', 'korea'),
    'money-power': ('money-power-map', 'moneypower-3d', 'moneypower-timeline.json', 'moneypower'),
    'mongol-empire': ('mongol-empire-map', None, None, None),
    'roman-empire': ('roman-empire-map', 'roman-empire-3d', None, 'roman'),
    'world-civ': ('world-civ-map', 'worldciv-3d', 'worldciv-timeline.json', 'worldciv'),
    'ww1': ('ww1-map', 'ww1-3d', 'ww1-timeline.json', 'ww1'),
    'ww2': ('ww2-map', 'ww2-3d', 'ww2-timeline.json', 'ww2'),
}
# 다른 편의 본문에 이름이 나오는 사람: 그 편에서도 이름을 누르면 초상이 뜬다
CROSS = {'mongol-empire': ['baybars', 'kimyunhu'], 'roman-empire': ['mehmed2', 'const11'], 'bible': ['hammurabi', 'pompey'], 'world-civ': ['moses', 'david'], 'money-power': ['diocletian', 'charles5']}
# 본문에 나오는 다른 표기. 차례는 ko, en, ja, zh-TW, zh-CN. 한 칸에 여럿이면 | 로 나눈다. 두 사람에게 걸릴 수 있는 짧은 이름(스키피오, 브루투스, 콘스탄티누스)은 적지 않는다
ALIAS = {
    'odoacer': ['', '', '', '奧多亞克', '奥多亚克'],
    'vercingetorix': ['', '', '', '維欽託利', ''],
    'diocletian': ['', '', '', '戴克裡先', ''],
    'nebuchadnezzar': ['느부갓네살', 'Nebuchadnezzar', 'ネブカドネザル', '尼布甲尼撒', '尼布甲尼撒'],
    'cyrus': ['고레스|키루스 2세|키루스', 'Cyrus', 'キュロス', '居魯士|古列', '居鲁士'],
    'paul': ['', 'Paul', '', '', ''],
    'urban': ['우르바누스', 'Urban II|Urban', 'ウルバヌス', '烏爾班', '乌尔班'],
    'alexios1': ['알렉시오스', 'Alexios I|Alexios', 'アレクシオス', '阿萊克修斯', '阿莱克修斯'],
    'bohemond': ['보에몽|보에몬드', 'Bohemond', 'ボエモン', '博希蒙德', '博希蒙德'],
    'baldwin1': ['보두앵', 'Baldwin', 'ボードゥアン', '鮑德溫', '鲍德温'],
    'bernard': ['베르나르', 'Bernard', 'ベルナルドゥス|ベルナール', '伯納德|伯爾納', '伯纳德|伯尔纳'],
    'richard1': ['리처드', 'Richard', 'リチャード', '理查', '理查'],
    'philip2': ['', 'Philip II', '', '', ''],
    'barbarossa': ['바르바로사', 'Frederick I|Barbarossa', 'バルバロッサ', '巴巴羅薩', '巴巴罗萨'],
    'innocent3': ['인노켄티우스 3세', 'Innocent III', '', '', ''],
    'dandolo': ['단돌로', 'Dandolo', 'ダンドロ', '丹多洛', '丹多洛'],
    'michael8': ['미카엘 8세', 'Michael VIII', 'ミカエル8世', '米海爾八世', '米海尔八世'],
    'baybars': ['', 'Baybars', '', '', ''],
    'khalil': ['칼릴', 'Khalil', 'ハリール', '哈利勒', '哈利勒'],
    'beaujeu': ['기욤 드 보죄', 'Beaujeu', 'ボージュー', '博熱', '博热'],
    'const11': ['', 'Constantine XI', 'コンスタンティヌス11世', '', ''],
    'henry': ['엔히크', 'Prince Henry|Henry the Navigator', 'エンリケ王子|エンリケ', '恩里克', '恩里克'],
    'joao1': ['', 'John I|João I', '', '', ''],
    'dias': ['디아스', 'Dias', 'ディアス', '迪亞士', '迪亚士'],
    'columbus': ['콜럼버스', 'Columbus', 'コロンブス', '哥倫布', '哥伦布'],
    'isabella': ['이사벨', 'Isabella', 'イサベル', '伊莎貝拉', '伊莎贝拉'],
    'fernando': ['페르난도', 'Ferdinand II', 'フェルナンド', '費爾南多', '费尔南多'],
    'alexander6': ['', 'Alexander VI', '', '', ''],
    'joao2': ['', 'John II|João II', '', '', ''],
    'cabral': ['카브랄', 'Cabral', 'カブラル', '卡布拉爾', '卡布拉尔'],
    'gama': ['다 가마|가마', 'da Gama', 'ダ・ガマ|ガマ', '達伽馬|達·伽馬', '达伽马|达·伽马'],
    'manuel1': ['', 'Manuel I', '', '', ''],
    'albuquerque': ['알부케르크', 'Albuquerque', 'アルブケルケ', '阿爾布克爾克', '阿尔布克尔克'],
    'magellan': ['마젤란', 'Magellan', 'マゼラン', '麥哲倫', '麦哲伦'],
    'pigafetta': ['피가페타', 'Pigafetta', 'ピガフェッタ', '皮加費塔', '皮加费塔'],
    'charles5': ['카를로스 1세', 'Charles I of Spain', 'カルロス1世', '卡洛斯一世', '卡洛斯一世'],
    'elcano': ['엘카노', 'Elcano', 'エルカーノ|エルカノ', '埃爾卡諾', '埃尔卡诺'],
    'felipe2': ['펠리페', 'Philip II', 'フェリペ', '菲利普二世', '菲利普二世'],
    'wanli': ['만력제', 'Wanli Emperor|Wanli', '万暦帝', '萬曆帝', '万历帝'],
    'ieyasu': ['이에야스', 'Ieyasu', '家康', '家康', '家康'],
    'legazpi': ['레가스피', 'Legazpi', 'レガスピ', '黎牙實比|雷加斯皮', '黎牙实比|莱加斯皮'],
    'moctezuma': ['목테수마', 'Moctezuma', 'モクテスマ', '蒙特蘇馬', '蒙特苏马'],
    'cortes': ['코르테스', 'Cortés', 'コルテス', '科爾特斯', '科尔特斯'],
    'pizarro': ['피사로', 'Pizarro', 'ピサロ', '皮薩羅', '皮萨罗'],
    'dangun': ['단군', 'Dangun', '檀君', '檀君', '檀君'],
    'hanwudi': ['한무제', 'Emperor Wu', '', '漢武帝', ''],
    'geunchogo': ['근초고', 'Geunchogo', '', '', ''],
    'gogukwon': ['고국원', 'Gogukwon|Gogugwon', '', '', ''],
    'gwanggaeto': ['광개토왕', 'Gwanggaeto', '広開土王', '廣開土王', '广开土王'],
    'jangsu': ['', 'Jangsu', '', '', ''],
    'jinheung': ['', 'Jinheung', '', '', ''],
    'seongwang': ['', 'King Seong', '', '', ''],
    'suyangdi': ['수양제', 'Emperor Yang', '煬帝', '', ''],
    'taizong': ['당태종', 'Emperor Taizong', '', '唐太宗', ''],
    'kimyusin': ['김유신 장군', 'Kim Yusin|Kim Yu-sin', '', '', ''],
    'uija': ['', 'Uija', '', '', ''],
    'munmu': ['', 'Munmu', '', '', ''],
    'daejoyeong': ['', 'Dae Joyeong', '', '', ''],
    'wanggeon': ['왕건', 'Wang Geon', '王建', '王建', '王建'],
    'gangamchan': ['', 'Gang Gamchan', '', '姜邯讚', ''],
    'hyeonjong': ['현종', 'King Hyeonjong|Hyeonjong', '顕宗', '顯宗', '显宗'],
    'kimyunhu': ['', 'Kim Yunhu', '', '', ''],
    'yiseonggye': ['이성계', 'Yi Seong-gye|Yi Seonggye', '李成桂', '李成桂', '李成桂'],
    'sejong': ['세종대왕', 'Sejong the Great|Sejong', '', '', ''],
    'yisunsin': ['', 'Yi Sunsin', '', '', ''],
    'injo': ['', 'Injo', '', '', ''],
    'hongtaiji': ['홍타이지', 'Qing Emperor Taizong', 'ホンタイジ', '皇太極', '皇太极'],
    'daewongun': ['대원군', 'Daewongun', '大院君', '大院君', '大院君'],
    'macarthur': ['맥아더', 'MacArthur', 'マッカーサー', '麥克阿瑟', '麦克阿瑟'],
    'aquinas': ['아퀴나스', 'Aquinas', 'アクィナス', '阿奎那', '阿奎那'],
    'cosimo': ['코시모', 'Cosimo', 'コジモ', '科西莫', '科西莫'],
    'mackay': ['맥케이', 'Mackay', 'マッケイ', '麥凱', '麦凯'],
    'smith': ['스미스', 'Smith', 'スミス', '斯密', '斯密'],
    'fdr': ['루스벨트', 'Roosevelt|FDR', 'ルーズベルト|ローズヴェルト', '羅斯福', '罗斯福'],
    'nixon': ['닉슨', 'Nixon', 'ニクソン', '尼克森', '尼克松'],
    'buffett': ['버핏', 'Buffett', 'バフェット', '巴菲特', '巴菲特'],
    'hannibal': ['한니발', 'Hannibal', 'ハンニバル', '漢尼拔', '汉尼拔'],
    'scipio': ['대 스키피오', '', '大スキピオ', '', ''],
    'aemilianus': ['소 스키피오', '', '小スキピオ', '', ''],
    'caesar': ['카이사르', 'Caesar', 'カエサル', '凱撒', '凯撒|恺撒'],
    'cleopatra': ['클레오파트라', 'Cleopatra', 'クレオパトラ', '克麗奧佩脫拉', '克利奥帕特拉|克娄巴特拉'],
    'antony': ['', 'Antony|Antonius', '', '', ''],
    'shapur1': ['샤푸르', 'Shapur', 'シャープール', '沙普爾', '沙普尔'],
    'theodosius': ['테오도시우스', 'Theodosius', 'テオドシウス', '狄奧多西', '狄奥多西'],
    'alaric': ['알라리쿠스|알라리크', 'Alaric', 'アラリック', '亞拉里克', '亚拉里克'],
    'justinian': ['유스티니아누스', 'Justinian', 'ユスティニアヌス', '查士丁尼', '查士丁尼'],
    'franzf': ['프란츠 페르디난트 대공', 'Archduke Franz Ferdinand', '', '斐迪南大公', '斐迪南大公'],
    'grey': ['그레이', 'Grey', 'グレイ', '格雷', '格雷'],
    'hindenburg': ['힌덴부르크', 'Hindenburg', 'ヒンデンブルク', '興登堡', '兴登堡'],
    'joffre': ['조프르', 'Joffre', 'ジョフル', '霞飛', '霞飞'],
    'cavell': ['캐벌', 'Cavell', 'キャベル', '卡維爾', '卡维尔'],
    'kemal': ['케말', 'Kemal', 'ケマル', '凱末爾', '凯末尔'],
    'petain': ['페탱', 'Pétain', 'ペタン', '貝當', '贝当'],
    'brusilov': ['브루실로프', 'Brusilov', 'ブルシーロフ', '勃魯西洛夫|布魯希洛夫', '勃鲁西洛夫|布鲁西洛夫'],
    'jellicoe': ['젤리코', 'Jellicoe', 'ジェリコー', '傑利科', '杰利科'],
    'scheer': ['라인하르트 셰어 제독', 'Scheer', 'シェア', '舍爾', '舍尔'],
    'lenin': ['레닌', 'Lenin', 'レーニン', '列寧', '列宁'],
    'wilson': ['윌슨', 'Wilson', 'ウィルソン', '威爾遜', '威尔逊'],
    'churchill': ['처칠', 'Churchill', 'チャーチル', '邱吉爾', '丘吉尔'],
    'nimitz': ['니미츠', 'Nimitz', 'ニミッツ', '尼米茲', '尼米兹'],
    'doolittle': ['둘리틀', 'Doolittle', 'ドゥーリトル|ドーリットル', '杜立德|杜立特', '杜立德|杜立特'],
    'chuikov': ['추이코프', 'Chuikov', 'チュイコフ', '崔可夫', '崔可夫'],
    'eisenhower': ['아이젠하워', 'Eisenhower', 'アイゼンハワー', '艾森豪', '艾森豪威尔'],
    'leclerc': ['르클레르', 'Leclerc', 'ルクレール', '勒克萊爾', '勒克莱尔'],
    'truman': ['트루먼', 'Truman', 'トルーマン', '杜魯門', '杜鲁门'],
}

# 이름이 들어 있어도 그 사람이 아닌 말: 같은 이름의 다른 사람, 지명, 법전. 팝업과 네임택이 건너뛴다
NOT = {
    'baldwin1': ['플랑드르의 보두앵', 'Baldwin of Flanders', 'フランドルのボードゥアン', '佛蘭德的鮑德溫', '佛兰德的鲍德温'],
    'magellan': ['마젤란 해협', 'Strait of Magellan|Magellan Strait|Magellan’s Strait', 'マゼラン海峡', '麥哲倫海峽', '麦哲伦海峡'],
    'theodosius': ['테오도시우스 법전', 'Code of Theodosius', 'テオドシウス法典', '狄奧多西法典', '狄奥多西法典'],
}


def load(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f: return json.load(f)


def strs(x):
    if isinstance(x, str): yield x
    elif isinstance(x, dict):
        for v in x.values(): yield from strs(v)
    elif isinstance(x, list):
        for v in x: yield from strs(v)


def alias(k, D=None): return [[x for x in c.split('|') if x] for c in (D or ALIAS)[k]] if k in (D or ALIAS) else [[], [], [], [], []]


def start(y):
    """때를 적은 한국어 글 → 시작하는 해(차례를 세우는 데만 쓴다)"""
    m = re.search(r'(기원전|BC)?\s*(\d+)(?:\s*[~–-]\s*\d+)?(세기)?', y)
    if not m: return 9999
    n = int(m[2]); n = (n if m[1] else n - 1) * 100 if m[3] and n <= 30 else n
    return -n if m[1] else n


def bare(t, y):
    """'1519~1522 마젤란-엘카노 함대': 곁에 적는 때와 같은 해로 시작하는 제목은 해를 되풀이하지 않는다"""
    m = re.match(r'(\d{3,4})(?:\s*[~–-]\s*(\d{2,4}))?(?:년|年)?[,、，:：]?\s*(?=\D)(.+)$', t)
    return m[3] if m and m[1] in y and (not m[2] or m[2] in y) and not t[m.end(1):].startswith(('.', '·')) else t


def build():
    src, P, W = load('assets/portraits/512/sources.json')['portraits'], {}, {}
    for w, (page, film, _, _) in WORKS.items():
        d = load('episodes/%s/episode.json' % w)
        for k, f in (d.get('figures') or {}).items():
            e = P.setdefault(k, dict(n=f['n'], r=f['r'], k=src[k]['kind'], w=[], v=f['img'].split('?v=')[-1]))
            assert e['n'] == f['n'] and e['r'] == f['r'], '%s: 편마다 이름이나 직함이 다름' % k
            e['w'].append(w)
        S = []
        for i, s in enumerate(d['scenes']):
            ids = list(s.get('figures') or [])
            if (s.get('quote') or {}).get('fig') and s['quote']['fig'] not in ids: ids.append(s['quote']['fig'])
            if not ids: continue
            L = [s] + [d['i18n'][l]['scenes'][i] for l in LANGS[1:]]
            Y = [x.get('tagYear') or s['tagYear'] for x in L]
            S.append(dict(s=s.get('no', i + 1), y=Y, t=[bare(x['title'], y) for x, y in zip(L, Y)], f=ids))
        S.sort(key=lambda x: start(x['y'][0]))                                # 연표는 연대순(지도의 장면 차례와 다른 편이 있다)
        W[w] = dict(p=page, **({'v': film} if film else {}), t=[d['title'][l] for l in LANGS], s=S, **({'x': CROSS[w]} if w in CROSS else {}))
    for k, e in P.items():
        a = alias(k)
        if any(a): e['a'] = a
        if k in NOT: e['b'] = alias(k, NOT)
    return dict(_='scripts/build_people.py 가 만든다. 손으로 고치지 않는다. people: n 이름 · r 직함과 때 · a 다른 표기 · b 그 사람이 아닌 말 · k 그림의 종류(im 상상화 · old 옛 초상을 다듬은 것 · own 도안) · w 나오는 편 · v 그림의 ?v=. works: p 지도 · v 3D 영상 · t 제목 · s 장면(s 번호 · y 때 · t 제목 · f 사람) · x 다른 편에서 온 이름. 글의 차례는 ko, en, ja, zh-TW, zh-CN', people=P, works=W)


def texts(w):
    """편의 지도와 영상에 실제로 나오는 글, 언어마다"""
    page, film, tl, tr = WORKS[w]; d = load('episodes/%s/episode.json' % w)
    drop = lambda s: {k: v for k, v in s.items() if k != 'figures'}
    out = {'map': ['\n'.join(strs([drop(s) for s in d['scenes']]))] + ['\n'.join(strs([drop(s) for s in d['i18n'][l]['scenes']])) for l in LANGS[1:]]}
    if film == 'discovery-3d':
        out['film'] = ['\n'.join(strs(load('discovery-timeline-v2%s.json' % x)['scenes'])) for x in ('', '.en', '.ja', '.zh-tw', '.zh-cn')]
    elif film:
        ko = '\n'.join(strs(load(tl)['scenes'])) if tl else re.search(r'<script[^>]*>\s*(window\.__TL|\{"version).*?</script>', open(os.path.join(ROOT, film + '.html'), encoding='utf-8').read(), re.S)
        j = load('assets/i18n/3d/%s.json' % tr)['langs']
        if not isinstance(ko, str): ko = '\n'.join(j['en'])
        out['film'] = [ko] + ['\n'.join(v for k, v in j[l].items() if isinstance(v, str)) for l in LANGS[1:]]
    return out


JOSA, NUM = '은는이가을를의에와과도로만께여였라처부까', re.compile(r'\s?(\d+세|\d+世|[IVX]+(?![A-Za-z])|[一二三四五六七八九十]+世)')


def hits(t, n, i, own):
    """usn-heritage.js 의 edge() · whose() 와 같은 규칙으로 센다. 다른 낱말의 일부(위만조선, 스미스소니언)와 같은 이름의 다른 사람(알렉시오스 4세)은 세지 않는다"""
    c, a = 0, t.find(n)
    while a >= 0:
        b = a + len(n); p, q, m = t[max(0, a - 1):a], t[b:b + 1], NUM.match(t, b)
        ok = not re.match('[가-힣]', p) and (not re.match('[가-힣]', q) or q in JOSA) if i == 0 else not re.match('[A-Za-zÀ-ɏ]', p) and not re.match('[A-Za-zÀ-ɏ]', q) if i == 1 else True
        if m and m.group(1) != own: ok = False
        c += ok; a = t.find(n, b)
    return c


def mask(t, L):
    for x in L: t = t.replace(x, '＿')
    return t


def count(P, W):
    """(편, 사람, 지도|영상) → 언어마다 이름이 나온 수"""
    R = {}
    for w in W:
        T = texts(w)
        for k in [k for k, e in P.items() if w in e['w']] + CROSS.get(w, []):
            e = P[k]
            if 'b' in e: T_ = {m: [mask(t[i], e['b'][i]) for i in range(5)] for m, t in T.items()}
            for m, t in (T_ if 'b' in e else T).items(): R[w, k, m] = [sum(hits(t[i], n, i, (NUM.search(e['n'][i]) or [0, ''])[1]) for n in [e['n'][i]] + (e['a'][i] if 'a' in e else [])) for i in range(5)]
    return R


def problems(d):
    bad, P, W = [], d['people'], d['works']
    files = {os.path.basename(p)[:-5] for p in glob.glob(PIC + '/*.webp')}
    bad += ['초상화 %s: 이어진 곳이 없음' % k for k in sorted(files - set(P))] + ['%s: 초상화 파일 없음' % k for k in sorted(set(P) - files)]
    shown = {k for w in W.values() for s in w['s'] for k in s['f']}
    bad += ['%s: 어느 장면에도 없음(위인 연표에 나오지 않음)' % k for k in sorted(set(P) - shown)] + ['장면의 %s: 자료 없음' % k for k in sorted(shown - set(P))]
    for k, e in P.items():
        for f in 'nr': bad += ['%s.%s: 5개국어 빈칸' % (k, f)] * (len(e[f]) != 5 or not all(e[f]))
    for w, x in W.items():
        bad += ['%s: 쪽 없음 %s' % (w, q) for q in (x['p'], x.get('v')) if q and not os.path.exists(os.path.join(ROOT, q + '.html'))]
        for s in x['s']: bad += ['%s %s장면: 제목이나 연도 빈칸' % (w, s['s'])] * (not all(s['y']) or not all(s['t']))
    for w in WORKS:                                                           # 화면이 부르는 그림 주소
        for k, f in (load('episodes/%s/episode.json' % w).get('figures') or {}).items():
            p = os.path.normpath(os.path.join(ROOT, 'episodes', w, f['img'].split('?')[0]))
            if not os.path.exists(p): bad.append('%s %s: 깨진 링크 %s' % (w, k, f['img']))
    for q in load('assets/quotes.json')['quotes']:
        if q['portrait_path'] and not os.path.exists(os.path.join(ROOT, q['portrait_path'])): bad.append('명언 %s: 깨진 링크' % q['id'])
    return bad


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--check', action='store_true'); ap.add_argument('--names', action='store_true'); a = ap.parse_args()
    d = build(); s = json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n'
    if a.names:
        R = count(d['people'], d['works'])
        for (w, k, m), c in R.items():
            if c[0] and not all(c): print('빠진 표기', w, k, m, d['people'][k]['n'], c)
        for m in ('map', 'film'):
            on = {k for (w, k, q), c in R.items() if q == m and c[0]}; print('이름이 글에 나오는 사람 · %s %d / %d' % (m, len(on), len(d['people'])), '없음:', ' '.join(k for k in d['people'] if k not in on))
        sys.exit()
    bad = problems(d)
    if a.check:
        if not os.path.exists(OUT) or open(OUT, encoding='utf-8').read() != s: bad.append('people.json 이 원본과 다름: python3 scripts/build_people.py')
    else:
        with open(OUT, 'w', encoding='utf-8') as f: f.write(s)
    print('위인 %d명 · 편 %d · 장면 %d · 깨진 링크와 빈칸 %d건' % (len(d['people']), len(d['works']), sum(len(w['s']) for w in d['works'].values()), len(bad)), *bad, sep='\n  ' if bad else ' ')
    sys.exit(bool(bad))
