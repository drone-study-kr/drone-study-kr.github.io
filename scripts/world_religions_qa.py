#!/usr/bin/env python3
"""세계 종교사 지도(world-religions/)의 검사기.

  python3 scripts/world_religions_qa.py               자료 + 길 + 화면(세 화면 × 5개국어 × 시기 10개 × 사건 전부)
  python3 scripts/world_religions_qa.py --data        자료와 길만(브라우저 없이)
  python3 scripts/world_religions_qa.py --capture     docs/world-religions/ 에 대표 장면을 찍는다
  python3 scripts/world_religions_qa.py --selftest    일부러 어긴 예가 걸리는지 본다
  --chrome <경로>   --json <파일>

자료   5개국어 빈칸 · 번체와 간체 섞임 · 외국어 글의 한글 · 상투어 · 숫자 축약 0, 사건마다 출처 1개 이상, 없는 출처 · 장소 0, 연도 차례, 사건보다 뒤의 연도를 미리 적은 글 0(T03)
길     해로가 땅 위를, 육로가 바다 위를 지난 거리를 Natural Earth 1:10m 해안선과 화면에 보이는 해안선에 각각 대어 잰다. 강(river)과 접안(핀 → 배가 서는 첫 점)은 따로 센다
화면   pageerror · 콘솔 오류 · 4xx/5xx · 가로 넘침 · 글자 잘림 · 단추와 글의 겹침 · 이름표끼리의 겹침 0, 재생 → 멈춤 → 재생에서 되감김 0(S37), 뒤로 가기는 창만 닫기(S23), 앞으로 올 사건이 미리 보이지 않기
소프트웨어 렌더러로 본다. 실제 휴대폰의 속도와 발열은 재지 않는다
"""
import argparse, asyncio, functools, http.server, io, json, re, socketserver, sys, threading
from pathlib import Path
import check_maps_next_10 as C
import build_world_religions as R

ROOT, W, LG = R.ROOT, R.W, C.LANGS
VIEW = {'390x844': (390, 844, True), '844x390': (844, 390, True), '1440x900': (1440, 900, False)}
STILLS = [('390x844', 4, 'ko', ''), ('844x390', 5, 'en', ''), ('1440x900', 9, 'ko', ''), ('1440x900', 7, 'ja', 'b14'), ('390x844', 8, 'zh-TW', 'i16'), ('1440x900', 10, 'zh-CN', '')]


# ───────── 자료 ─────────
def check_data(d):
    bad, (simp, trad) = [], C.zh_sets(); say = lambda *a: bad.append(' '.join(map(str, a)))
    for at, t in C.texts(d):
        for l in LG:
            s = t.get(l)
            if not (isinstance(s, str) and s.strip()): say(at, l, '빈칸'); continue
            if l != 'ko' and re.search('[가-힣]', s) : say(at, l, '한글 섞임', s[:30])
            if l in ('en', 'ko') and re.search('[\u3400-\u9fff\u3040-\u30ff]', s): say(at, l, '다른 글자 섞임', s[:30])
            if re.search(C.CLICHE, s): say(at, l, '상투어', s[:40])
            if re.search(r'(?<![\w.,])\d[\d,.]*\s?(?:K|k|M|B|bn|mn)\b', s): say(at, l, '숫자 축약')
        m = [c for c in t.get('zh-TW', '') if c in simp] + [c for c in t.get('zh-CN', '') if c in trad]
        if m: say(at, '번체·간체 섞임', ''.join(m))
    S = {s['id'] for s in d['sources']}; used = set(); P = d['periods']
    for a, b in zip(P, P[1:]):
        if a['years'][1] != b['years'][0]: say('시기', a['no'], '다음 시기와 이어지지 않음')
    for s in d['sources']:
        if re.search('[가-힣]', s.get('citeIntl') or ('' if 'citeIntl' in s else s['cite'])): say('출처', s['id'], '외국어 화면에 한글')
    for e in d['events']:
        i, (a, b) = e['id'], e['years']
        if a > b or not any(p['years'][0] <= a < p['years'][1] for p in P) or b > d['years'][1]: say(i, '연도', e['years'])
        if not e['source']: say(i, '출처 없음')
        used |= set(e['source']); [say(i, '없는 출처', s) for s in e['source'] if s not in S]
        if e['certainty'] not in ('confirmed', 'estimated'): say(i, 'certainty')
        for p in [e['at']] if 'at' in e else [x for l in e['legs'] for x in (l['from'], l['to'])]:
            if p not in d['places']: say(i, '없는 장소', p)
        for l, r in zip(e.get('legs', []), e.get('legs', [])[1:]):
            if l['to'] != r['from']: say(i, '길이 끊김', l['to'], r['from'])
        for l in LG:                                       # 그 사건보다 뒤의 해를 미리 적지 않는다
            s = e['title'][l] + ' ' + e['text'][l]
            for y in re.findall(r'(?<![\d,.])(\d{3,4})(?=\s?[년年]|[ ,.)]|s\b|$)', s):
                if l == 'en' and re.search(rf'(more than|than) {y}|{y} (Indian|students|BC)|on .{{0,12}}{y} (Black|Indian)', s): continue
                if int(y) > max(b, 0) and not re.search(rf'(기원전|紀元前|西元前|公元前)\s?{y}|{y}\s?BC', s): say(i, l, '뒤의 연도', y)
    if S - used: say('쓰지 않은 출처', S - used)
    return bad


# ───────── 길 ─────────
def shown(g):
    from shapely import STRtree
    from shapely.geometry import Polygon
    import build_webgl_maps as B
    polys = []
    for rs in B.decode(g['land'], g['scale']):
        q = Polygon(rs[0], [h for h in rs[1:] if len(h) > 3]); q = q if q.is_valid else q.buffer(0); polys += list(getattr(q, 'geoms', [q]))
    return polys, STRtree(polys)


def over(P, mode, land):
    from shapely.geometry import LineString
    from shapely.ops import unary_union
    polys, tree = land; n = 0
    for q in R.wrapped(P):
        L = LineString(q); near = [polys[i] for i in tree.query(L, predicate='intersects')]; u = unary_union(near) if near else None; g = (L.intersection(u) if u else None) if mode == 'sea' else (L.difference(u) if u else L)
        if g is not None and not g.is_empty: n += sum(C.km(a, b) for x in getattr(g, 'geoms', [g]) if x.geom_type == 'LineString' for a, b in zip(x.coords, x.coords[1:]))
    return n


def check_routes(d, g):
    """→ (위반 목록, 통계). 한 토막이라도 0.05km 를 넘으면 위반 1건"""
    bad, st = [], dict(sea=0, land=0, river=0, seaKm=0, landKm=0, dock=0, offTrue=0, offShown=0); vis = shown(g); true = C.coast(); P = d['places']
    if g['src'] != R.stamp(d): bad.append('geo.json 이 원본과 다름: build_world_religions.py 를 다시 돌리세요')
    for e in d['events']:
        if 'legs' not in e: continue
        G = g['routes'][e['id']]; prev = None
        for spec, l in zip(e['legs'], G):
            Q, m = l['ll'], l['mode']; st[m] += 1; at = f"{e['id']} {spec['from']}→{spec['to']} {m}"
            for w, p in (('from', Q[0]), ('to', Q[-1])):
                if C.km([(p[0] + 180) % 360 - 180, p[1]], P[spec[w]]['ll']) > 1: bad.append(f'{at}: 끝점이 {spec[w]} 와 다름')
            if prev and (abs(prev[0] - Q[0][0]) > .01 or abs(prev[1] - Q[0][1]) > .01): bad.append(f'{at}: 앞 토막과 이어지지 않음')
            prev = Q[-1]
            if m == 'river':
                if R.km(Q) > 300: bad.append(f'{at}: 강 구간이 너무 길다')
                continue
            st[m + 'Km'] += R.km(Q); body = Q[1:-1] if m == 'sea' else Q
            if m == 'sea':
                k = max(C.km(Q[0], Q[1]), C.km(Q[-1], Q[-2])); st['dock'] = max(st['dock'], k)
                if k > R.DOCK: bad.append(f'{at}: 접안 거리 {k:.0f}km')
            for name, land in (('offTrue', true), ('offShown', vis)):
                v = over(body, m, land); st[name] += v
                if v > (.05 if name == 'offTrue' else 1.5): bad.append(f"{at}: {'땅 위의 해로' if m == 'sea' else '바다 위의 육로'} {v:.2f}km ({'1:10m' if name == 'offTrue' else '보이는 해안선'})")
    return bad, st


# ───────── 화면 ─────────
UI = """() => { const o = [], vis = e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0 && e.textContent.trim() !== '' || e.tagName === 'BUTTON' && r.width > 0; }, tight = e => { const g = document.createRange(); g.selectNodeContents(e); const r = e.tagName === 'BUTTON' && !e.classList.contains('chip') ? e.getBoundingClientRect() : e.classList.contains('chip') ? e.firstElementChild.getBoundingClientRect() : g.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
 const L = [...['work', 'year', 'ttl', 'cap', 'more', 'line', 'wm'].map(i => document.getElementById(i)), document.querySelector('.usn-scene-note'), ...document.querySelectorAll('.chip, #ctl button, #ticks span')].filter(e => e && (e.id === 'line' || vis(e))).map(e => [e.id || e.className + ':' + e.textContent.trim(), e.id === 'line' ? (r => [r.left, r.top + 9, r.right, r.bottom - 9])(e.getBoundingClientRect()) : tight(e)]);
 const hit = (a, b, m) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > m && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > m;
 for (let i = 0; i < L.length; i++) { const r = L[i][1]; if (r[0] < -1 || r[1] < -1 || r[2] > innerWidth + 1 || r[3] > innerHeight + 1) o.push('화면 밖 ' + L[i][0]); for (let j = 0; j < i; j++) if (hit(r, L[j][1], 1)) o.push('겹침 ' + L[i][0] + ' × ' + L[j][0]); }
 const B = __wr.boxes; for (let i = 0; i < B.length; i++) { for (let j = 0; j < i; j++) if (hit(B[i], B[j], 1)) o.push('이름표 겹침 ' + B[i][4] + ' × ' + B[j][4]); for (const [n, r] of L) if (hit(B[i], r, 1)) o.push('이름표가 가림 ' + B[i][4] + ' × ' + n); }
 if (document.documentElement.scrollWidth > innerWidth || document.body.scrollWidth > innerWidth) o.push('가로 넘침'); for (const e of document.querySelectorAll('.chip span,#ttl,#cap')) if (e.scrollWidth > e.clientWidth + 1) o.push('글자 잘림 ' + e.textContent); for (const b of document.querySelectorAll('#ctl button,#more')) { const r = b.getBoundingClientRect(); if (r.width < 44 || r.height < 44) o.push('작은 단추 ' + b.id); } return { o, n: B.length, hangul: document.documentElement.lang !== 'ko' && /[가-힣]/.test([...document.querySelectorAll('#top,#cap,#chips,#ctl,#ticks')].map(e => e.textContent).join('')) }; }"""
DIALOGS = """async () => { const o = [], w = () => new Promise(r => setTimeout(r, 0)), look = (d, n) => { const r = d.getBoundingClientRect(), b = d.querySelector('.in'); if (r.left < 0 || r.top < 0 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5) o.push(n + ' 화면 밖'); if (b.scrollWidth > b.clientWidth + 1) o.push(n + ' 가로 넘침'); if (document.documentElement.lang !== 'ko' && /[가-힣]/.test([...b.children].filter(e => e.id !== 'langs').map(e => e.textContent).join(''))) o.push(n + ' 한글 섞임'); if (/undefined|null|NaN/.test(b.textContent)) o.push(n + ' 빈 값'); const x = d.querySelector('.x').getBoundingClientRect(); for (const h of b.querySelectorAll('h2,.meta,.date')) { const g = document.createRange(); g.selectNodeContents(h); for (const q of g.getClientRects()) if (b.scrollTop === 0 && q.right > x.left + 6 && q.top < x.bottom - 6 && q.bottom > x.top + 6) o.push(n + ' 닫기 단추와 겹침'); } };
 let n = 0; for (const e of __wr.evs) { __wr.openEvent(e.id); const d = document.getElementById('ev'); look(d, e.id); const k = __wr.date(e); if (e.certainty === 'estimated' && !/\\[(추정|est\\.|推定)\\]/.test(d.textContent)) o.push(e.id + ' 추정 표기 없음'); if (!d.querySelector('.src li')) o.push(e.id + ' 출처 없음'); n++; d.close(); await w(); } for (let c = 0; c < 10; c++) { __wr.jump(c); __wr.openList(); look(document.getElementById('events'), '목록 ' + (c + 1)); document.getElementById('events').close(); await w(); } __wr.openMenu(); look(document.getElementById('menu'), '더보기'); document.getElementById('menu').close(); await w(); return { o: [...new Set(o)], n }; }"""


def serve():
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    class S(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True
    s = S(('127.0.0.1', 0), functools.partial(H, directory=str(ROOT))); threading.Thread(target=s.serve_forever, daemon=True).start(); return f'http://127.0.0.1:{s.server_port}/world-religions/index.html?'


async def screen(o):
    from playwright.async_api import async_playwright
    base, bad, out = serve(), 0, {}
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run'], **({'executable_path': o.chrome} if o.chrome else {}))
        async def page(v, q):
            w, h, m = VIEW[v]; c = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if m else 1, is_mobile=m, has_touch=m); g = await c.new_page(); err = []
            g.on('pageerror', lambda e: err.append('pageerror ' + str(e)[:200])); g.on('console', lambda e: err.append('console ' + e.text[:200]) if e.type == 'error' else None); g.on('response', lambda r: err.append(f'HTTP {r.status} {r.url}') if r.status >= 400 else None); g.on('requestfailed', lambda r: err.append('실패 ' + r.url))
            await g.goto(base + q); await g.wait_for_function('window.__READY', timeout=60000); await g.evaluate('document.fonts.ready'); return c, g, err
        if o.capture:
            from PIL import Image
            D = ROOT / 'docs/world-religions'; D.mkdir(parents=True, exist_ok=True)
            for v, s, l, ev in STILLS:
                c, g, err = await page(v, f'scene={s}&lang={l}' + (f'&ev={ev}' if ev else '')); await g.wait_for_timeout(2600); f = D / f'{v}-{s}-{l}.webp'; Image.open(io.BytesIO(await g.screenshot())).convert('RGB').save(f, 'WEBP', quality=82, method=6); print('캡처', f.name, err); bad += bool(err); await c.close()
            await b.close(); return bad
        for v in VIEW:
            for l in LG:
                c, g, err = await page(v, f'lang={l}'); res, labels = [], 0
                for s in range(10):
                    await g.evaluate(f'__wr.jump({s});__wr.settle()'); await g.wait_for_timeout(40); r = await g.evaluate(UI); res += [f'{s + 1}시기 {x}' for x in r['o']] + ([f'{s + 1}시기 한글 섞임'] if r['hangul'] else []); labels += r['n']
                    for f in (.35, .6, .85): await g.evaluate(f'(()=>{{const c=__wr.chs[{s}];__wr.seek(c.t0+c.dur*{f});__wr.settle()}})()'); await g.wait_for_timeout(20); r = await g.evaluate(UI); res += [f'{s + 1}시기 {f} {x}' for x in r['o']]
                d = await g.evaluate(DIALOGS); res += d['o']; n = len(err) + len(res); out[f'{v}/{l}'] = {'errors': err, 'layout': res, 'events': d['n'], 'labels': labels}; bad += n
                print('🔴' if n else '🟢', v, l, f"오류 {len(err)} · 배치 {len(res)} · 시기 10 × 4시점 · 사건 창 {d['n']} · 이름표 {labels}", err[:3], res[:8], flush=True); await c.close()
        for v in VIEW:                                          # 재생 · 스포 방지 · 뒤로 가기 · 손 조작 · 촬영 화면
            c, g, err = await page(v, 'scene=3&lang=ko'); R_ = []; click = 'i=>document.getElementById(i).click()'
            await g.evaluate(click, 'play'); await g.wait_for_timeout(2500); a = await g.evaluate('__wr.time')
            for _ in range(2):
                await g.evaluate(click, 'play'); x = await g.evaluate('__wr.time'); await g.wait_for_timeout(700); y = await g.evaluate('__wr.time'); await g.evaluate(click, 'play'); await g.wait_for_timeout(900); z = await g.evaluate('__wr.time')
                if not (x >= a and abs(y - x) < .2 and z > y): R_.append(f'재생 되감김 {a:.1f} {x:.1f} {y:.1f} {z:.1f}')
                a = z
            if await g.evaluate('__wr.playing') is not True: R_.append('재생이 이어지지 않음')
            await g.evaluate(click, 'play'); await g.evaluate('__wr.seek(__wr.chs[3].t0+5)'); await g.wait_for_timeout(300)
            if await g.evaluate('__wr.hits.some(h=>h[2].a>__wr.time)'): R_.append('아직 오지 않은 핀이 보임')
            u = g.url; await g.evaluate(click, 'list'); await g.wait_for_timeout(400); await g.evaluate('history.back()'); await g.wait_for_timeout(500)
            if await g.evaluate("!!document.querySelector('dialog[open]')") or g.url != u: R_.append('뒤로 가기가 창만 닫지 않음')
            await g.evaluate('__wr.jump(0)'); await g.wait_for_timeout(1500); hit = await g.evaluate('(()=>{const h=__wr.hits.find(h=>!h[3]&&document.elementFromPoint(h[0],h[1])?.id==="map");return h&&[h[0],h[1],h[2].id]})()'); await (g.touchscreen.tap(hit[0], hit[1]) if VIEW[v][2] else g.mouse.click(hit[0], hit[1])); await g.wait_for_timeout(400)
            if not await g.evaluate("document.getElementById('ev').open"): R_.append('핀을 눌러도 창이 열리지 않음')
            await g.keyboard.press('Escape'); await g.wait_for_timeout(300); await g.evaluate("document.querySelector('.chip[data-rel=buddhist]').click()"); await g.wait_for_timeout(200)
            if await g.evaluate('__wr.hits.some(h=>h[2].religion==="buddhist")'): R_.append('끈 종교가 보임')
            await g.evaluate('__wr.seek(__wr.total-.6);__wr.play(true)'); await g.wait_for_timeout(1500)
            if await g.evaluate('__wr.playing'): R_.append('끝에서 멈추지 않음')
            await c.close(); c2, g2, e2 = await page(v, 'scene=6&clean=1'); await g2.wait_for_timeout(300)
            if await g2.evaluate("[...document.querySelectorAll('button')].some(b=>b.getClientRects().length)"): R_.append('촬영 화면에 단추가 보임')
            await c2.close(); err += e2; n = len(err) + len(R_); bad += n; out[f'{v}/조작'] = {'errors': err, 'fail': R_}; print('🔴' if n else '🟢', v, '조작: 재생 · 멈춤 · 스포 방지 · 뒤로 가기 · 핀 · 고르기 · 끝 · 촬영 화면', err[:3], R_, flush=True)
        await b.close()
    if o.json: Path(o.json).write_text(json.dumps(out, ensure_ascii=False, indent=1), 'utf-8')
    return bad


def selftest():
    import copy
    d = json.loads((W / 'data.json').read_text('utf-8')); T = []
    def t(name, f): x = copy.deepcopy(d); f(x); T.append((name, bool(check_data(x))))
    t('빈칸', lambda x: x['events'][0]['title'].update(ja='')); t('간체에 번체', lambda x: x['events'][0]['title'].update({'zh-CN': '傳播'})); t('영어에 한글', lambda x: x['events'][0]['text'].update(en='불교'))
    t('없는 출처', lambda x: x['events'][0].update(source=['zzz'])); t('출처 없음', lambda x: x['events'][0].update(source=[])); t('뒤의 연도', lambda x: next(e for e in x['events'] if e['id'] == 'x09')['text'].update(ko='781년에 비석을 세웠다.')); t('상투어', lambda x: x['about'][0].update(ko='역사를 바꾼 길'))
    T += [('땅 위의 해로', over([(0, 40), (20, 50)], 'sea', C.coast()) > 100), ('바다 위의 육로', over([(-30, 40), (-20, 40)], 'land', C.coast()) > 100), ('바른 해로는 지나침', over([(-30, 40), (-20, 40)], 'sea', C.coast()) == 0), ('원본은 깨끗함', not check_data(d))]
    for n, ok in T: print('🟢' if ok else '🔴', n)
    return 0 if all(ok for _, ok in T) else 1


if __name__ == '__main__':
    a = argparse.ArgumentParser(); [a.add_argument('--' + x, action='store_true') for x in ('data', 'capture', 'selftest')]; a.add_argument('--chrome', default=''); a.add_argument('--json'); o = a.parse_args()
    if o.selftest: sys.exit(selftest())
    if o.capture: sys.exit(1 if asyncio.run(screen(o)) else 0)
    d, g = (json.loads((W / f).read_text('utf-8')) for f in ('data.json', 'geo.json')); b = check_data(d); print('🔴' if b else '🟢', '자료', f"사건 {len(d['events'])} · 추정 {sum(e['certainty'] == 'estimated' for e in d['events'])} · 출처 {len(d['sources'])} · 장소 {len(d['places'])} · 위반 {len(b)}", *b[:40], sep='\n   ' if b else ' ')
    r, s = check_routes(d, g); print('🔴' if r else '🟢', '길', f"해로 {s['sea']}토막 {s['seaKm']:,.0f}km · 육로 {s['land']}토막 {s['landKm']:,.0f}km · 강 {s['river']}토막 · 접안 최대 {s['dock']:.0f}km · 침범 1:10m {s['offTrue']:.2f}km · 보이는 해안선 {s['offShown']:.2f}km · 위반 {len(r)}", *r[:40], sep='\n   ' if r else ' ')
    sys.exit(1 if (0 if o.data else asyncio.run(screen(o))) + len(b) + len(r) else 0)
