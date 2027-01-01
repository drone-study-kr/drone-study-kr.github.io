#!/usr/bin/env python3
"""공장 자가 점검
  python3 tools/scene-factory/tests/run_tests.py             검사기: 실패 10종이 모두 막히고 정상 2종이 통과하는지, 규격과 목록이 맞는지 (몇 초)
  python3 tools/scene-factory/tests/run_tests.py --render    정상 2종을 실제로 그려 HTML 과 캡처까지 (약 1분)
  python3 tools/scene-factory/tests/run_tests.py --assets    자산을 하나씩 세워 catalog.jpg 를 만든다 (약 10분)"""
import contextlib, hashlib, io, json, subprocess, sys
from pathlib import Path
H = Path(__file__).resolve().parent; F = H.parent; sys.path.insert(0, str(F)); sys.dont_write_bytecode = True
import build_scene as b
bad = []
def ok(c, s): print(('  ✔ ' if c else '  ✖ ') + s); bad.append(s) if not c else None


def validate():
    print('실패 예시 10종(막혀야 함)')
    for c in json.loads((H / 'cases.json').read_text('utf8')):
        r = subprocess.run([sys.executable, str(F / 'build_scene.py'), '--validate', str(H / 'fail' / c['file'])], capture_output=True, text=True); D, _, E, _, _ = b.load(H / 'fail' / c['file']); got = {e['code'] for e in E}
        ok(r.returncode == 1 and set(c['code']) <= got and all(e['what'] and e['fix'] and e['line'] >= 1 for e in E), f'{c["file"]:<34} {c["why"]} → {len(E)}곳 · {" · ".join(str(e["line"]) + "번째 줄" for e in E[:4])}')
        p = subprocess.run([sys.executable, str(F / 'build_scene.py'), '--preview', str(H / 'fail' / c['file']), '--out', '/tmp/sf-should-not-exist'], capture_output=True, text=True); ok(p.returncode == 1 and not Path('/tmp/sf-should-not-exist').exists(), f'{"":<34} --preview 도 그림을 만들지 않음') if c['file'].startswith(('01', '10')) else None
    print('정상 예시(통과해야 함)')
    for p in sorted((F / 'examples').glob('*.json')): E = b.load(p)[2]; ok(not E, p.name + (' ' + str(E[:2]) if E else ''))
    print('규격과 목록')
    S, C = json.loads(b.SCHEMA.read_text('utf8')), json.loads(b.CAT.read_text('utf8')); ids = S['$defs']['unit']['properties']['id']['enum']; ok(ids == list(C['assets']), f'scene.schema.json 의 자산 ID = catalog.json ({len(ids)}개)')
    w = [i for i, a in C['assets'].items() if a.get('file') and hashlib.sha256((F / 'assets/models' / (a['file'] + '.bin')).read_bytes()).hexdigest() != a['sha256']]; ok(not w, '자산 지문(sha256) 일치' + (' — 다름: ' + str(w) if w else ''))
    M = (F / 'MUSE_PROMPT_TEMPLATE.md').read_text('utf8'); import re
    ok(not [i for i in ids if f'`{i}`' not in M], '설명서에 자산 ID 전부 있음'); ok(not [i for i in re.findall(r'^\| `([a-z0-9-]+)` \|', M, re.M) if i not in ids], '설명서에 없는 자산을 적지 않음')
    for k, n in enumerate(('naval-battle.json', 'desert-caravan.json'), 1): m = M.split(f'[모범 답 {k}]')[1]; d, _ = json.JSONDecoder().raw_decode(m[m.index('{'):]); ok(d == json.loads((F / 'examples' / n).read_text('utf8')), f'설명서의 모범 답 {k} = examples/{n}')
    try:
        import jsonschema; V = jsonschema.Draft202012Validator(S); V.check_schema(S); ok(all(V.is_valid(json.loads(p.read_text('utf8'))) for p in (F / 'examples').glob('*.json')), 'JSON Schema 표준 검사기(jsonschema)에서도 정상 예시 통과')
        ok(all(not V.is_valid(json.loads((H / 'fail' / f).read_text('utf8'))) for f in ('01-unknown-asset.json.txt', '02-bad-coordinate.json.txt', '04-unknown-parameter.json.txt', '05-missing-language.json.txt')), 'JSON Schema 표준 검사기에서도 칸이 틀린 예시 차단')
    except ImportError: print('  · jsonschema 가 없어 표준 검사기 비교는 건너뜀')


def render():
    print('정상 2종 그리기')
    for p in sorted((F / 'examples').glob('*.json')): r = subprocess.run([sys.executable, str(F / 'build_scene.py'), '--preview', str(p)], capture_output=True, text=True); print('   ' + r.stdout.strip().replace('\n', '\n   ')); o = F / 'out' / p.stem; ok(r.returncode == 0 and (o / 'index.html').is_file() and (o / 'cover.jpg').is_file(), p.stem)


def assets():
    from PIL import Image, ImageDraw, ImageFont; from playwright.sync_api import sync_playwright
    A = json.loads(b.CAT.read_text('utf8'))['assets']; cat = dict(assets=A, textures=json.loads(b.CAT.read_text('utf8'))['textures']); cap = {l: '가' if l == 'ko' else 'A' for l in b.LANGS}; T = Path('/tmp/sf-assets'); T.mkdir(exist_ok=True); W, Hh, cols = 480, 270, 5; L = list(A); sheet = Image.new('RGB', (W * cols, (Hh + 30) * -(-len(L) // cols)), (16, 18, 24)); dr = ImageDraw.Draw(sheet); errs = []
    fn = next((f for f in ('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', '/usr/share/fonts/truetype/nanum/NanumGothic.ttf') if Path(f).exists()), None) or subprocess.run(['fc-match', '-f', '%{file}', ':lang=ko'], capture_output=True, text=True).stdout; ft = ImageFont.truetype(fn, 15)
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for k, i in enumerate(L):
            a = A[i]; th = {'space': 'cosmos', 'indoor': 'literature'}.get(a['domain'], 'civilization'); sp = a['speed'][0] or a['speed'][1] * .5; n = min(a['max'], 6 if a['size'][0] < 4 and a.get('rig') not in (None,) or a.get('people') else 1)
            D = dict(theme=th, timeOfDay='day' if a['domain'] not in ('indoor', 'space') else 'night', weather='clear', cameraPreset='night-library' if a['domain'] == 'indoor' else 'documentary', units=[dict(id=i, count=n, at=[0, 0], heading=250, speed=sp, **({'altitude': 60 if a['domain'] == 'air' else 0} if 'altitude' in a else {}))], events=[dict(time=t, duration=d, at=[round(-.94 * sp * (t + 1)), round(-.34 * sp * (t + 1))], fx='none', caption=cap) for t, d in ((0, 3), (3, 6))])
            E = b.Report({}); B, dur = b.check_meaning({**D, 'events': [dict(e, caption={'ko': '시험', 'en': 'Test', 'ja': 'テスト', 'zh-TW': '測試', 'zh-CN': '测试'}) for e in D['events']]}, A, E); pg = br.new_page(viewport={'width': W * 2, 'height': Hh * 2}); pg.set_default_timeout(300000); log = []; pg.on('pageerror', lambda e: log.append(str(e))); pg.on('console', lambda m: log.append(m.text) if m.type == 'error' else None)
            f = T / (i + '.html'); f.write_text(b.build_html(D, cat, B, dur, i), 'utf8'); pg.goto(f.as_uri() + '?shot=1&clean=1&renderer=webgl'); pg.wait_for_function('window.__SF&&(window.__SF.ready||window.__SF.error)'); er = pg.evaluate('window.__SF.error')
            if not er: pg.evaluate("window.__SF.at(4.2);document.querySelector('#sf-cap').style.display='none';document.querySelector('#sf-note').style.display='none'")
            pg.screenshot(path=str(T / 's.png')); pg.close(); f.unlink(); im = Image.open(T / 's.png').convert('RGB').resize((W, Hh), Image.LANCZOS); x, y = k % cols * W, k // cols * (Hh + 30); sheet.paste(im, (x, y)); dr.text((x + 8, y + Hh + 5), f'{i}  {a["ko"].split("(")[0]}', fill=(220, 214, 200), font=ft); m = b.measure(T / 's.png')
            if er or log or E.errors or m['std'] < 4: errs.append((i, er or log[:1] or E.errors or m)); print('  ✖', i, str(errs[-1][1])[:200])
            else: print('  ✔', i)
        br.close()
    sheet.save(F / 'catalog.jpg', quality=84); ok(not errs, f'자산 {len(L)}개를 모두 세워 봄 → catalog.jpg')


def fuzz():
    """예시를 마구 망가뜨려도 검사기가 멈추지 않고 이유를 말하는지"""
    import copy, random; r = random.Random(7); base = [json.loads(p.read_text('utf8')) for p in sorted((F / 'examples').glob('*.json'))]; junk = [None, True, '', 'x', -1, 0, 1e9, 3.5, [], {}, [1], [1, 2, 3], {'a': 1}, '가나다', 'night', [[0, 0]]]; n = crash = passed = 0
    def paths(v, p=()): yield p; yield from (q for k, x in (v.items() if isinstance(v, dict) else enumerate(v) if isinstance(v, list) else ()) for q in paths(x, p + (k,)))
    for i in range(1500):
        d = copy.deepcopy(r.choice(base))
        for _ in range(r.randint(1, 3)):
            p = r.choice([q for q in paths(d) if q]); o = d
            for k in p[:-1]: o = o[k]
            if r.random() < .25 and isinstance(o, dict): del o[p[-1]]
            else: o[p[-1]] = copy.deepcopy(r.choice(junk))
        t = Path('/tmp/sf-fuzz.json'); x = json.dumps(d, ensure_ascii=False); t.write_text(x if r.random() < .8 else x[:r.randint(0, len(x))], 'utf8'); n += 1
        try: E = b.load(t)[2]; passed += not E; io.StringIO(); [b.where_ko(e['path']) for e in E]
        except Exception as e: crash += 1; print('   멈춤:', type(e).__name__, str(e)[:120], x[:0])
    ok(not crash, f'마구잡이 입력 {n}건: 검사기 멈춤 {crash}건 (통과한 것 {passed}건)')


if __name__ == '__main__':
    validate(); fuzz()
    if '--render' in sys.argv: render()
    if '--assets' in sys.argv: assets()
    print('\n통과' if not bad else f'\n실패 {len(bad)}건'); sys.exit(1 if bad else 0)
