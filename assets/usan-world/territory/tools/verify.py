#!/usr/bin/env python3
"""영토 전환 검증: 로마 지도와 One Earth 지구본에서 앞으로 · 되감기 · 배속이 같은 그림인지 화소로 견주고, 전후 비교 그림과 그리는 시간을 남긴다.
  python3 assets/usan-world/territory/tools/verify.py <결과 폴더> [--rate] [--four]      --rate: 배속만 · --four: 4배속 가지를 합친 작업 폴더에서 돌릴 때(docent_rate 4 까지 본다)
화면 시각과 카메라를 못 박고(EXPLORATION_GLOBE.still) 재생 위치만 바꾼다. 그래픽카드가 없는 곳에서는 시간의 절댓값이 아니라 전과 후의 차이만 뜻이 있다"""
import asyncio, base64, functools, http.server, io, json, os, statistics, sys, threading
from PIL import Image, ImageChops, ImageDraw, ImageFont
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..')); OUT = sys.argv[1]; FOUR = '--four' in sys.argv; ONLY = '--rate' in sys.argv; PORT = 8795 + FOUR
CASES = {'carthage-146': (1, 83.16, 89.1, [9.8, 34.9, 1.24]), 'west-rome-476': (9, 9, 15.4, [13.2, 41.2, 1.52])}


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()


GRAB = "(()=>{const c=document.getElementById('globeCanvas');return c.toDataURL('image/png')})()"
SET = "([p,cam,t])=>{USAN_DGATE.seek(p);EXPLORATION_GLOBE.still({cam:cam,t:t,stop:true,safe:0});return document.getElementById('globeCanvas').toDataURL('image/png')}"
img = lambda u: Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB')


def gap(a, b):
    """(다른 화소의 수, 가장 큰 차이)"""
    d = ImageChops.difference(a, b); m = max(x[1] for x in d.getextrema()); n = sum(1 for v in d.convert('L').tobytes() if v) if m else 0; return n, m


async def rome(b, scene, td, w=390, h=844, mobile=True, dpr=1.5, rate=None, q3d='normal'):
    c = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, is_mobile=mobile, has_touch=mobile, locale='ko-KR')
    await c.add_init_script("localStorage.setItem('usannote_gfx_v1','std');" + ("localStorage.setItem('docent_rate','%s')" % rate if rate else ''))
    p = await c.new_page(); p.bad = []; p.on('pageerror', lambda e: p.bad.append(str(e))); p.on('console', lambda m: p.bad.append(m.text) if (m.type == 'error' and 'Failed to load resource' not in m.text) or '[territory]' in m.text else None)
    await p.goto('http://127.0.0.1:%d/roman-empire-map.html?scene=%d&td=%s&q3d=%s' % (PORT, scene + 1, td, q3d)); await p.wait_for_function('window.USAN_DGATE&&window.EXPLORATION_GLOBE&&EXPLORATION_GLOBE.sg&&USAN_DGATE.state().scene===%d' % scene, timeout=90000)
    # 지형 그림을 다 받은 뒤에 잰다. 받는 중이면 영토와 상관없이 땅의 음영이 달라진다
    await p.wait_for_function('EXPLORATION_GLOBE.quality().earth===1&&EXPLORATION_GLOBE.quality().relief>=2048', timeout=90000); await p.wait_for_timeout(3000); await p.evaluate('USAN_DGATE.pause()'); return p


async def main():
    os.makedirs(OUT, exist_ok=True); srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start(); R = {'rewind': {}, 'rate': {}, 'step': {}, 'ms': {}, 'globe': {}, 'errors': []}
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'])
        for id, (sc, s, e, cam) in CASES.items():
            P = [round(s + (e - s) * i / 12, 3) for i in range(13)]; shots = {}
            for td in () if ONLY else ('off', 'low', 'mid', 'high'):
                p = await rome(b, sc, td); A = [img(await p.evaluate(SET, [q, cam, 20])) for q in P]; shots[td] = A
                if td != 'off':
                    B = [img(await p.evaluate(SET, [q, cam, 20])) for q in P[::-1]][::-1]; J = [img(await p.evaluate(SET, [P[i], cam, 20])) for i in (7, 2, 11, 5)]
                    R['rewind'][id + ' ' + td] = {'장면 수': len(P), '처음 본 그림과 되감은 그림의 다른 화소': [gap(x, y)[0] for x, y in zip(A, B)], '되감기에서 다른 화소': max(gap(x, y)[0] for x, y in zip(A, B)), '건너뛰기에서 다른 화소': max(gap(A[i], y)[0] for i, y in zip((7, 2, 11, 5), J))}
                # 한 장에 가장 크게 튀는 정도: 1배속 30fps 한 장(0.064%)씩 나아가며 영토 둘레의 평균 밝기 변화
                z = lambda im: im.resize((130, 281), Image.BOX); n = int((e - s + 3) / .064); last = None; top = (0, 0); base = z(img(await p.evaluate(SET, [s - 1, cam, 20]))); end = z(img(await p.evaluate(SET, [e + 4, cam, 20]))); moved = [i for i, (x, y) in enumerate(zip(base.convert('RGB').get_flattened_data(), end.get_flattened_data())) if sum(abs(u - v) for u, v in zip(x, y)) > 24]
                for i in range(n):
                    q = s - .5 + i * .064; im = list(z(img(await p.evaluate(SET, [q, cam, 20]))).get_flattened_data()); cur = [im[j] for j in moved]
                    if last: d = sum(sum(abs(u - v) for u, v in zip(x, y)) / 3 for x, y in zip(cur, last)) / len(cur); top = max(top, (d, round(q, 2)))
                    last = cur
                R['step'][id + ' ' + td] = {'가장 큰 한 장의 변화(0~255)': round(top[0], 2), '그때 재생 위치': top[1]}
                # 그리는 시간: 같은 자리(가운데)를 24번
                f = "([p,cam])=>{USAN_DGATE.seek(p);const g=document.getElementById('globeCanvas').getContext('webgl2'),x=new Uint8Array(4),a=[];for(let i=0;i<24;i++){const t=performance.now();EXPLORATION_GLOBE.still({cam:cam,t:20+i*.03,stop:true,safe:0});g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,x);a.push(performance.now()-t)}return a.slice(4)}"
                R['ms'][id + ' ' + td] = {'전환 중': round(statistics.median(await p.evaluate(f, [P[6], cam])), 1), '전환 밖': round(statistics.median(await p.evaluate(f, [s - 1, cam])), 1)}; R['errors'] += p.bad; await p.context.close()
            # 배속: 사용자 저장값으로 실제로 재생하다가 멈춘 자리를, 새로 연 쪽에서 곧바로 옮겨 간 그림과 견준다
            q = await rome(b, sc, 'mid')
            for r in (1, 2) + ((4,) if FOUR else ()):
                p = await rome(b, sc, 'mid', rate=r); T = await p.evaluate("async([a,z,m])=>{USAN_DGATE.seek(a);USAN_DGATE.play();let t0=0,n=0;const G=()=>USAN_DGATE.state().pct;return await new Promise(ok=>{const go=()=>{const v=G();if(!t0&&v>a)t0=performance.now(),a=v;n++;if(v>=m){USAN_DGATE.pause();ok([G(),(performance.now()-t0)/1000,a,n])}else requestAnimationFrame(go)};go()})}", [s, e, s + (e - s) * .55])
                x = img(await p.evaluate(SET.replace('USAN_DGATE.seek(p);', ''), [0, cam, 20])); y = img(await q.evaluate(SET, [T[0], cam, 20])); R['rate']['%s %g배속' % (id, r)] = {'멈춘 자리(%)': round(T[0], 3), '초당 나아간 %': round((T[0] - T[2]) / max(T[1], .001), 3), '장 수': T[3], '다른 화소': gap(x, y)[0]}; R['errors'] += p.bad; await p.context.close()
            await q.context.close()
            if ONLY: continue
            # 전후 비교 한 장
            idx = (1, 4, 5, 6, 8, 10); W, H_ = shots['off'][0].size; cw = 300; ch = int(cw * 1.28); S = Image.new('RGB', (cw * len(idx) + 120, ch * 4 + 30), '#0b111c'); D = ImageDraw.Draw(S); ft = None
            for g in ('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'):
                if os.path.exists(g): ft = ImageFont.truetype(g, 19); break
            for y, (td, nm) in enumerate((('off', '전'), ('high', '후 컴퓨터'), ('mid', '후 휴대폰'), ('low', '후 저사양'))):
                D.text((12, 30 + y * ch + ch // 2 - 12), nm, fill='#e9dcb8', font=ft)
                for x, i in enumerate(idx):
                    im = shots[td][i]; k = W / cw; top = int((H_ - ch * k) / 2); S.paste(im.crop((0, top, W, int(top + ch * k))).resize((cw, ch), Image.LANCZOS), (120 + x * cw, 30 + y * ch)); D.text((128 + x * cw, 3), '%d%%' % round(i / 12 * 100), fill='#aab3c2', font=ft) if not y else None
            S.save(os.path.join(OUT, 'compare-%s.jpg' % id), quality=86)
        # One Earth 지구본: 되감기 · 1 · 2 · 4배속
        c = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1.5, is_mobile=True, has_touch=True)
        for id in () if ONLY else CASES:
            for td in ('low', 'mid', 'high'):
                p = await c.new_page(); p.on('pageerror', lambda e: R['errors'].append(str(e))); await p.goto('http://127.0.0.1:%d/assets/usan-world/territory/lab.html?bare=1&id=%s&td=%s' % (PORT, id, td)); await p.wait_for_function('window.LAB&&LAB.ready', timeout=60000); await p.wait_for_timeout(2500)
                g = "k=>{LAB.hold=true;if(k!=null)LAB.A.seek(k);else LAB.A.step(0);LAB.G.touch();LAB.G.frame(0,null,true);return document.getElementById('gl').toDataURL('image/png')}"; K = [i / 10 for i in range(11)]; A = [img(await p.evaluate(g, k)) for k in K]; B = [img(await p.evaluate(g, k)) for k in K[::-1]][::-1]; row = {'되감기에서 다른 화소': max(gap(x, y)[0] for x, y in zip(A, B))}
                for r in (1, 2, 4, -1, -2, -4):
                    k = await p.evaluate("async r=>{LAB.hold=false;LAB.A.clock.pause().seek(r>0?0:1);LAB.A.clock.play(r);return await new Promise(ok=>{const go=()=>{const k=LAB.A.clock.k;if(r>0?k>.55:k<.45){LAB.A.clock.pause();LAB.hold=true;ok(k)}else requestAnimationFrame(go)};go()})}", r); x = img(await p.evaluate(g, None)); await p.evaluate(g, 1 - k); y = img(await p.evaluate(g, k)); row['%+d배속에서 다른 화소' % r] = gap(x, y)[0]
                row['그리기 횟수'] = await p.evaluate('LAB.G.stats.calls'); R['globe'][id + ' ' + td] = row; await p.close()
        await b.close()
    R['errors'] = sorted(set(R['errors'])); json.dump(R, open(os.path.join(OUT, 'result.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(json.dumps(R, ensure_ascii=False, indent=1))


asyncio.run(main())
