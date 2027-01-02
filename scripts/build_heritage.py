#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""유물 팝업(assets/heritage/usn-heritage.js, 규격 S34)의 자료와 도해를 만든다

  python3 scripts/build_heritage.py            assets/heritage/heritage.json 을 다시 만든다
  python3 scripts/build_heritage.py --check    원본과 어긋났는지만 본다(어긋나면 1로 끝난다)
  python3 scripts/build_heritage.py --render   도해 assets/heritage/img/<id>.webp 까지 다시 굽는다(playwright · pillow, 한 장에 약 15초). --only <id>,<id> 로 몇 개만, --draft 는 빠른 초안

글을 여기에 새로 적지 않는다. 이름과 설명은 모두 사람이 확인한 원본에서 읽는다.
  assets/monuments/data/*.json        지도 위의 유적·유물(5개국어 이름 · 한 줄 해설)
  assets/wordbook/maps.json           지도 단어집
  assets/wordbook/<작품>.json         명작관 본문
도해는 저장소의 자체 모형(assets/monuments · assets/fx-modules · assets/relics)과 아래 선 그림의 무늬만 쓴다. 굽는 규격은 assets/heritage/tools/recipe.js. 바깥 사진은 쓰지 않는다.
"""
import argparse, asyncio, glob, io, json, os, re, shutil, subprocess, sys, tarfile, tempfile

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


# 재질 엔진과 근경용 유적 팩은 아직 main 에 없다. 저장소에 있으면 그것을, 없으면 아래 커밋에서 꺼내 쓴다(굽는 동안만, 임시 폴더)
SRC = {'assets/usan-materials': '6b19f0568aaaaf8c2762b911b0eb9c5571da290e',      # feat/usan-pbr-materials · 공용 PBR 재질 v1.0.0
       'assets/monuments/aaa': '3b5a8bc0d4254ce5ab36a938a28b03d29cb37a10'}        # feat/monuments-aaa · 유적 10종 v1.0.0
LIBS = ('fx-modules/landmarks-3d.js', 'monuments/monuments-models.js', 'alexander-fx/alexander-models.js', 'relics/relic-viewer.js')


def sources(tmp):
    """SRC 의 폴더마다 쓸 주소(저장소 뿌리 기준)를 돌려준다"""
    out = {}
    for path, sha in SRC.items():
        if os.path.isdir(os.path.join(ROOT, path)):
            out[path] = path
            continue
        git = ['git', '-C', ROOT]
        if subprocess.run(git + ['cat-file', '-e', sha + '^{commit}'], capture_output=True).returncode:
            subprocess.run(git + ['fetch', '-q', 'origin', sha], check=True)
        tar = subprocess.run(git + ['archive', sha, path], check=True, capture_output=True).stdout
        tarfile.open(fileobj=io.BytesIO(tar)).extractall(tmp, filter='data')
        out[path] = os.path.relpath(os.path.join(tmp, path), ROOT)
    return out


async def render(only, draft=False, out=IMG, masks=None):
    """유물 도해 규격 v2.0. 조명·재질·전시대·액자의 값은 assets/heritage/tools/recipe.js 에만 있다"""
    import base64
    from PIL import Image
    from playwright.async_api import async_playwright
    sys.path.insert(0, os.path.join(ROOT, 'scripts'))
    from usan_qa import serve
    items = build()['items']
    want = sorted({e['img'] for e in items.values()})
    if only:
        want = [k for k in want if k in only.split(',')]
    rel, line = {m['id']: m['relic'] for m in MORE if 'relic' in m}, {m['id']: m['svg'] for m in MORE if 'svg' in m}
    tmp, log = tempfile.mkdtemp(prefix='.heritage-src-', dir=ROOT), {}
    srv = None
    try:
        src = sources(tmp)
        os.makedirs(out, exist_ok=True)
        srv, base = serve(ROOT)
        async with async_playwright() as pw:
            b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], executable_path=os.environ.get('CHROME') or None)
            p = await b.new_page(viewport=dict(width=960, height=600))
            p.set_default_timeout(0)
            bad = []
            p.on('pageerror', lambda e: bad.append(str(e)))
            p.on('console', lambda m: bad.append(m.text) if m.type == 'error' else None)
            await p.goto(base + '/assets/heritage/tools/render.html')
            for f in LIBS:
                await p.add_script_tag(url='%s/assets/%s' % (base, f))
            for f in ('core', 'parts', 'sites-west', 'sites-east', 'sites-world'):
                await p.add_script_tag(url='%s/%s/usn-aaa-%s.js' % (base, src['assets/monuments/aaa'], f))
            await p.evaluate("""async o => { globalThis.HERITAGE_DRAFT = o.draft; window.H = await import(o.js); await H.start(o); }""", dict(js=base + '/assets/heritage/tools/render.js', materials='%s/%s/' % (base, src['assets/usan-materials']), draft=draft))
            for k in want:
                r = await p.evaluate('([k, o]) => H.shoot(k, o)', [k, dict(relic=rel.get(k), svg=svg(line[k]) if k in line else None)])
                if bad or r['info']['err']:
                    raise SystemExit('%s: %s' % (k, bad or r['info']))
                pic = lambda u: Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB').resize((1280, 800), Image.LANCZOS)
                pic(r['url']).save(os.path.join(out, k + '.webp'), quality=86, method=6)
                if masks:
                    os.makedirs(masks, exist_ok=True)
                    pic(r['mask']).convert('L').save(os.path.join(masks, k + '.png'))
                log[k] = r['info']
                print(k, r['info']['src'], r['info']['tris'], flush=True)
            await b.close()
    finally:
        if srv:
            srv.shutdown()
        shutil.rmtree(tmp, ignore_errors=True)
    return log


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--render', action='store_true')
    ap.add_argument('--only', default='')
    ap.add_argument('--draft', action='store_true')
    a = ap.parse_args()
    s = json.dumps(build(), ensure_ascii=False, separators=(',', ':')) + '\n'
    gone = [e['img'] for e in json.loads(s)['items'].values() if not os.path.exists(os.path.join(IMG, e['img'] + '.webp'))]
    if a.check:
        same = os.path.exists(OUT) and open(OUT, encoding='utf-8').read() == s
        print('heritage.json %s · 도해 %s' % ('원본과 같음' if same else '원본과 다름: python3 scripts/build_heritage.py', '모두 있음' if not gone else '없음 ' + ', '.join(gone)))
        sys.exit(0 if same and not gone else 1)
    open(OUT, 'w', encoding='utf-8').write(s)
    print('유물 %d개 · %d바이트' % (len(json.loads(s)['items']), len(s.encode())))
    if a.render:
        asyncio.run(render(a.only, a.draft))
