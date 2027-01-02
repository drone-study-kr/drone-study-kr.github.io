#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""유물 팝업(assets/heritage/usn-heritage.js, 규격 S34)의 자료와 도해를 만든다

  python3 scripts/build_heritage.py            assets/heritage/heritage.json 을 다시 만든다
  python3 scripts/build_heritage.py --check    원본과 어긋났는지만 본다(어긋나면 1로 끝난다)
  python3 scripts/build_heritage.py --render   도해 assets/heritage/img/<id>.webp 까지 다시 굽는다(playwright · pillow). --only <id> 로 하나만

글을 여기에 새로 적지 않는다. 이름과 설명은 모두 사람이 확인한 원본에서 읽는다.
  assets/monuments/data/*.json        지도 위의 유적·유물(5개국어 이름 · 한 줄 해설)
  assets/wordbook/maps.json           지도 단어집
  assets/wordbook/<작품>.json         명작관 본문
  episodes/<편>/episode.json          지도의 장면과 핀 해설
도해는 저장소의 자체 모형(assets/monuments · assets/fx-modules · assets/relics)과 아래 선 그림만 쓴다.
자세한 설명은 assets/heritage/detail-<언어>.json 다섯 개로 나누어 팝업을 처음 열 때 그 언어만 받는다.
실물 사진은 assets/heritage/photos.json 에 적힌 것만 쓴다. 넣는 도구와 라이선스 기준은 scripts/heritage_photos.py 에 있고, 여기 --check 가 함께 본다.
"""
import argparse, asyncio, glob, io, json, math, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/heritage/heritage.json')
IMG = os.path.join(ROOT, 'assets/heritage/img')

# 지도 모형과 같은 것을 가리키는 다른 표기. 본문에 실제로 나오는 말만 적는다(ko, en, ja, zh-TW, zh-CN)
ALIAS = {
    'hammurabi-stele': [['함무라비 법전'], ['Code of Hammurabi'], ['ハンムラビ法典'], ['漢摩拉比法典'], ['汉谟拉比法典']],
    'giza-pyramids': [['대피라미드', '쿠푸 왕의 피라미드'], ['Great Pyramid'], ['大ピラミッド'], ['大金字塔'], ['大金字塔']],
    'caravel': [['카라벨', '캐러벨'], ['caravel', 'Caravel'], ['キャラベル'], ['卡拉維爾'], ['卡拉维尔']],
    'ishtar-gate': [['이슈타르 문'], ['Ishtar Gate'], ['イシュタル門'], ['伊絲塔城門', '伊什塔爾城門', '伊絲塔門'], ['伊什塔尔城门', '伊什塔尔门']],
    'parthenon': [['파르테논'], ['Parthenon'], ['パルテノン'], ['帕德嫩'], ['帕台农', '帕特农']],
    'hagia-sophia': [['하기아 소피아'], ['Hagia Sophia'], ['ハギア・ソフィア'], ['聖索菲亞'], ['圣索菲亚']],
    'florin': [['플로린'], ['florin'], ['フローリン', 'フィオリーノ'], ['弗羅林'], ['弗罗林']],
    'shang-ding': [['청동 정'], ['bronze ding'], ['青銅の鼎'], ['青銅鼎'], ['青铜鼎']],
    'solomon-temple': [['솔로몬 성전'], ["Solomon's Temple", 'Solomon’s Temple'], ['ソロモン神殿'], ['所羅門聖殿'], ['所罗门圣殿']],
    'theodosian-walls': [['테오도시우스 성벽'], ['Theodosian Walls'], ['テオドシウスの城壁'], ['狄奧多西城牆'], ['狄奥多西城墙']],
    'pont-du-gard': [[], [], [], [], []],
}
# 모형 자료에 없는 것: (번호, 원본, 도해). 원본은 maps:<편>:<한국어 표제> 또는 <작품>:<항목 id>
#   names 를 주면 그 이름으로, 없으면 원본의 표제로 부른다. pick 은 설명으로 쓸 본문(d)의 차례, 없으면 한 줄 요약(s)
MORE = [
    dict(id='ziggurat', src='maps:world-civ:지구라트', img='ziggurat-ur', names=['지구라트', 'Ziggurat', 'ジッグラト', '神塔', '塔庙'], alias=[[], ['ziggurat'], [], ['吉古拉特'], ['吉古拉特']]),
    dict(id='cuneiform', src='maps:world-civ:쐐기문자', svg='tablet', alias=[[], ['cuneiform'], [], [], []]),
    dict(id='oracle-bone', src='maps:world-civ:갑골문자', svg='bone', alias=[['갑골문'], ['oracle bone', 'Oracle bone', 'oracle-bone'], [], ['甲骨'], ['甲骨']]),
    dict(id='papyrus', src='maps:world-civ:파피루스', svg='papyrus', alias=[[], ['papyrus'], [], ['莎草紙'], ['莎草纸']]),
    dict(id='dolmen', src='maps:history:고인돌', relic='dolmen', alias=[[], ['dolmen', 'dolmens'], [], [], []]),
    dict(id='bipa-dagger', src='maps:history:비파형 동검', relic='bipa_dagger', alias=[['비파형동검'], [], ['琵琶形銅剣'], [], []]),
    dict(id='gwanggaeto-stele', src='maps:history:광개토대왕릉비', relic='gwanggaeto_stele', alias=[['광개토왕릉비', '광개토대왕비'], [], ['広開土王碑'], [], []]),
    dict(id='jikji', src='earth-time-machine-3d-events:v461', relic='jikji', names=['직지', 'Jikji', '直指', '直指', '直指']),
    dict(id='turtle-ship', src='naval-battles-12-3d:hansando', pick='4. ', relic='geobukseon', names=['거북선', 'Turtle ship', '亀甲船', '龜船', '龟船'], alias=[[], ['turtle ship', 'turtle ships', 'Turtle ships'], [], [], []]),
    dict(id='petra', src='lost-cities-10-3d:s5', pick=0, img='petra', names=['페트라', 'Petra', 'ペトラ', '佩特拉', '佩特拉']),
    dict(id='taj-mahal', src='world-architecture-3d:taj', img='taj-mahal'),
    dict(id='angkor-wat', src='world-architecture-3d:angkor', img='angkor-wat'),
    dict(id='forbidden-city', src='world-architecture-3d:forbidden', img='forbidden-city', alias=[['태화전', '자금성'], ['Forbidden City'], ['太和殿', '紫禁城'], ['太和殿', '紫禁城'], ['太和殿', '紫禁城']]),
    dict(id='geunjeongjeon', src='world-architecture-3d:geunjeong', img='gyeongbokgung', alias=[['근정전', '경복궁'], ['Geunjeongjeon', 'Gyeongbokgung'], ['勤政殿', '景福宮'], ['勤政殿', '景福宮'], ['勤政殿', '景福宫']]),
    dict(id='notre-dame', src='world-architecture-3d:notredame', img='notre-dame', alias=[['노트르담'], ['Notre-Dame'], ['ノートルダム'], ['聖母院'], ['圣母院']]),
]
SAME = {'giza': 'giza-pyramids', 'colosseum': 'colosseum', 'pantheon': 'pantheon', 'parthenon': 'parthenon'}   # 건축물 박물관의 같은 건물: 그 편에서는 박물관의 설명을 쓴다


def load(p):
    return json.load(open(os.path.join(ROOT, p), encoding='utf-8'))


def book(slug):
    d = load('assets/wordbook/%s.json' % slug)
    return d['items'] if isinstance(d, dict) else d


def build():
    out = {}
    for f in sorted(glob.glob(os.path.join(ROOT, 'assets/monuments/data/*.json'))):
        page = os.path.basename(f)[:-5]
        for x in load(os.path.relpath(f, ROOT))['items']:
            e = out.setdefault(x['m'], dict(n=x['n'], t=x['t'], img=x['m'], a=[[], [], [], [], []], w=[]))
            e['w'].append(page)
            for i in range(5):                                   # 편마다 이름이 조금 다르면 둘 다 알아본다
                if x['n'][i] != e['n'][i] and x['n'][i] not in e['a'][i]:
                    e['a'][i].append(x['n'][i])
            if x['t'] != e['t']:
                e.setdefault('p', {})[page] = x['t']
            when = x.get('d') or [('기원전 %d년' % -x['y'], '%d BC' % -x['y'], '紀元前%d年' % -x['y'], '西元前%d年' % -x['y'], '公元前%d年' % -x['y'])[i] if x['y'] < 0 else ('%d년' % x['y'], ('AD %d' if x['y'] < 1000 else '%d') % x['y'], '%d年' % x['y'], '%d年' % x['y'], '%d年' % x['y'])[i] for i in range(5)]
            e.setdefault('y', list(when))
    for k, al in ALIAS.items():
        for i in range(5):
            out[k]['a'][i] += [s for s in al[i] if s not in out[k]['a'][i] and s != out[k]['n'][i]]
    arch = {x['id']: x for x in book('world-architecture-3d')}
    for a, k in SAME.items():
        out[k].setdefault('p', {})['world-architecture-3d'] = [l['s'] for l in arch[a]['l']]
    for m in MORE:
        a = m['src'].split(':')
        if a[0] == 'maps':
            x = next(x for x in load('assets/wordbook/maps.json')['items'] if x['m'] == a[1] and x['t'][0] == a[2])
            n, t, y = x['t'], x['d'], None
        else:
            x = next(x for x in book(a[0]) if x['id'] == a[1])
            n, y = [l['t'] for l in x['l']], [l['y'] for l in x['l']]
            if isinstance(m.get('pick'), str):
                t = [next(p[1] for p in l['d'] if isinstance(p, list) and p[0].startswith(m['pick'])) for l in x['l']]
            else:
                t = [l['d'][m['pick']] if 'pick' in m else l['s'] for l in x['l']]
        e = dict(n=m.get('names') or n, t=t, img=m.get('img') or m['id'], a=m.get('alias') or [[], [], [], [], []], w=[])
        if y and len(set(y)) > 1:
            e['y'] = y
        out[m['id']] = e
    for k, e in out.items():
        assert len(e['n']) == len(e['t']) == 5 and all(e['n']) and all(e['t']), k
        if not any(e['a']):
            del e['a']
        if not e['w']:
            del e['w']
    return dict(_='scripts/build_heritage.py 가 만든다. 손으로 고치지 않는다. n 이름 · a 다른 표기 · y 때 · t 설명 · p 편마다 다른 설명 · w 그 지도에 서 있는 모형 · img 도해. 글의 차례는 ko, en, ja, zh-TW, zh-CN', items=out)


# ── 자세한 설명 ──  새 문장을 적지 않는다. 확인된 본문에서 그대로 옮긴다
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
# 그 유물을 직접 다루는 본문: 번호 -> (단어장 작품, 항목 id)
BODY = {
    'giza-pyramids': [('world-architecture-3d', 'giza')], 'parthenon': [('world-architecture-3d', 'parthenon'), ('earth-time-machine-3d-events', 'v95')],
    'colosseum': [('world-architecture-3d', 'colosseum')], 'pantheon': [('world-architecture-3d', 'pantheon')], 'taj-mahal': [('world-architecture-3d', 'taj')],
    'angkor-wat': [('world-architecture-3d', 'angkor')], 'forbidden-city': [('world-architecture-3d', 'forbidden')], 'geunjeongjeon': [('world-architecture-3d', 'geunjeong')],
    'notre-dame': [('world-architecture-3d', 'notredame'), ('earth-time-machine-3d-events', 'v578')], 'ishtar-gate': [('lost-cities-10-3d', 's3')],
    'petra': [('earth-time-machine-3d-events', 'v205')], 'nao-victoria': [('first-ocean-crossings-3d', 's8')], 'hammurabi-stele': [('earth-time-machine-3d-events', 'v23')],
    'ziggurat': [('earth-time-machine-3d-events', 'v19')], 'ziggurat-ur': [('earth-time-machine-3d-events', 'v19')], 'florin': [('earth-time-machine-3d-events', 'v401')],
    'karakorum': [('earth-time-machine-3d-events', 'v390')], 'theodosian-walls': [('earth-time-machine-3d-events', 'v479')], 'hagia-sophia': [('earth-time-machine-3d-events', 'v289')],
    'terracotta-army': [('earth-time-machine-3d', 'e40')], 'potosi': [('earth-time-machine-3d-events', 'v515')], 'turtle-ship': [('naval-battles-12-3d', 'hansando')],
}
NEAR = 15          # 핀이 유적에서 이 거리(km) 안에 있으면 그 핀의 해설을, 아니면 그 유적이 서 있는 장면의 요약을 쓴다


def squeeze(t):
    return re.sub(r'\W+', '', t)


def body(i, work, key):
    """본문의 문단과 [이름, 값] 표. 이름만 있는 줄(그림의 번호표)과 모형에 대한 안내 문단은 뺀다"""
    l = next(x for x in book(work) if x['id'] == key)['l'][i]
    paras = [x for x in l['d'] if isinstance(x, str)]
    facts = [x for x in l['d'] if isinstance(x, list) and len(x) == 2]
    if work == 'world-architecture-3d':
        paras = paras[:1]                       # 둘째 문단은 그 작품의 모형을 어떻게 만들었는지에 대한 안내다
    if work == 'naval-battles-12-3d':
        facts = facts[:2]                       # 두 편의 지휘관 · 전력 · 손실. 그 뒤는 전투 단계라 유물 설명으로는 길다
    return paras, facts


def episodes():
    out = {}
    for f in sorted(glob.glob(os.path.join(ROOT, 'episodes/*/episode.json'))):
        e = json.load(open(f, encoding='utf-8'))
        out[e['slug']] = e
    return out


def scene(e, n, pin, i):
    """장면 n(0부터)의 글. pin 이 있으면 그 핀, 없으면 장면 요약. 언어마다 같은 자리의 번역을 읽는다"""
    S = e['scenes'][n] if i == 0 else e['i18n'][LANGS[i]]['scenes'][n]
    if pin is None:
        x = dict(h=S['title'], y=S['tagYear'], t=S['lede'])
    else:
        q = S['pins'][pin]
        x = dict(h=q['name'], y=q.get('yearTxt') or q.get('year') or S['tagYear'], t=q.get('lede') or q['exam'])
        if q.get('place'):
            x['o'] = q['place']
    t = e['title']
    return dict(x, w=e['slug'], n=n + 1, k=t[LANGS[i]] if isinstance(t, dict) else t)


def details(items):
    ep, links = episodes(), {}
    for f in sorted(glob.glob(os.path.join(ROOT, 'assets/monuments/data/*.json'))):
        slug = os.path.basename(f)[:-5]
        for m in load(os.path.relpath(f, ROOT))['items']:
            if slug not in ep or 's' not in m:
                continue
            pins = ep[slug]['scenes'][m['s']]['pins']
            far = [math.hypot((p['ll'][0] - m['ll'][0]) * math.cos(math.radians(m['ll'][1])), p['ll'][1] - m['ll'][1]) * 111 for p in pins]
            k = min(range(len(pins)), key=lambda j: far[j]) if pins else None
            links.setdefault(m['m'], []).append((slug, m['s'], k if k is not None and far[k] <= NEAR else None))
    for m in MORE:                               # 단어집에서 온 것은 그 낱말이 나오는 장면
        a = m['src'].split(':')
        if a[0] == 'maps' and a[1] + '-map' in ep:
            x = next(x for x in load('assets/wordbook/maps.json')['items'] if x['m'] == a[1] and x['t'][0] == a[2])
            links.setdefault(m['id'], []).append((a[1] + '-map', x['n'] - 1, None))
    out = []
    for i in range(5):
        D = {}
        for k, e in items.items():
            seen = [squeeze(e['t'][i])]
            d = dict(b=[], f=[], s=[])
            for work, key in BODY.get(k, []):
                paras, facts = body(i, work, key)
                for t in paras:
                    if squeeze(t) not in seen:
                        seen.append(squeeze(t)); d['b'].append(t)
                d['f'] += facts
            for t in (e.get('p') or {}).values():          # 편마다 다르게 적은 한 줄
                if not any(squeeze(t[i]) in s for s in seen):
                    seen.append(squeeze(t[i])); d['b'].append(t[i])
            for l in links.get(k, []):
                x = scene(ep[l[0]], l[1], l[2], i)
                if x not in d['s'] and not any(y['t'] == x['t'] for y in d['s']):
                    d['s'].append(x)
            D[k] = {a: v for a, v in d.items() if v}
        out.append(D)
    for k in items:                                        # 다섯 언어의 짜임이 같아야 한다
        shape = {tuple((a, len(D[k].get(a, []))) for a in 'bfs') for D in out}
        assert len(shape) == 1, '언어마다 글의 수가 다름: %s %s' % (k, shape)
        assert all(x for D in out for a in 'bs' for x in D[k].get(a, [])), k
    return out


def outputs():
    """파일 이름 -> 내용"""
    H = build()
    res = {OUT: H}
    for i, D in enumerate(details(H['items'])):
        res[os.path.join(os.path.dirname(OUT), 'detail-%s.json' % LANGS[i].lower())] = dict(_='scripts/build_heritage.py 가 만든다. 손으로 고치지 않는다. b 문단 · f 표 · s 지도의 장면(w 편 · n 장면 · k 편 이름 · h 제목 · y 때 · o 곳 · t 글)', items=D)
    return res


# ── 모형이 없는 것의 선 그림(직접 그린 도해) ──
def svg(kind):
    w = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" width="960" height="720">']
    if kind == 'tablet':
        w += ['<defs><linearGradient id="c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9b084"/><stop offset=".55" stop-color="#b98a5b"/><stop offset="1" stop-color="#8a603b"/></linearGradient></defs>',
              '<path d="M138 42q102-16 204 2 16 4 18 22 10 112-4 226-3 18-20 21-98 14-194-1-17-3-19-21-12-114-3-228 2-18 18-21z" fill="url(#c)" stroke="#5f4126" stroke-width="3"/>',
              '<g fill="#6b4727">']
        rows = ['LVVLHVLVHV', 'VHLVVLVHLV', 'HVLVHVVLVH', 'VLHVLVVHVL', 'LVHVVLHVLV', 'VVLHVLVVHL', 'HLVVHVLVLV']
        for r, s in enumerate(rows):
            y = 74 + r * 32
            for i, c in enumerate(s):
                x = 150 + i * 19
                if c == 'V':
                    w.append('<path d="M%d %dl10 0-4 8-1 15-1 0-1-15z"/>' % (x, y))
                elif c == 'H':
                    w.append('<path d="M%d %dl0 10 7-4 11-1 0-1-11-1z"/>' % (x - 3, y + 5))
                else:
                    w.append('<path d="M%d %dl-9 9 9 9-2-9z"/>' % (x + 8, y + 1))
        w += ['</g><g stroke="#8c6138" stroke-width="1.4" opacity=".7">'] + ['<path d="M140 %dh200"/>' % (102 + r * 32) for r in range(6)] + ['</g>',
              '<path d="M382 292l44-150 12 4-42 151-12 6z" fill="#c8a75c" stroke="#6d5526" stroke-width="2"/><path d="M394 250l10 3" stroke="#6d5526" stroke-width="2"/>']
    elif kind == 'bone':
        w += ['<defs><radialGradient id="b" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#f3e6c6"/><stop offset=".7" stop-color="#dcc593"/><stop offset="1" stop-color="#b1925b"/></radialGradient></defs>',
              '<path d="M240 24c26 0 44 12 62 30 30 4 52 22 56 48-8 16-10 34-8 52 2 30 2 66-10 94-4 30-30 52-62 62-12 14-26 20-38 20s-26-6-38-20c-32-10-58-32-62-62-12-28-12-64-10-94 2-18 0-36-8-52 4-26 26-44 56-48 18-18 36-30 62-30z" fill="url(#b)" stroke="#7a5d2f" stroke-width="3"/>',
              '<g fill="none" stroke="#a58550" stroke-width="2"><path d="M240 26v302M150 104q90 22 180 0M132 160q108 20 216 0M136 226q104 18 208 0M158 278q82 14 164 0"/></g>',
              '<g fill="none" stroke="#4b3415" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">']
        # 여러 모양을 늘어놓은 무늬. 실제 글자를 옮겨 적은 것이 아니다
        g = ['M0 0v16M-7 5h14', 'M-7 0l7 8 7-8M0 8v9', 'M-6 0h12v14h-12zM-6 7h12', 'M0 0l-7 16M0 0l7 16M-4 10h8', 'M-7 0v16M0 3v13M7 0v16', 'M0 0v17M-7 8l7-5 7 5']
        pts = [(198, 124), (198, 148), (176, 180), (176, 204), (206, 184), (206, 208), (180, 244), (206, 246), (282, 124), (282, 148), (304, 180), (304, 204), (274, 184), (274, 208), (300, 244), (274, 246)]
        w += ['<path transform="translate(%d %d)" d="%s"/>' % (x, y - 6, g[i % 6]) for i, (x, y) in enumerate(pts)] + ['</g><g fill="none" stroke="#7b2f16" stroke-width="2"><path d="M222 76l-4 18 10 6M258 74l6 20-9 7M228 292l-3-16 9-7"/></g>']
    else:
        w += ['<defs><linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ead7a2"/><stop offset="1" stop-color="#cfae6c"/></linearGradient><linearGradient id="r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a58143"/><stop offset=".4" stop-color="#e4cb8c"/><stop offset="1" stop-color="#8d6a33"/></linearGradient></defs>',
              '<path d="M92 84q148-14 296 0v196q-148 14-296 0z" fill="url(#p)" stroke="#8d6a33" stroke-width="2"/>',
              '<g stroke="#b8954f" stroke-width="1" opacity=".55">'] + ['<path d="M92 %dq148 %d 296 0"/>' % (y, -12 + (y - 96) // 9) for y in range(96, 274, 9)] + ['<path d="M%d 80v204"/>' % x for x in range(104, 384, 14)] + ['</g>',
              '<rect x="62" y="68" width="34" height="228" rx="15" fill="url(#r)" stroke="#6e5126" stroke-width="2"/><rect x="384" y="68" width="34" height="228" rx="15" fill="url(#r)" stroke="#6e5126" stroke-width="2"/>',
              '<g fill="none" stroke="#3c2a12" stroke-width="2.6" stroke-linecap="round">']
        for r in range(6):
            x = 364
            while x > 122:
                n = (x * 7 + r * 13) % 5
                w.append('<path d="%s"/>' % ['M%d %dq-6 8-14 2' % (x, 108 + r * 26), 'M%d %dl-9 10' % (x, 102 + r * 26), 'M%d %dq-4-9-10 0t-9 4' % (x, 110 + r * 26), 'M%d %dq-12 2-8 10' % (x, 102 + r * 26), 'M%d %dh-8M%d %dl-5 7' % (x, 104 + r * 26, x - 2, 109 + r * 26)][n])
                x -= 17 + n * 2
        w += ['</g><path d="M238 100h126" stroke="#9b3a1e" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>']
    return ''.join(w) + '</svg>'


async def render(only):
    from PIL import Image
    from playwright.async_api import async_playwright
    sys.path.insert(0, os.path.join(ROOT, 'scripts'))
    from usan_qa import serve
    os.makedirs(IMG, exist_ok=True)
    srv, base = serve(ROOT)

    def save(raw, name, pad=18):
        im = Image.open(io.BytesIO(raw)).convert('RGBA')
        box = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
        im = im.crop(box)
        k = min((640 - pad * 2) / im.width, (480 - pad * 2) / im.height)
        im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
        cv = Image.new('RGBA', (640, 480), (0, 0, 0, 0))
        cv.paste(im, ((640 - im.width) // 2, 480 - pad - im.height if im.height > 260 else (480 - im.height) // 2), im)
        cv.save(os.path.join(IMG, name + '.webp'), quality=82, method=6)

    items = build()['items']
    want = sorted({e['img'] for e in items.values()})
    rel, line = {m['id']: m['relic'] for m in MORE if 'relic' in m}, {m['id']: m['svg'] for m in MORE if 'svg' in m}
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], executable_path=os.environ.get('CHROME') or None)
        p = await (await b.new_context(viewport=dict(width=960, height=720))).new_page()
        await p.goto(base + '/offline.html')
        for f in ('fx-modules/landmarks-3d.js', 'monuments/monuments-models.js', 'alexander-fx/alexander-models.js', 'monuments/monuments-gl.js', 'relics/relic-viewer.js'):
            await p.add_script_tag(url=base + '/assets/' + f)
        import base64
        for k in want:
            if only and k != only:
                continue
            if k in line:
                await p.set_content('<body style="margin:0;background:transparent">' + svg(line[k]) + '</body>')
                save(await p.screenshot(omit_background=True), k)
                await p.goto(base + '/offline.html')
                for f in ('fx-modules/landmarks-3d.js', 'monuments/monuments-models.js', 'alexander-fx/alexander-models.js', 'monuments/monuments-gl.js', 'relics/relic-viewer.js'):
                    await p.add_script_tag(url=base + '/assets/' + f)
            elif k in rel:
                await p.evaluate("""id => { document.body.innerHTML = '<div id="h" style="position:fixed;inset:0"></div>'; window.__v = RelicViewer.mount('#h', id, { mode: 'clean', pins: false, title: false, bg: 'navy', spin: 0 }); return window.__v.ready; }""", rel[k])
                await p.wait_for_timeout(2500)
                im = Image.open(io.BytesIO(await p.screenshot())).convert('RGB')
                z = dict(dolmen=.96, jikji=.96).get(k, .7)          # 가늘거나 작게 서는 유물은 당겨서 자른다
                w, h = im.width * z, im.height * z
                top = (im.height - h) * (.62 if z < .9 else .5)
                im = im.crop((round((im.width - w) / 2), round(top), round((im.width + w) / 2), round(top + h))).resize((640, 480), Image.LANCZOS)
                im.save(os.path.join(IMG, k + '.webp'), quality=82, method=6)
            else:
                url = await p.evaluate("""id => { const G = window.__g || (window.__g = USANNOTE_MONUMENT_GL.create()), s = G.size(id, 0); if (!s) return ''; const c = document.createElement('canvas'), k = 1200 / Math.max(s.w, s.h); c.width = Math.round(s.w * k); c.height = Math.round(s.h * k); G.draw(id, 0, 1, .62, 1.1, 0, c.getContext('2d')); return c.toDataURL('image/png'); }""", k)
                if not url:
                    print('모형 없음', k)
                    continue
                save(base64.b64decode(url.split(',')[1]), k)
        await b.close()
    srv.shutdown()


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--render', action='store_true')
    ap.add_argument('--only', default='')
    a = ap.parse_args()
    files = {f: json.dumps(j, ensure_ascii=False, separators=(',', ':')) + '\n' for f, j in outputs().items()}
    items = json.loads(files[OUT])['items']
    gone = [e['img'] for e in items.values() if not os.path.exists(os.path.join(IMG, e['img'] + '.webp'))]
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import heritage_photos
    bad, n = heritage_photos.verify(ROOT, set(items))
    if a.check:
        diff = [os.path.basename(f) for f, t in files.items() if not os.path.exists(f) or open(f, encoding='utf-8').read() != t]
        print('유물 자료 %s · 도해 %s · 실물 사진 %d장%s' % ('원본과 같음' if not diff else '원본과 다름(%s): python3 scripts/build_heritage.py' % ', '.join(diff), '모두 있음' if not gone else '없음 ' + ', '.join(gone), n, ''.join('\n  사진 ' + b for b in bad)))
        sys.exit(1 if diff or gone or bad else 0)
    for f, t in files.items():
        open(f, 'w', encoding='utf-8').write(t)
    rich = sum(1 for d in json.loads(files[[f for f in files if 'detail-ko' in f][0]])['items'].values() if d)
    print('유물 %d개 · 자세한 설명 %d개 · 사진 %d장 · %s바이트' % (len(items), rich, n, ' + '.join(str(len(t.encode())) for t in files.values())))
    for b in bad:
        print('  사진 ' + b)
    if a.render:
        asyncio.run(render(a.only))
