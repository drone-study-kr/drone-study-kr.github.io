#!/usr/bin/env python3
"""납품 데모 검사.  python3 edu-demo/tools/qa.py [--quick] [--sizes=390x844,1080x1920] [--no-flow]      필요한 것: playwright, opencv-python, Chrome
   글: 본편과 같은지, 5개국어 빈칸, 출처·연도·배지, 영문 축약.  화면: 오류, 바깥 요청, 링크, 넘침, 잘림, 서명과 겹침, 누르는 크기
   동작: 60초 초기화, 언어 돌리기, QR, 오프라인, file://, 뒤로 가기, 임베드, 3D 없는 기기, 가이드 한 장"""
import functools, http.server, json, pathlib, re, socketserver, subprocess, sys, tempfile, threading, time
import cv2, numpy as np
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parents[1]; SITE = R.parent; QUICK = '--quick' in sys.argv; PICK = [a.split('=')[1] for a in sys.argv if a.startswith('--sizes=')]; FLOW = '--no-flow' not in sys.argv; bad = []; LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']; EX = ['extinction', 'cheomseongdae', 'migration']
def ok(name, good, why=''):
    print(('🟢 ' if good else '🔴 ') + name + ('' if good else f'  {str(why)[:600]}'), flush=True)
    if not good: bad.append(name)

# ── 글 ──
js = "global.window={};for(const f of ['content','site-texts','i18n'])require(process.argv[1]+'/js/'+f+'.js');console.log(JSON.stringify({e:window.EDU,s:window.EDU_SITE,u:window.EDU_UI}))"
D = json.loads(subprocess.check_output(['node', '-e', js, str(R)])); E, S, U = D['e'], D['s'], D['u']['t']
if (SITE / 'assets/wordbook').is_dir():
    diff = []
    for k, slug, ids in (('extinction', 'mass-extinctions-3d', [1, 2, 3, 4, 5]), ('migration', 'human-migration-3d', [0, 2, 3, 4, 5, 7, 10])):
        W = json.load(open(SITE / f'assets/wordbook/{slug}.json'))['items']
        for n, i in enumerate(ids):
            if S[k][n]['h'] != [l['t'] for l in W[i]['l']] or S[k][n]['b'] != [l['d'][0] for l in W[i]['l']]: diff.append((k, n))
    ok('제목과 본문이 본편 단어장과 같다', not diff, diff)
    same = [f for f, o in (('usn-back.js', 'assets/shell/usn-back.js'), ('usannote-logo-live.js', 'assets/usannote-logo-live.js'), ('three-r170.iife.min.js', 'assets/vendor/three-r170.iife.min.js')) if (R / 'vendor' / f).read_bytes() != (SITE / o).read_bytes()]
    ok('공용 파일 사본이 원본과 같다', not same, same)
holes, strs, facts = [], [], []
def walk(o, p=''):
    if isinstance(o, list) and all(isinstance(x, str) for x in o) and o:
        if len(o) != 5 or not all(x.strip() for x in o): holes.append((p, o))
        else: strs.append((p, o))
    elif isinstance(o, list): [walk(x, f'{p}[{i}]') for i, x in enumerate(o)]
    elif isinstance(o, dict): [walk(v, f'{p}.{k}') for k, v in o.items() if k not in ('s', 'src') or p == '']
walk({'e': E['exps'], 'u': U, 'n': {k: v['n'] for k, v in E['src'].items() if isinstance(v['n'], list)}, 'y': {k: v['y'] for k, v in E['src'].items() if isinstance(v['y'], list)}})
ok(f'5개국어 빈칸 0 ({len(strs)}묶음)', not holes, holes)
for k in EX:
    for i, s in enumerate(E['exps'][k]['steps']):
        for f in s['f']: facts.append((k, i, f))
ok(f'팩트 {len(facts)}개 모두 출처·연도·배지', all(f['s'] and f['c'] in (0, 1) and all(E['src'][x]['n'] and E['src'][x]['y'] and E['src'][x]['u'].startswith('https://') for x in f['s']) for _, _, f in facts))
short = [(p, x) for p, o in strs for x in o if re.search(r'\d\s?(?:K|M|B|Gyr|Myr|ka|Ma)\b', x)]; ok('영문 숫자 축약 0', not short, short)
# 자유롭게 쓰는 글자 가운데 한쪽에만 있는 꼴로 번체·간체 섞임을 본다
TR, CN = '體臺層與個這學測擊條線畫顯據離網斷圖變遺產區國語關聯觀將對無術應資啟點動現報時說開發會後過進運還', '体台层与个这学测击条线画显据离网断图变遗产区国语关联观将对无术应资启点动现报时说开发会后过进运还'
mix = [(p, c) for p, o in strs for c in o[4] if c in TR] + [(p, c) for p, o in strs for c in o[3] if c in CN and c not in TR and c not in '台']; ok('번체·간체 섞임 0', not mix, mix[:12])

# ── 화면 ──
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
H.extensions_map.update({'.js': 'text/javascript', '.woff2': 'font/woff2', '.webp': 'image/webp'})
class TS(socketserver.ThreadingTCPServer): allow_reuse_address = True; daemon_threads = True
def server(root): s = TS(('127.0.0.1', 0), functools.partial(H, directory=str(root))); threading.Thread(target=s.serve_forever, daemon=True).start(); return s, f'http://127.0.0.1:{s.server_address[1]}/'
PUB = 'https://usannote.com/edu-demo/'
import mimetypes
for a, b in (('text/javascript', '.js'), ('font/woff2', '.woff2'), ('image/webp', '.webp')): mimetypes.add_type(a, b)
def publish(ctx, out):   # 공개 주소로 열린 것처럼 이 폴더를 내준다
    def h(route):
        u = route.request.url; p = u[len(PUB):].split('?')[0].split('#')[0] or 'index.html'
        if u.startswith(PUB) and (R / p).is_file(): return route.fulfill(status=200, body=(R / p).read_bytes(), headers={'content-type': mimetypes.guess_type(p)[0] or 'text/plain'})
        out.append(u); return route.fulfill(status=404, body='')
    ctx.route('**/*', h)
MEASURE = """()=>{const r=[],vw=innerWidth,vh=innerHeight,q=(s)=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length);
const fixed=document.documentElement.dataset.mode!=='pitch';
if(document.documentElement.scrollWidth>vw+1)r.push('가로 넘침 '+document.documentElement.scrollWidth);
const s=document.querySelector('#sign').getBoundingClientRect();if(Math.round(vw-s.right)!==12||Math.round(vh-s.bottom)!==10)r.push('서명 자리 '+[vw-s.right,vh-s.bottom]);
if(!fixed)return r;
q('button,input').forEach(e=>{const b=e.getBoundingClientRect(),n=(e.getAttribute('aria-label')||e.textContent).trim().slice(0,24);const inPanel=e.closest('.panel');
 if(!inPanel&&(b.left<-1||b.right>vw+1||b.bottom>vh+1||b.top<-1))r.push('화면 밖 '+n+[b.left,b.top,b.right,b.bottom].map(Math.round));
 if(b.width<43.5&&!e.classList.contains('dot')||b.height<43.5)r.push('작은 단추 '+n+Math.round(b.width)+'x'+Math.round(b.height));
 if(!inPanel&&!e.classList.contains('room')&&b.right>s.left&&b.bottom>s.top&&b.left<s.right&&b.top<s.bottom)r.push('서명과 겹침 '+n);
 if(e.scrollWidth>e.clientWidth+2&&!e.classList.contains('room'))r.push('단추 글 잘림 '+n)});
q('.top h1,.when,.room h2,.room p,.hint,.ctl .q,.ctl output').forEach(e=>{if(e.scrollWidth>e.clientWidth+1)r.push('글 잘림 '+e.textContent.slice(0,24))});
q('.hint').forEach(e=>{const b=e.getBoundingClientRect();if(b.right>s.left)r.push('안내와 서명 겹침')});
const bs=q('.top button,.steps button,.foot button,.ctl button');for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){if(bs[i].parentNode===bs[j].parentNode&&bs[i].parentNode.className==='seg')continue;const a=bs[i].getBoundingClientRect(),b=bs[j].getBoundingClientRect();if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>3&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)r.push('단추 겹침 '+bs[i].textContent.slice(0,10)+'/'+bs[j].textContent.slice(0,10))}
const rs=document.querySelector('.home .rooms');if(rs){const e=[...rs.children].map(x=>x.getBoundingClientRect());if(Math.max(...e.map(x=>x.right))<vw-2)r.push('전시실이 화면을 다 채우지 않는다');const f=document.querySelector('.foot .hint');if(f&&f.getClientRects().length&&f.getBoundingClientRect().left<document.querySelector('.langs').lastChild.getBoundingClientRect().right)r.push('안내와 언어 단추 겹침')}
const st=document.querySelector('.stage');if(st){const b=st.getBoundingClientRect();if(b.height<110)r.push('그림이 너무 작다 '+b.height);const p=document.querySelector('.panel');if(p.clientHeight<90)r.push('설명이 너무 작다 '+p.clientHeight)}
if(document.querySelectorAll('a,area,form,select,video,audio').length)r.push('링크나 폼이 있다');return r}"""
with sync_playwright() as p:
    exe = next((x for x in ('/usr/bin/google-chrome', '/usr/bin/chromium') if pathlib.Path(x).exists()), None)
    b = p.chromium.launch(executable_path=exe, args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    def page(w=1440, h=900, **k):
        out, err = [], []; c = b.new_context(viewport={'width': w, 'height': h}, service_workers='block', **k); publish(c, out); g = c.new_page(); g.out, g.err = out, err
        g.on('pageerror', lambda e: err.append('pageerror ' + str(e))); g.on('console', lambda m: err.append(m.text[:200]) if m.type == 'error' else None); return g
    sizes = [(390, 844), (360, 740), (844, 390), (768, 1024), (1440, 900), (1920, 1080), (1080, 1920), (3840, 2160)]
    if QUICK: sizes = [(390, 844), (844, 390), (1440, 900)]
    if PICK: sizes = [tuple(map(int, x.split('x'))) for x in PICK[0].split(',') if x]
    faults, errs, outs, n = [], [], [], 0
    for w, h in sizes:
        g = page(w, h, reduced_motion='reduce')
        for mode in ('kiosk', 'classroom'):
            for l in LANGS:
                g.goto(f'{PUB}?{mode}=1&lang={l}'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(60); n += 1; faults += [(w, h, mode, l, 'home', x) for x in g.evaluate(MEASURE)]
                g.goto(f'{PUB}?{mode}=1&lang={l}&exp=cheomseongdae'); g.wait_for_timeout(60); n += 1; faults += [(w, h, mode, l, '한 편', x) for x in g.evaluate(MEASURE)]; g.goto(f'{PUB}?{mode}=1&lang={l}')
                for k in EX:
                    for st in range(len(E['exps'][k]['steps'])):
                        if st and QUICK and st != 2: continue
                        g.evaluate(f"EDU_APP.open('{k}',{st})"); g.wait_for_timeout(30); n += 1; faults += [(w, h, mode, l, k, st, x) for x in g.evaluate(MEASURE)]
                    if k == 'extinction': g.click('[data-act=reveal]'); n += 1; faults += [(w, h, mode, l, k, '결과', x) for x in g.evaluate(MEASURE)]
                    g.click('[data-big]'); g.wait_for_timeout(40); n += 1; faults += [(w, h, mode, l, k, '큰 글자', x) for x in g.evaluate(MEASURE)]; g.click('[data-big]')
                    if mode == 'kiosk' : g.click('[data-low]'); g.wait_for_timeout(30); n += 1; faults += [(w, h, mode, l, k, '낮추기', x) for x in g.evaluate(MEASURE)]; g.click('[data-low]')
        for l in LANGS: g.goto(f'{PUB}?lang={l}'); g.wait_for_timeout(150); n += 1; faults += [(w, h, 'pitch', l, x) for x in g.evaluate(MEASURE)]
        errs += g.err; outs += g.out; g.context.close(); print(f'   {w}×{h} 확인', flush=True)
    for x in sorted({json.dumps(f, ensure_ascii=False) for f in faults})[:25]: print('     ', x)
    ok(f'화면 {n}가지: 넘침, 잘림, 겹침, 작은 단추, 링크 0', not faults, len(faults)); ok('pageerror·콘솔 오류 0', not errs, errs[:5]); ok('다른 서버로 나간 요청 0', not outs, outs[:5])

    if not FLOW: b.close(); print('🔴' if bad else '🟢 통과'); sys.exit(bool(bad))
    # 가이드 한 장
    over = []
    for l in LANGS:
        for k in EX:
            g = page(1200, 1000); g.goto(f'{PUB}?classroom=1&exp={k}&guide=1&lang={l}'); g.evaluate('document.fonts.ready'); g.emulate_media(media='print'); m = g.evaluate("()=>{const s=document.querySelector('.sheet'),t=s.getBoundingClientRect().top;return [s.scrollHeight<=s.clientHeight+1,document.querySelector('.key').getBoundingClientRect().bottom<=document.querySelector('.gsig').getBoundingClientRect().top]}")
            f = pathlib.Path(tempfile.gettempdir()) / 'edu-guide.pdf'; g.pdf(path=str(f), prefer_css_page_size=True); pages = len(re.findall(rb'/Type\s*/Page[^s]', f.read_bytes()))
            if m != [True, True] or pages != 1: over.append((l, k, m, pages))
            g.context.close()
    ok('교사용 가이드 3편 × 5개국어가 A4 한 장', not over, over)

    # QR → 휴대폰에서 같은 장면
    g = page(1440, 900); g.goto(f'{PUB}?kiosk=1&lang=ja'); g.click('.room[data-exp=migration]'); g.wait_for_timeout(300); [g.click('.steps .main') for _ in range(3)]; g.click('[data-qr]'); g.wait_for_timeout(300)
    im = cv2.imdecode(np.frombuffer(g.locator('.qr .code').screenshot(), np.uint8), 1); url = cv2.QRCodeDetector().detectAndDecode(im)[0]; ok('QR을 읽으면 지금 장면의 수업 주소', url == PUB + '?classroom=1&exp=migration&step=4&lang=ja', url)
    m = page(390, 844, is_mobile=True, has_touch=True); m.goto(url or PUB); m.wait_for_timeout(400); st = m.evaluate('EDU_APP.state()'); ok('휴대폰에서 같은 장면과 언어', [st['mode'], st['id'], st['step'], st['lang']] == ['class', 'migration', 3, 'ja'], st); m.context.close()
    # 뒤로 가기는 창만
    u0 = g.url; g.wait_for_timeout(400); g.go_back(); g.wait_for_timeout(500); ok('뒤로 가기는 QR 창만 닫는다', g.locator('.veil').count() == 0 and g.url == u0 and g.evaluate('EDU_APP.state().id') == 'migration', g.url); g.context.close()

    # 확실한 것만
    g = page(1440, 900); g.goto(f'{PUB}?classroom=1&lang=ko&exp=cheomseongdae&step=5'); g.wait_for_timeout(3500); a = g.evaluate('EDU_APP.ex().debug()'); g.click('[data-sure="1"]'); g.wait_for_timeout(200); z = g.evaluate('EDU_APP.ex().debug()')
    ok("'확실한 것만': 사다리와 사람이 사라지고 추정 카드 0", a['dashed'] == 3 and z['dashed'] == 0 and g.locator('.fact.est').count() == 0 and z['shown'] == a['shown'], (a, z))
    g.click('[data-sure="0"]'); g.click('[data-quiz]'); ok('배지 가리기: 답을 누르기 전에는 배지 0', g.locator('.panel .badge').count() == 0 and g.locator('[data-judge]').count() == 6); g.click('[data-judge="4-0,1"]'); ok('맞히면 배지와 결과가 나온다', g.locator('.panel .badge').count() == 1 and g.locator('.verdict').inner_text() == U['right'][0])
    g.evaluate("EDU_APP.open('extinction',2)"); g.wait_for_timeout(200); hid = '%' not in g.locator('.panel').inner_text(); g.click('[data-act=reveal]'); g.wait_for_timeout(200); ok('결과를 보기 전에는 답(%)이 보이지 않는다', hid and '81%' in g.locator('.panel').inner_text()); g.wait_for_timeout(5500); q = g.evaluate('EDU_APP.ex().debug()'); ok('페름기: 81마리가 가라앉고 15마리는 점선', q['down'] == 81 and q['mid'] == 15, q); ok('동작 검사 중 오류 0', not g.err and not g.out, (g.err, g.out)); g.context.close()

    # 3D 없는 기기, 임베드
    g = page(1440, 900); g.goto(f'{PUB}?kiosk=1&lang=ko&nogl=1'); g.evaluate("EDU_APP.open('cheomseongdae',4)"); g.wait_for_timeout(300); ok('3D가 안 되면 앞모습 그림', U['noGl'][0] in g.locator('.ctl').inner_text() and not g.err, g.err); g.context.close()
    g = page(1440, 900); g.goto(f'{PUB}?lang=ko'); g.click('[data-emb="exp,migration"]'); g.click('[data-emb="lang,zh-TW"]'); code = g.locator('#embCode').inner_text(); g.context.close()
    g = page(1200, 900); g.route('https://museum.example/', lambda r: r.fulfill(status=200, content_type='text/html', body='<!DOCTYPE html><meta charset=utf-8><body style="margin:0">' + code)); g.goto('https://museum.example/'); g.wait_for_timeout(1500); fr = next((f for f in g.frames if f.url.startswith(PUB)), None)
    ok('만든 코드가 다른 사이트에서 열린다', fr is not None and fr.evaluate('EDU_APP.state().lang') == 'zh-TW' and fr.locator('.room').count() == 1, code); fr.click('.room'); g.wait_for_timeout(600); ok('임베드 안에서 체험이 돌아간다', fr.evaluate('EDU_APP.state().id') == 'migration' and g.url == 'https://museum.example/' and not [e for e in g.err if 'sandbox' not in e], g.err); g.context.close()

    # 오프라인(서비스 워커)과 file://
    s, base = server(R); c = b.new_context(viewport={'width': 1440, 'height': 900}); g = c.new_page(); g.goto(base + '?kiosk=1'); g.evaluate('navigator.serviceWorker.ready.then(()=>1)'); g.wait_for_timeout(1500); s.shutdown(); s.server_close(); c.set_offline(True); fe = []; g.on('pageerror', lambda e: fe.append(str(e)))
    g.goto(base + '?kiosk=1&lang=ja'); g.wait_for_timeout(600); g.evaluate("EDU_APP.open('cheomseongdae',4)"); g.wait_for_timeout(1500); fonts = g.evaluate("[...document.fonts].filter(f=>f.status==='loaded').length"); ok('서버와 인터넷을 끊고 다시 열어도 돌아간다', g.evaluate('EDU_APP.ex().debug().shown') > 50 and fonts >= 3 and not fe, (fonts, fe)); c.close()
    c = b.new_context(viewport={'width': 1440, 'height': 900}); g = c.new_page(); fe = []; g.on('pageerror', lambda e: fe.append(str(e))); g.on('console', lambda m: fe.append(m.text) if m.type == 'error' else None); g.goto((R / 'index.html').as_uri() + '?kiosk=1&lang=ko'); g.wait_for_timeout(500); g.click('.room[data-exp=cheomseongdae]'); g.wait_for_timeout(2500); fonts = g.evaluate("[...document.fonts].filter(f=>f.status==='loaded').length"); g.click('[data-qr]'); t = g.locator('.qr').inner_text(); ok('USB에서 바로 열어도 돌아가고 QR 대신 안내가 나온다', not fe and fonts >= 2 and 'publicUrl' in t, (fe, fonts, t[:80])); c.close()

    # 60초 초기화와 언어 돌리기: 실제 시간으로 잰다
    g = page(1080, 1920); g.goto(f'{PUB}?kiosk=1'); seen = []
    for _ in range(64):
        l = g.evaluate('document.documentElement.lang')
        if not seen or seen[-1] != l: seen.append(l)
        if len(seen) > 5: break
        g.wait_for_timeout(500)
    ok('첫 화면의 언어가 다섯 가지로 저절로 바뀐다', seen[:5] == LANGS, seen)
    if not QUICK:
        g.click('.langs [data-lang="1"]'); g.click('.room[data-exp=extinction]'); g.click('[data-big]'); t0 = time.time(); warn = back = None; g.evaluate("window.__t=0")
        while time.time() - t0 < 70:
            a = time.time() - t0
            if warn is None and g.locator('.idle').count(): warn = a
            if g.evaluate('EDU_APP.state().id') is None: back = a; break
            g.wait_for_timeout(200)
        st = g.evaluate('EDU_APP.state()'); ok(f'알림 {warn and round(warn, 1)}초, 초기화 {back and round(back, 1)}초, 언어·글자 크기도 처음으로', warn and back and 49 < warn < 52 and 59 < back < 62 and st['lang'] == 'ko' and not st['big'], st)
        g.click('.room[data-exp=migration]'); g.wait_for_timeout(52000); had = g.locator('.idle').count(); g.click('.idle button'); g.wait_for_timeout(12000); ok("'계속 보기'를 누르면 이어진다", had == 1 and g.evaluate('EDU_APP.state().id') == 'migration')
    g.context.close(); b.close()
print('\n' + ('🔴 ' + str(len(bad)) + '건: ' + ', '.join(bad) if bad else '🟢 모두 통과')); sys.exit(bool(bad))
