#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""탈점토·모자이크 검수 게이트 (W03)

작품마다 여러 장면을 1440×900 으로 열어 재질과 화면 질감을 재고 clay_score(0~100, 높을수록 좋음)를 낸다.
70점 미만이거나, 70점이 안 되는 장면이 2개 이상이거나, 아래 하한선을 하나라도 어기면 BLOCK 이고 종료 코드가 1이다.
전편 자동 QA(scripts/usan_qa.py)의 W03 도 이 파일의 같은 계산을 쓴다. 점토 계산을 다른 곳에 따로 만들지 않는다.

  재질 30    조명을 계산하는 면 가운데 결·노멀·반사까지 있는 면의 비율 (MeshBasic 0 · MeshLambert 0.25)
  텍스처 10  가장 큰 그림 2048px 이상이 만점, 1024px 미만은 크게 깎음
  도형 10    무늬 없는 기본 도형 뭉치와 2D 스티커(SpriteMaterial)가 적을수록 높음
  결 15      Laplacian 과 16px 칸 안의 무늬 (대항해시대 대비)
  평면 5     밝은데 무늬가 전혀 없는 칸
  과채도 8   무늬 없이 쨍한 원색으로 칠한 칸
  모자이크 12  2·4·8px 격자마다 되풀이되는 계단
  명암 10    다크 아틀라스의 어두운 면 비율

하한선(대항해시대 exploration-map.html 실측값에서 정함): FLOOR 참고. 대항해시대가 통과하지 못하면 검사기를 믿을 수 없다고 보고 멈춘다.

쓰는 법
  python3 scripts/anti_clay_qa.py                  저장소 파일 전체 (지도 9 · 명작관 · 스페셜 · 한능검 허브)
  python3 scripts/anti_clay_qa.py --only lost      이름에 lost 가 든 편만 (쉼표로 여러 개)
  python3 scripts/anti_clay_qa.py --base https://usannote.com   라이브
  python3 scripts/anti_clay_qa.py --selftest       일부러 만든 점토·모자이크를 잡는지 확인
  python3 scripts/anti_clay_qa.py --check A B      커밋 A→B 에서 바뀐 작품이 통과 기록을 갖고 있는지 확인(pre-push 가 부른다)

통과 기록은 scripts/anti_clay_scores.json. 페이지 내용이 바뀌면(?v= 값만 바뀐 것은 제외) 다시 검사해야 한다.
필요한 것: playwright(크롬), pillow, numpy
"""
import argparse, asyncio, glob, hashlib, io, json, os, re, statistics, subprocess, sys, time
from datetime import datetime

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SCORES = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'anti_clay_scores.json')
CODE, REF_PAGE, PASS = 'W03', 'exploration-map.html', 70
VIEW = (1440, 900)
REF = dict(rel=18.7, lap=1580)        # 대항해시대 5장면 가운데값
WEIGHT = dict(재질=30, 텍스처=10, 도형=10, 결=15, 평면=5, 과채도=8, 모자이크=12, 명암=10)
# 하나라도 어기면 점수와 상관없이 BLOCK
FLOOR = dict(mosaic=1.5,              # 격자 계단: 대항해시대 1.01, 이 값부터는 눈으로도 톱니가 보인다
             tex=1024,                # 그림 텍스처를 쓰는데 가장 큰 것이 이보다 작음
             flat_mat=.60,            # 조명 받는 면 가운데 Lambert·Basic 비율
             bright=.25)              # 어두운 면이 이보다 적으면서 재질 점수도 절반 아래

EXTRA = ['korea-3d-hub.html', 'ww2-3d.html']         # usan_qa.discover() 목록에 없는 3D 쪽
# 주소로 장면을 고르는 방식이 다른 편. 나머지는 ?t=초 (엔진이 알려 주는 전체 길이의 비율)
SCENES = {
    'museum/silkroad-trade-3d.html': ['', '&scene=1', '&scene=4', '&scene=7', '&ground=desert', '&ground=changan', '&ground=samarkand'],   # 뒤의 셋은 지상 무대
    'museum/naval-battles-12-3d.html': ['', '&t=30', '&battle=trafalgar&t=20', '&battle=midway&t=20'],
    'museum/world-architecture-3d.html': ['', '&t=8', '&t=20', '&t=32', '&t=44'],
    'specials/stardust-3d.html': [''],
    # 2차 세계대전 3D: 울트라 명장면 4곳(장면마다 한두 컷)과 부대 마커가 보이는 지구본 2곳
    'ww2-3d.html': [''] + ['&gfx=ultra&war=full&t=%s' % t for t in (84, 295.5, 299.5, 335.3, 431.5, 436.5)] + ['&gfx=std&t=222', '&gfx=std&t=394'],
    'specials/mountaineering-3d.html': ['', '&t=14', '&t=42', '&t=70', '&t=79', '&t=92', '&t=116', '&fpv=1&t=13', '&fpv=1&t=36'],
    'korea-3d-hub.html': ['', '&era=4', '&era=9', '&era=15'],
}
FRACTIONS = (.1, .24, .4, .56, .72, .88)
MORE = {'museum/cosmic-zoom.html': (.06, .15, .24, .27, .34, .4, .56, .8)}   # 장면마다 재질이 크게 다른 편은 더 촘촘히 본다

PROBE = """() => { const w = window, f = v => typeof v === 'function' ? v() : v;
  return +f((w.__S || {}).total) || +f((w.GTM || {}).duration) || +f((w.IMPACT || {}).duration) || +f((w.INVENT100 || {}).total) || +f((w.COSMIC || {}).duration)
    || +f((w.NAUTILUS || w.COMEDY || w.XIYOUJI || w.CHIBI || {}).duration) || (w.ROME && ROME.SCENES ? -ROME.SCENES.length : 0); }"""


# ────────────────────────────── 화면 ──────────────────────────────
def grid_step(L):
    """2·4·8px 격자마다 단차가 몰리는 정도. 매끄러운 화면은 1.0, 블록·모자이크·낮은 해상도 음영은 1.5 이상"""
    import numpy as np
    lit, best = L > 26, 1.0
    for A, M in ((L, lit), (L.T, lit.T)):
        ok = M[:, 1:] & M[:, :-1]
        d = np.minimum(np.abs(np.diff(A, axis=1)), 60) * ok
        for k in (2, 4, 8):
            c = np.array([d[:, p::k].sum() / max(1, ok[:, p::k].sum()) for p in range(k)])
            i = c.argmax()
            best = max(best, float(c[i] / (np.delete(c, i).mean() + .05)))
    return best


def frame_metrics(im):
    import numpy as np
    a = np.asarray(im.convert('RGB'), dtype=float)
    L = a @ [.299, .587, .114]
    k = 16
    H, W = L.shape[0] // k * k, L.shape[1] // k * k
    cell = lambda x: x[:H, :W].reshape(H // k, k, W // k, k).swapaxes(1, 2)
    B = cell(L)
    m = B.mean((2, 3))
    y, x = np.mgrid[0:k, 0:k] - (k - 1) / 2.0                 # 완만한 음영은 빼고 남는 무늬만 본다
    q = float((x * x).sum())
    r = (B - m[..., None, None] - ((B * x).sum((2, 3)) / q)[..., None, None] * x - ((B * y).sum((2, 3)) / q)[..., None, None] * y).std((2, 3))
    on = m > 26
    n = max(1, int(on.sum()))
    mx, mn = a.max(2), a.min(2)
    sat, val = cell((mx - mn) / np.maximum(mx, 1)).mean((2, 3)), cell(mx).mean((2, 3))
    lap = 4 * L[1:-1, 1:-1] - L[:-2, 1:-1] - L[2:, 1:-1] - L[1:-1, :-2] - L[1:-1, 2:]
    lit = L[1:-1, 1:-1] > 26
    return dict(on=float(on.mean()), rel=float((r[on] / np.maximum(m[on], 30)).mean() * 100) if on.any() else 0.0,
                lap=float((lap[lit] ** 2).mean()) if lit.any() else 0.0,
                flat=float(((r < 1.5) & on).sum() / n), color=float(((r / np.maximum(m, 30) < .03) & on & (sat > .6) & (val > 90)).mean()),
                mosaic=grid_step(L), dark=float((L < 60).mean()))


# ────────────────────────────── 재질 ──────────────────────────────
def material_metrics(gl):
    """usan_qa.GL_HOOK 이 모은 실제 드로우콜로 재질을 본다. 압축된 코드에서도 정확하다"""
    good = lit_w = weak = prim = n_lit = spr = drawn = 0.0
    proc = False
    for p in (gl or {}).get('pr') or []:
        t, f, s = p['type'], set(p['f']), p['s']
        if re.search(r'Depth|Distance|Line', t):
            continue
        if t == 'SpriteMaterial':
            spr += p['n']; drawn += p['n']
            continue
        big = [(int(c), n) for c, n in p['c'].items() if int(c) > 6]   # 6 = 화면 덮는 사각형(후처리)
        n = sum(v for _, v in big)
        if not n:
            continue
        drawn += n
        w = sum(v * c for c, v in big) ** .5
        if re.match(r'Mesh(Standard|Physical)', t):
            q = .55 + .15 * ('ENVMAP' in f) + .15 * bool(f & {'NORMALMAP', 'BUMPMAP'} or s['patch']) + .15 * ('MAP' in f or s['patch'])
        elif re.match(r'Mesh(Phong|Toon|Matcap)', t):
            q = .45
        elif t == 'MeshLambertMaterial':
            q = .25 + .15 * ('NORMALMAP' in f or 'BUMPMAP' in f)
        elif t == 'MeshBasicMaterial':
            q = 0
        elif s['lit']:                                        # 직접 만든 셰이더
            q = .4 + .25 * (s['noise'] or s['tex'] > 1) + .2 * s['drv'] + .15 * s['spec']
            proc = proc or s['noise']
        else:
            continue                                          # 빛줄기·구름·후처리는 점수에 넣지 않는다
        good += q * w; lit_w += w; n_lit += n
        if t in ('MeshLambertMaterial', 'MeshBasicMaterial'):
            weak += w
            if 'MAP' not in f:
                prim += sum(v for c, v in big if c <= 400)
    tex = [t for t in (gl or {}).get('tex') or [] if max(t['w'], t['h']) >= 64]
    return dict(gl=bool((gl or {}).get('pr')), mat=good / lit_w if lit_w else None, weak=weak / lit_w if lit_w else 0.0, prim=prim / n_lit if n_lit else 0.0,
                sprite=spr / drawn if drawn else 0.0, tex=max([max(t['w'], t['h']) for t in tex] or [0]), proc=proc,
                small=sorted({'%d×%d' % (t['w'], t['h']) for t in tex if t['src'] in ('HTMLImageElement', 'ImageBitmap') and 128 <= t['w'] < 1024 and abs(t['w'] / max(1, t['h']) - 2) < .03}),
                near=sorted({'%d×%d' % (t['w'], t['h']) for t in tex if t['near']}))


# ────────────────────────────── 점수 ──────────────────────────────
def score_scene(fm, mm):
    c = lambda v: max(0.0, min(1.0, v))
    m = .8 if mm['mat'] is None else mm['mat']                 # 조명 받는 면이 없는 장면(별·빛만)은 가운데 값
    tx = mm['tex']
    t = 1.0 if tx >= 2048 else .7 if tx >= 1024 else .8 if mm['proc'] or not tx else .3
    if mm['near']:
        t -= .3
    p = dict(재질=30 * m, 텍스처=10 * c(t), 도형=10 * c(1 - mm['prim'] - 2 * mm['sprite']),
             결=15 * c(.5 * fm['rel'] / (.6 * REF['rel']) + .5 * (fm['lap'] / (.35 * REF['lap'])) ** .5), 평면=5 * c(1 - (fm['flat'] - .55) / .4),
             과채도=8 * c(1 - (fm['color'] - .10) / .35), 모자이크=12 * c(1 - (fm['mosaic'] - 1.15) / .5), 명암=10 * c((fm['dark'] - .10) / .40))
    return sum(p.values()), p


def judge(scenes):
    """[(화면 값, 재질 값)] → 작품 판정. 장면 점수의 평균과 가장 나쁜 장면을 3:1 로 섞는다"""
    if not scenes:
        return dict(verdict='확인 불가', score=None, why=['캡처한 장면이 없거나 모두 검은 화면'], parts={}, m={})
    S = [score_scene(f, m) for f, m in scenes]
    tot = [s for s, _ in S]
    score = round(.75 * statistics.mean(tot) + .25 * min(tot))
    med = lambda k, j: statistics.median([x[j][k] for x in scenes if x[j][k] is not None] or [0])
    v = dict({k: med(k, 0) for k in ('rel', 'lap', 'flat', 'color', 'mosaic', 'dark')}, mat=med('mat', 1), weak=statistics.mean(m['weak'] for _, m in scenes),
             tex=max(m['tex'] for _, m in scenes), near=sorted({n for _, m in scenes for n in m['near']}), small=sorted({n for _, m in scenes for n in m['small']}), prim=statistics.mean(m['prim'] for _, m in scenes))
    why = []
    if v['mosaic'] >= FLOOR['mosaic']:
        why.append('격자 계단 %.2f배 (대항해시대 1.01배, 한도 %.1f배)' % (v['mosaic'], FLOOR['mosaic'])
                   + (' · NearestFilter 텍스처 %s' % ', '.join(v['near']) if v['near'] else ''))
    if 0 < v['tex'] < FLOOR['tex'] and v['mat'] and not any(m['proc'] for _, m in scenes):   # 빛·입자만 그리는 편은 그림 크기를 보지 않는다
        why.append('가장 큰 텍스처가 %dpx' % v['tex'])
    if v['weak'] > FLOOR['flat_mat']:
        why.append('질감 없는 재질(Lambert·Basic) %d%%' % (100 * v['weak']))
    if v['dark'] < FLOOR['bright'] and v['mat'] < .5:
        why.append('어두운 면 %d%%뿐이고 재질 점수 %.2f (대항해시대 95%%)' % (100 * v['dark'], v['mat']))
    low = [round(x) for x in tot if x < PASS]
    if len(low) >= 2:                                         # 평균에 가려진 점토 장면
        why.append('%d장면이 70점 미만: %s' % (len(low), ', '.join(map(str, low))))
    if why:
        score = min(score, PASS - 1)                          # 하한선을 어기면 70점을 넘을 수 없다
    elif score < PASS:
        low = sorted((sum(p[k] for _, p in S) / len(S) / w, k) for k, w in WEIGHT.items())[:3]
        why.append('점수 %d < %d · 낮은 항목: %s' % (score, PASS, ', '.join('%s %d%%' % (k, 100 * x) for x, k in low)))
    return dict(verdict='BLOCK' if why else 'PASS', score=score, why=why, scenes=[round(x) for x in tot],
                parts={k: round(statistics.mean(p[k] for _, p in S), 1) for k in S[0][1]},
                m={k: round(x, 3) if isinstance(x, float) else x for k, x in v.items()})


# ────────────────────────────── 캡처 ──────────────────────────────
async def shoot(b, base, path, q, hook, wait):
    from PIL import Image
    c = await b.new_context(viewport=dict(width=VIEW[0], height=VIEW[1]), locale='ko-KR', device_scale_factor=1)
    try:
        await c.add_init_script(hook)
        p = await c.new_page()
        await p.goto('%s/%s?clean=1%s' % (base, path, q), wait_until='load', timeout=120000)
        await p.wait_for_function("!document.getElementById('usLoader') && !document.documentElement.classList.contains('us-boot')", timeout=wait * 1000)
        await p.wait_for_function("!document.querySelector('script[src*=\"war-film.js\"]') || window.__READY && !(window.__WAR && window.__WAR.pending)", timeout=wait * 1000)   # 명장면을 세우는 동안에는 기다린다
        if 'war=full' in q and not await p.evaluate("t => !!window.__WAR && __WAR.ready_kind !== '' && __WAR.alpha(t) > 0", float(re.search(r'[&?]t=([\d.]+)', q).group(1))):   # 명장면 대신 옛 지도를 재고 통과시키지 않는다
            raise RuntimeError('명장면이 서지 않음: ' + q)
        t0, im, fm = time.time(), None, None
        while True:                                           # 어두운 첫 화면·자체 로딩이 걷힐 때까지
            await p.wait_for_timeout(2600)
            await p.evaluate('() => { window.__qaHold = true; }')
            im = Image.open(io.BytesIO(await p.screenshot(timeout=100000))).convert('RGB')
            fm = frame_metrics(im)
            if fm['on'] > .06 or time.time() - t0 > 30:
                break
            await p.evaluate('() => window.__qaGo && window.__qaGo()')
        gl = await p.evaluate('() => window.__usanQA && { pr: Object.values(__usanQA.pr), tex: __usanQA.tex.filter(t => t.src).slice(0, 400) }')
        return im, fm, material_metrics(gl), float(await p.evaluate(PROBE) or 0)
    finally:
        await c.close()


async def scan_page(pw, base, path, chrome=None, scenes=6, wait=150, shots=None, limit=900):
    """작품 하나를 여러 장면으로 재고 판정을 돌려준다. 3D 가 없는 쪽이면 None"""
    import usan_qa as Q
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage'],
                                 executable_path=chrome or None)
    got, err, t0 = [], [], time.time()
    try:
        im, fm, mm, d = await shoot(b, base, path, '', Q.GL_HOOK, wait)
        if not mm['gl']:
            return None
        got.append((im, fm, mm))
        if path in SCENES:
            qs = SCENES[path][1:]
        elif d < 0:                                           # 지도: 장면 번호
            qs = ['&scene=%d' % n for n in sorted({max(1, round(-d * x)) for x in FRACTIONS})]
        else:
            qs = ['&autoplay=0&t=%.1f' % (d * x) for x in MORE.get(path, FRACTIONS)] if d else []
        n = len(qs) if path in MORE else min(len(qs), max(0, scenes - 1))                  # 장면 수를 줄일 때는 앞뒤로 고르게 고른다
        for q in [qs[int(i * len(qs) / n)] for i in range(n)]:
            if time.time() - t0 > limit:
                break
            try:
                got.append((await shoot(b, base, path, q, Q.GL_HOOK, wait))[:3])
            except Exception as e:
                err.append('%s: %s' % (q, str(e)[:120]))
    finally:
        await b.close()
    if shots:
        os.makedirs(shots, exist_ok=True)
        for i, (im, _, _) in enumerate(got):
            im.save(os.path.join(shots, '%s_%d.jpg' % (os.path.basename(path)[:-5], i)), quality=88)
    seen = [(f, m) for _, f, m in got if f['on'] > .06]       # 암전 장면은 판정에 넣지 않는다
    r = judge(seen)
    r.update(n=len(seen), dark=len(got) - len(seen), err=err)
    if seen and len(seen) < min(2, len(got)):
        r.update(verdict='확인 불가', why=['밝은 장면이 %d개뿐이라 판정하지 않음' % len(seen)] + r['why'])
    r['shot'] = max(got, key=lambda x: x[1]['on'])[0] if got else None
    return r


def line(path, r):
    s = '%-9s %3s점  %s' % (r['verdict'], '-' if r['score'] is None else r['score'], path)
    return s + ''.join('\n            └ ' + w for w in r['why'])


def add_row(R, tag, r, shot):
    """usan_qa 리포트의 W03 한 줄"""
    if r['verdict'] == 'PASS':
        R.add('화질', 'green', tag, 'W03 탈점토 %d점 통과' % r['score'], ' · '.join('%s %s' % x for x in r['parts'].items()), shot=shot)
    else:
        R.add('화질', 'red' if r['verdict'] == 'BLOCK' else 'yellow', tag, 'W03 탈점토 %s%s' % (r['verdict'], '' if r['score'] is None else ' (%d점)' % r['score']),
              ' · '.join('%s %s' % x for x in r['parts'].items()), r['why'] + r.get('err', []), shot=shot)


# ────────────────────────────── 통과 기록 ──────────────────────────────
def page_hash(b):
    return hashlib.sha256(re.sub(rb'\?v=[\w.\-]+', b'', b)).hexdigest()[:16]


def load_scores():
    try:
        return json.load(open(SCORES, encoding='utf-8'))
    except OSError:
        return {}


def is_work(f):
    return f in EXTRA or bool(re.fullmatch(r'[\w\-]+-map\.html|museum/[\w\-]+\.html|specials/[\w\-]+-3d\.html', f))


def check(a, b):
    g = lambda *x: subprocess.run(['git', '-c', 'core.quotepath=false', *x], capture_output=True, cwd=ROOT).stdout
    rec = json.loads(g('show', '%s:scripts/anti_clay_scores.json' % b) or b'{}')
    bad = []
    for f in g('diff', '--name-only', '--diff-filter=d', a, b).decode().split('\n'):
        if not is_work(f):
            continue
        h, old = page_hash(g('show', '%s:%s' % (b, f))), g('show', '%s:%s' % (a, f))
        if old and page_hash(old) == h:
            continue
        r = rec.get(f, {})
        if r.get('hash') != h or r.get('verdict') != 'PASS':
            bad.append('%s: %s' % (f, 'BLOCK %s점' % r.get('score') if r.get('hash') == h else '바뀐 뒤 검사한 기록이 없음'))
    if bad:
        print('\n[W03 탈점토 게이트] 푸시를 멈췄습니다\n  ' + '\n  '.join(bad) + '\n  python3 scripts/anti_clay_qa.py --only 이름  을 돌려 통과한 뒤 scripts/anti_clay_scores.json 을 함께 커밋하세요')
        return 1
    return 0


# ────────────────────────────── 실행 ──────────────────────────────
async def scan_all(args, base, paths):
    from playwright.async_api import async_playwright
    out, sem = {}, asyncio.Semaphore(args.workers)
    async with async_playwright() as pw:
        async def job(f):
            async with sem:
                for k in range(2):
                    try:
                        out[f] = await scan_page(pw, base, f, args.chrome, args.scenes, shots=args.shots)
                        break
                    except Exception as e:
                        out[f] = dict(verdict='확인 불가', score=None, why=['%s: %s' % (type(e).__name__, str(e)[:200])], parts={}, m={})
                if out[f]:
                    print(line(f, out[f]), flush=True)
        await asyncio.gather(*[job(f) for f in paths])
    return {k: v for k, v in out.items() if v}


def main():
    a = argparse.ArgumentParser(description='탈점토·모자이크 검수 게이트 (W03)')
    a.add_argument('--base', default='', help='비우면 저장소 파일을 로컬 서버로 띄워 검사')
    a.add_argument('--only', default='')
    a.add_argument('--scenes', type=int, default=7)
    a.add_argument('--workers', type=int, default=2)
    a.add_argument('--chrome', default=os.environ.get('USAN_QA_CHROME', ''))
    a.add_argument('--shots', default='', help='장면 캡처를 저장할 폴더')
    a.add_argument('--selftest', action='store_true')
    a.add_argument('--check', nargs=2, metavar=('A', 'B'))
    args = a.parse_args()
    if args.check:
        sys.exit(check(*args.check))
    if args.selftest:
        bad = selftest()
        sys.exit('자가 점검 실패: ' + ', '.join(bad) if bad else print('자가 점검 통과'))
    import usan_qa as Q
    only = [x for x in args.only.split(',') if x]
    paths = [p['path'] for p in Q.discover(ROOT, 'all', '') if p['kind'] != 'main'] + [f for f in EXTRA if os.path.exists(os.path.join(ROOT, f))]
    paths = [f for f in paths if not only or any(o in f for o in only)]
    if not paths:
        sys.exit('검사할 작품이 없습니다')
    base = args.base.rstrip('/')
    if not base:
        _, base = Q.serve(os.path.abspath(ROOT))
    res = asyncio.run(scan_all(args, base, paths))
    if REF_PAGE in res and res[REF_PAGE]['verdict'] != 'PASS':
        sys.exit('기준 작품(%s)이 통과하지 못했습니다. 검사 환경이나 기준값을 먼저 확인하세요.' % REF_PAGE)
    if not args.base:                                         # 라이브 검사는 기록하지 않는다
        rec = load_scores()
        for f, r in res.items():
            rec[f] = dict(verdict=r['verdict'], score=r['score'], hash=page_hash(open(os.path.join(ROOT, f), 'rb').read()),
                          date=datetime.now(Q.KST).strftime('%Y-%m-%d'), scenes=r.get('scenes', []), why=r['why'])
        rec = {f: rec[f] for f in sorted(rec) if os.path.exists(os.path.join(ROOT, f))}
        json.dump(rec, open(SCORES, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    n = lambda v: sum(r['verdict'] == v for r in res.values())
    print('PASS %d · BLOCK %d · 확인 불가 %d' % (n('PASS'), n('BLOCK'), n('확인 불가')))
    sys.exit(0 if n('PASS') == len(res) else 1)


def selftest():
    """점토 공·모자이크·원색 판은 막고, 어둡고 결이 있는 화면은 통과하는지"""
    import numpy as np
    from PIL import Image
    rng = np.random.default_rng(3)
    y, x = np.mgrid[0:900, 0:1440]
    img = lambda a: Image.fromarray(np.clip(a, 0, 255).astype('uint8')).convert('RGB')
    src = lambda **k: dict(dict(lit=False, spec=False, drv=False, noise=False, tex=0, patch=False), **k)
    gl = lambda t, s, near=False, f=(), w=4096: dict(pr=[dict(type=t, f=list(f), n=9, c={'30000': 9}, s=s)], tex=[dict(w=w, h=w // 2, src='HTMLImageElement', near=near)] if w else [])
    real, lam = gl('ShaderMaterial', src(lit=True, spec=True, drv=True, noise=True, tex=3)), gl('MeshLambertMaterial', src(lit=True), w=0)
    g = lambda s: np.asarray(Image.fromarray(rng.normal(0, 1, (900 // s + 2, 1440 // s + 2)).astype('float32')).resize((1440, 900), Image.BICUBIC))
    tex = g(2) * 11 + g(6) * 12 + g(30) * 12
    disc = np.hypot(x - 720, y - 450) < 330
    atlas = np.where(disc, 62 + tex, 9)
    clay = np.clip(225 - np.hypot(x - 600, y - 300) * .12, 120, 255)
    blocky = np.kron(np.clip(70 + rng.normal(0, 26, (225, 360)), 0, 255), np.ones((4, 4)))
    paint = np.stack([np.where(disc, 235, 8), np.where(disc, 60, 8), np.where(disc, 40, 10)], 2)
    run = lambda a, m: judge([(frame_metrics(img(a)), material_metrics(m))] * 3)
    want = [('다크 아틀라스', atlas, real, 'PASS', ''), ('점토 공', clay, lam, 'BLOCK', '질감 없는 재질'), ('모자이크', blocky, real, 'BLOCK', '격자 계단'),
            ('원색 스티커 판', paint, gl('MeshBasicMaterial', src(), w=512), 'BLOCK', '질감 없는 재질')]
    bad = []
    for name, a, m, v, w in want:
        r = run(a, m)
        if r['verdict'] != v or (w and not any(w in q for q in r['why'])):
            bad.append('%s %s %s %s' % (name, r['verdict'], r['score'], r['why']))
    if judge([])['verdict'] != '확인 불가':
        bad.append('빈 화면을 통과시킴')
    if page_hash(b'a.js?v=1.2') != page_hash(b'a.js?v=1.3') or page_hash(b'a') == page_hash(b'b'):
        bad.append('통과 기록 비교')
    return bad


if __name__ == '__main__':
    main()
