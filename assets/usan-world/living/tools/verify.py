#!/usr/bin/env python3
"""호로관 1편으로 이 모듈을 전후 비교한다. 작품 가지는 읽기만 한다.

    git worktree add --detach /tmp/hulao origin/feat/hulao-pbr
    python3 assets/usan-world/living/tools/verify.py /tmp/hulao out/ [score,restore,leak,speed,views,auto,gpu]

  score    1440×900 일곱 구도의 탈점토 점수(scripts/anti_clay_qa.py 의 계산 그대로)와 전후 그림
  restore  붙였다 뗀 그림이 원래와 같은지(화소 차이)
  leak     다섯 번 붙였다 떼고, 장면을 오간 뒤 버퍼·그림·프로그램 수
  speed    같은 브라우저에서 번갈아 잰 한 장 시간. 소프트웨어 렌더러이므로 비율만 본다
  views    390×844 · 844×390 · 1440×900 오류와 가로 넘침, 동작 줄이기
  auto     기기 흉내별 자동 단계
  gpu      소프트웨어 WebGPU 장치에서 그린 그림과 오류
"""
import io
import json
import os
import statistics
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', '..', '..', 'scripts')]
import stage  # noqa: E402
import anti_clay_qa as W03  # noqa: E402
import usan_qa as Q  # noqa: E402
from PIL import Image, ImageChops  # noqa: E402
import numpy as np  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

GL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-dev-shm-usage']
GPU = ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader'] + GL
SHOTS = [('cinematic', 11.5), ('soldier', 30), ('lens24', 24.4), ('lens35', 44), ('cinematic', 6.4), ('tactical', 52.4), ('cinematic', 59)]
CHROME = os.environ.get('USAN_QA_CHROME') or next((p for p in ('/usr/bin/google-chrome', '/usr/bin/chromium') if os.path.exists(p)), None)
PORT = 8791
BASE = 'http://127.0.0.1:%d/assets/three-kingdoms-heroes/hulao.html' % PORT
COUNT = "() => { const r = hulao.renderer; r.info.reset && 0; const g = r.getContext(); return { geometries: r.info.memory.geometries, textures: r.info.memory.textures, programs: r.info.programs.length }; }"


def page(b, q, size=(1440, 900), hook='', **ctx):
    c = b.new_context(viewport=dict(width=size[0], height=size[1]), locale='ko-KR', **ctx)
    if hook:
        c.add_init_script(hook)
    p = c.new_page()
    p.errs = []
    p.on('pageerror', lambda e: p.errs.append('pageerror ' + str(e)[:300]))
    p.on('console', lambda m: p.errs.append(m.type + ' ' + m.text[:300]) if m.type == 'error' else None)
    p.on('response', lambda r: p.errs.append('HTTP %d %s' % (r.status, r.url)) if r.status >= 400 else None)
    p.goto(BASE + '?' + q)
    p.wait_for_function("document.body.classList.contains('ready')", timeout=300000)
    if 'living=1' in q:
        p.wait_for_function("document.body.classList.contains('living') || window.livingError", timeout=300000)
        e = p.evaluate('window.livingError || ""')
        if e:
            raise RuntimeError(e)
    return p


def shot(p, v, t):
    p.evaluate("async ([v, t]) => { hulao.still(t, v); await hulao.settle(); }", [v, t])
    return Image.open(io.BytesIO(p.screenshot(timeout=200000))).convert('RGB')


def sheet(rows, path, w=960):
    h = round(w * rows[0][0].height / rows[0][0].width)
    s = Image.new('RGB', (w * len(rows[0]), h * len(rows)))
    for j, r in enumerate(rows):
        for i, im in enumerate(r):
            s.paste(im.resize((w, h), Image.LANCZOS), (i * w, j * h))
    s.save(path, quality=86, optimize=True)


def main():
    base, out = sys.argv[1], sys.argv[2]
    todo = (sys.argv[3] if len(sys.argv) > 3 else 'score,restore,leak,speed,views,auto').split(',')
    os.makedirs(out, exist_ok=True)
    stage_srv = stage.serve(base, PORT)
    threading.Thread(target=stage_srv.serve_forever, daemon=True).start()
    R = {}
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=CHROME, args=GL)
        com = 'shot=1&clean=1&hq=1&gpu=high&lang=ko'
        if 'score' in todo:
            pics, res = {}, {}
            for k, q in (('전', ''), ('후', '&living=1')):
                p = page(b, com + q, hook=Q.GL_HOOK)
                got, per = [], []
                for v, t in SHOTS:
                    p.evaluate("() => { const S = __usanQA; for (const k in S.pr) delete S.pr[k]; }")      # 이 구도에서 그린 것만 센다
                    im = shot(p, v, t)
                    pics[k, v, t] = im
                    gl = p.evaluate("() => ({ pr: Object.values(__usanQA.pr), tex: __usanQA.tex.filter(t => t.src).slice(0, 400) })")
                    got.append((W03.frame_metrics(im), W03.material_metrics(gl)))
                    per.append({'shot': '%s %ss' % (v, t), 'score': round(W03.score_scene(*got[-1])[0], 1)})
                j = W03.judge(got)
                res[k] = {'판정 점수': j['score'], '판정': j['verdict'], '구도 평균': round(statistics.mean(x['score'] for x in per), 1), '가장 낮은 구도': min(x['score'] for x in per), '구도': per, '항목': j['parts'], '값': j['m'], '걸린 것': j['why'], '오류': p.errs}
                if q:
                    res['stats'] = p.evaluate('living.stats()')
                p.context.close()
            sheet([[pics['전', v, t], pics['후', v, t]] for v, t in SHOTS[:4]], os.path.join(out, 'compare-1.jpg'))
            sheet([[pics['전', v, t], pics['후', v, t]] for v, t in SHOTS[4:]], os.path.join(out, 'compare-2.jpg'))
            R['score'] = res
        if 'restore' in todo:
            p = page(b, com, (960, 540))
            # 작품은 옷자락과 꼬리를 스프링으로 풀므로 같은 판을 두 번 찍어도 그 화소가 조금 다르다. 그 차이를 함께 잰다
            a0, a1 = shot(p, 'soldier', 30), shot(p, 'soldier', 30)
            p.evaluate("async () => { const m = await import('../usan-world/living/adapters/hulao.js'); window.living = await m.attach(hulao, {}); }")
            on = shot(p, 'soldier', 30)
            p.evaluate('living.detach()')
            a2 = shot(p, 'soldier', 30)
            d = lambda x, y: round(float(np.asarray(ImageChops.difference(x, y), float).mean()), 4)
            R['restore'] = {'같은 판 두 번': d(a0, a1), '붙인 그림과 원래': d(a1, on), '떼어 낸 뒤와 원래': d(a1, a2), '오류': p.errs}
            p.context.close()
        if 'leak' in todo:
            p = page(b, com, (480, 270))
            shot(p, 'lens24', 24.4)
            n = [p.evaluate(COUNT)]
            for i in range(5):
                p.evaluate("async () => { const m = await import('../usan-world/living/adapters/hulao.js'); window.living = await m.attach(hulao, {}); }")
                shot(p, 'lens24', 24.4)
                on = p.evaluate(COUNT)
                p.evaluate('living.detach()')
                shot(p, 'lens24', 24.4)
                n.append(p.evaluate(COUNT))
            p.evaluate("async () => { const m = await import('../usan-world/living/adapters/hulao.js'); window.living = await m.attach(hulao, {}); }")
            loop = []
            for i in range(4):
                for v, t in SHOTS:
                    shot(p, v, t)
                loop.append(p.evaluate(COUNT))
            R['leak'] = {'붙였다 떼기': n, '붙인 상태': on, '일곱 구도 네 바퀴': loop, '오류': p.errs}
            p.context.close()
        if 'speed' in todo:
            R['speed'] = {}
            for name, size, hq in (('휴대폰 단계 390×844', (390, 844), 'gpu=mobile&lt=mobile'), ('보급형 단계 390×844', (390, 844), 'gpu=mobile&lt=lite'), ('컴퓨터 단계 1280×720', (1280, 720), 'hq=1&gpu=high')):
                A, B = page(b, 'shot=1&clean=1&' + hq, size), page(b, 'shot=1&clean=1&living=1&' + hq, size)
                js = "async () => { const g = hulao.renderer.getContext(), px = new Uint8Array(4), t = performance.now(); hulao.redraw(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); const i = hulao.renderer.info.render; return [performance.now() - t, i.calls, i.triangles]; }"
                R['speed'][name] = {'단계': B.evaluate('living.stats().tier')}
                for v, t in (('cinematic', 6.4), ('soldier', 30), ('lens24', 24.4), ('tactical', 52.4)):
                    shot(A, v, t), shot(B, v, t)
                    x, y = [], []
                    for i in range(7):
                        x.append(A.evaluate(js)); y.append(B.evaluate(js))
                    mx, my = statistics.median(r[0] for r in x), statistics.median(r[0] for r in y)
                    R['speed'][name]['%s %ss' % (v, t)] = {'전 ms': round(mx), '후 ms': round(my), '차이 %': round((my / mx - 1) * 100, 1), '그리기': [x[0][1], y[0][1]], '삼각형': [x[0][2], y[0][2]]}
                A.context.close(); B.context.close()
        if 'views' in todo:
            R['views'] = {}
            for w, h in ((390, 844), (844, 390), (1440, 900)):
                for lang in ('ko', 'en', 'ja', 'zh-TW', 'zh-CN'):
                    p = page(b, 'living=1&lang=' + lang, (w, h), is_mobile=w < 1000, has_touch=w < 1000)
                    p.wait_for_timeout(1500)
                    R['views']['%d×%d %s' % (w, h, lang)] = {'단계': p.evaluate('living.stats().tier'), '넘침': p.evaluate('document.documentElement.scrollWidth - innerWidth'), '오류': p.errs}
                    if lang == 'ko':
                        p.evaluate("hulao.still(30, 'soldier')")
                        p.screenshot(path=os.path.join(out, 'view-%dx%d.png' % (w, h)), timeout=200000)
                    p.context.close()
            p = page(b, 'shot=1&clean=1&living=1', (390, 844), reduced_motion='reduce', is_mobile=True)
            R['views']['동작 줄이기 390×844'] = {'알갱이': p.evaluate('living.stats().motes'), '오류': p.errs}
            p.context.close()
        if 'auto' in todo:
            R['auto'] = {}
            UA = 'Mozilla/5.0 (Linux; Android 14; %s) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36'
            for name, ua, mem, cores, size in (('보급형 휴대폰(3GB · 4코어)', UA % 'SM-A055F', 2, 4, (360, 780)), ('일반 휴대폰(8GB · 8코어)', UA % 'SM-S911N', 8, 8, (390, 844)), ('컴퓨터(WebGL2)', None, 8, 8, (1280, 720))):
                ctx = dict(is_mobile=True, has_touch=True) if ua else {}
                if ua:
                    ctx['user_agent'] = ua
                ctx['screen'] = dict(width=size[0], height=size[1])
                p = page(b, 'shot=1&clean=1&living=1' + ('' if ua else '&hq=1&gpu=high'), size, hook="Object.defineProperty(navigator,'deviceMemory',{get:()=>%d});Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>%d});" % (mem, cores), **ctx)
                s = p.evaluate('living.stats()')
                R['auto'][name] = {k: s[k] for k in ('tier', 'level', 'motes', 'textureKB')} | {'바위': (s['terrain'] or {}).get('rocks', 0), '오류': p.errs}
                shot(p, 'soldier', 30).save(os.path.join(out, 'tier-%s.png' % s['tier']))
                p.context.close()
        b.close()
        if 'gpu' in todo:
            g = pw.chromium.launch(executable_path=CHROME, args=GPU)
            cols, errs, st = [], [], None      # 한 번에 한 쪽만 연다: 둘을 함께 열면 장치를 늦게 받아 WebGL2 로 넘어간다
            for q in ('', '&living=1'):
                p = page(g, 'shot=1&clean=1&gpu=webgpu&lang=ko' + q, (960, 540))
                if not p.evaluate('!!(hulao.renderer.backend && hulao.renderer.backend.isWebGPUBackend)'):
                    raise RuntimeError('WebGPU 로 열리지 않음')
                cols.append([shot(p, v, t) for v, t in SHOTS[:3]])
                errs += p.errs
                st = p.evaluate('window.living ? living.stats() : null')
                p.context.close()
            rows = list(zip(*cols))
            R['gpu'] = {'stats': st, '오류': errs}
            sheet(rows, os.path.join(out, 'webgpu.jpg'), 800)
            g.close()
    f = os.path.join(out, 'result.json')
    old = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
    old.update(R)
    json.dump(old, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps(R, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
