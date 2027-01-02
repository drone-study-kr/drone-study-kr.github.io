# qa.py 가 불러 쓰는 조각: 탐험 ↔ 여행 모드, 연도 재생, 건설 과정. 따로 돌릴 때는 python3 one-earth/tools/qa.py --only=build
# 이름(page, rest, ok, clean, why, MEASURE, shot …)은 모두 qa.py 의 것이다
VISL = "l=>OE.items.every(x=>x.vis===(l==='landmark'?!!x.lm:l==='heritage'?x.category==='heritage'&&!x.lm:x.category===l))"
def buildup(pg, m): pg.wait_for_function('m=>OE.K.up(m)', arg=m, timeout=90000); rest(pg)
for w, h, touch in SIZES:
    print(f'\n■ 모드와 건설 과정 {w}×{h}'); tag = f'{w}x{h}'
    for l in LANGS:
        pg = page(w, h, 'lang=' + l, touch); pg.wait_for_function('document.getElementById("hint").hidden', timeout=60000); r = pg.evaluate(MEASURE)
        ok(f'{l} 탐험이 기본: 스위치, 재생 바가 보이고 겹침 0', clean(r) and pg.is_visible('#time') and pg.get_attribute('#mode [data-m=explore]', 'aria-checked') == 'true', why(r))
        pg.click('#mode [data-m=travel]'); rest(pg); pg.wait_for_function('document.getElementById("hint").hidden', timeout=60000); pg.wait_for_timeout(300); r = pg.evaluate(MEASURE); v = pg.evaluate("OE.items.every(x=>x.vis===['heritage','art','museum','port'].includes(x.category))&&document.getElementById('time').hidden&&/mode=travel/.test(location.search)"); ok(f'{l} 여행: 문화재 · 명화 · 박물관 · 랜드마크 · 항구만 남는다', clean(r) and v, why(r))
        if l == 'ko': shot(pg, tag + '-7-travel.jpg')
        R = []
        for c in LAYERS:
            pg.evaluate("c=>{OE.layer('all',false);OE.layer(c,true)}", c); rest(pg); pg.evaluate("document.getElementById('hint').hidden=true"); pg.wait_for_timeout(150); r = pg.evaluate(MEASURE); v = pg.evaluate(VISL, c); (R.append([c, why(r), v]) if not (clean(r) and v) else None)
        ok(f'{l} 층 5개를 하나씩 켜면 그것만 보인다', not R, R[:2])
        pg.evaluate("OE.layer('all',false)"); rest(pg); r = pg.evaluate(MEASURE); ok(f'{l} 모두 끄면 0점, 안내 글이 뜬다', clean(r) and pg.evaluate("OE.items.every(x=>!x.vis)&&!document.getElementById('hint').hidden"), why(r))
        pg.evaluate("OE.layer('all',true);OE.mode('explore')"); rest(pg); pg.evaluate("document.getElementById('hint').hidden=true"); R = []
        for m in (BUILDS if l == 'ko' else ('giza', 'notredame', 'eiffel') if l in ('en', 'zh-TW') else ('parthenon', 'colosseum', 'pantheon')):
            pg.evaluate('m=>OE.build(m,0)', m); buildup(pg, m)
            for i, p0 in enumerate((.1, .4, .75, 1)):
                pg.evaluate('p=>{const r=document.getElementById("bR");r.value=p*1000;r.dispatchEvent(new Event("input"))}', p0); pg.wait_for_timeout(450); r = pg.evaluate(MEASURE); q = pg.evaluate("""([m,i])=>{const L=[...document.querySelectorAll('#bL button')],b=document.querySelector('.lb.b:not([hidden])'),e=OE.M.alt(m),t=e.parts.reduce((s,q)=>s+q[0].drawRange.count/3,0);return {step:L.findIndex(x=>x.hasAttribute('aria-current')),name:b&&b.firstChild.textContent===L[i].textContent,note:document.getElementById('bD').textContent.length>5,tris:t,near:!OE.M.near}}""", [m, i])
                if not (clean(r) and q['step'] == i and q['name'] and q['note'] and q['near']): R.append([m, i, why(r), q])
                if l == 'ko' and m in ('pantheon', 'eiffel') and i in (1, 2): shot(pg, f'{tag}-8-build-{m}-{i + 1}.jpg')
            pg.click('#bN'); pg.wait_for_timeout(300)
            if not pg.evaluate("!OE.S.b&&!document.querySelector('.lb.b:not([hidden])')&&!document.getElementById('bG').hidden"): R.append([m, '닫기'])
        ok(f'{l} 건설 과정 네 단계: 단계 표시와 모형 위 이름표가 같고 겹침 · 잘림 0', not R, R[:3]); pg.evaluate('OE.close()'); rest(pg)
        R = []
        for y in (-2570, -443, 76, 600, 122, 1250, 1888.4, 1700):
            pg.evaluate('y=>OE.seek(OE.yearU(y))', y); m = pg.evaluate('OE.TL.sel'); (buildup(pg, m) if m else rest(pg)); r = pg.evaluate(MEASURE); v = pg.evaluate("y=>OE.items.every(x=>!x.vis||(x.m&&OE.K.has(x.m)?OE.K.info(x.m).y0:x.year)<=y+.5)&&!!OE.TL.sel===Object.values({a:[-2580,-2560],b:[-447,-438],c:[72,80],d:[118,125],e:[1163,1345],f:[1887,1889]}).some(q=>y>=q[0]&&y<q[1])", y)
            if not (clean(r) and v): R.append([y, why(r), v])
            if l == 'ko' and y == 1250: shot(pg, tag + '-9-timeline-notredame.jpg')
        ok(f'{l} 연도 막대: 아직 오지 않은 해의 것은 없고, 공사 중인 해에는 그 모형이 선다', not R, R[:3]); ok(f'{l} JS 오류 0 · 4xx 0', not pg.errs, pg.errs[:3]); pg.context.close()

if ONE and ONE != '1440x900': raise SystemExit(print(f'\n{n - len(bad)}/{n} 통과', bad) or bool(bad))   # 나눠 돌릴 때 아래는 한 번만
print('\n■ 재생'); pg = page(1440, 900, 'lang=ko&gfx=ultra')
ok('연도와 단계: 착공 · 완공이 자료와 같다', pg.evaluate("B=>Object.keys(B).every(k=>{const d=OE.K.info(k);return d.y0===B[k][0]&&d.y1===B[k][1]&&Math.round(OE.K.year(k,0)-.49)<=d.y0+1&&Math.floor(OE.K.year(k,1))===d.y1})", {k: list(v) for k, v in BUILDS.items()}))
pg.evaluate("OE.build('parthenon',0)"); buildup(pg, 'parthenon'); T = [pg.evaluate("p=>{OE.build('parthenon',p);return OE.M.alt('parthenon').parts.reduce((s,q)=>s+q[0].drawRange.count/3,0)}", v / 20) for v in range(21)]; ok('건설 화면의 제목 칸에 스크롤 막대가 생기지 않는다(검사 브라우저는 막대를 숨기므로 값으로 본다)', pg.evaluate("(()=>{const c=document.getElementById('cB');return c.scrollHeight<=c.clientHeight||getComputedStyle(c).overflowY==='visible'})()")); ok('짓는 만큼만 그린다(삼각형이 단계를 따라 는다)', all(a <= b2 for a, b2 in zip(T, T[1:])) and T[0] < T[-1] * .2, f'{T[0]:,.0f} → {T[10]:,.0f} → {T[-1]:,.0f}')
pg.evaluate("OE.build('parthenon',0)"); rest(pg); pg.click('#bP'); pg.wait_for_timeout(1500); a = pg.evaluate('OE.S.b.p'); ok('카드의 ▶ 로 이어 짓는다', a > 0 and pg.evaluate('OE.S.b.play'), round(a, 3)); pg.click('#bP'); a = pg.evaluate('OE.S.b.p'); pg.wait_for_timeout(600); ok('멈추면 그 자리', pg.evaluate('OE.S.b.p') == a); pg.click('#bL button:nth-child(3)'); pg.wait_for_timeout(300); ok('단계 단추로 그 단계 끝으로', .8 < pg.evaluate('OE.S.b.p') < .85); u = pg.url; ok('주소에 담긴다', 'build=1' in u and 'item=parthenon' in u); pg.go_back(); pg.wait_for_timeout(700); ok('뒤로 가기 = 카드만 닫힌다(S23)', not pg.is_visible('#card') and '/one-earth/' in pg.url and pg.evaluate("!OE.S.b&&OE.K.now('parthenon')===undefined"))
rest(pg); pg.click('#tP'); pg.wait_for_timeout(1200); ok('▶ 는 기원전 3000년에서 시작하고 나라 목록이 물러난다', pg.evaluate('OE.TL.play&&OE.TL.y<-2400') and not pg.is_visible('#lands'), pg.inner_text('#tY')); pg.wait_for_function("OE.TL.sel==='giza'&&OE.TL.p>.2&&!OE.G.flying()", timeout=120000); s = pg.evaluate('[OE.G.stats.calls,OE.TL.p,OE.M.alt("giza")!==null]'); ok('공사 구간에서 그 자리로 날아가 짓는다', s[2] and s[0] <= 9, s); pg.click('#tP'); a = pg.evaluate('OE.TL.u'); pg.wait_for_timeout(700); ok('멈추면 그 해에 머문다', pg.evaluate('OE.TL.u') == a and pg.is_visible('#lands'))
x, y = pg.evaluate("(()=>{const b=OE.M.boxes.find(b=>b.id==='giza');return [b.x,b.y]})()"); pg.mouse.click(x, y); pg.wait_for_timeout(900); ok('짓는 중인 모형을 누르면 그만큼 지은 채 카드가 열린다', pg.evaluate("OE.S.b&&OE.S.b.id==='giza'&&OE.S.b.p>.15")); pg.keyboard.press('Escape'); rest(pg); ok('닫으면 멈춘 해로 돌아간다', pg.evaluate("OE.TL.sel==='giza'&&OE.TL.y<-2500"))
pg.evaluate("OE.seek(OE.TL.seg.find(q=>q.id==='giza').u1-.002);OE.play()"); pg.wait_for_function("OE.TL.sel===null&&OE.TL.y>-2500", timeout=120000); ok('완공 뒤에는 지구본으로 물러나 다음 해로 이어진다', pg.evaluate('OE.TL.play')); pg.evaluate("OE.seek(.9995)"); pg.wait_for_function('!OE.TL.play&&OE.TL.y===null', timeout=60000); ok('끝나면 지금으로, 모두 보인다', pg.evaluate("OE.items.filter(x=>x.vis).length>400"))
for m in BUILDS: pg.evaluate('m=>OE.build(m,1)', m); buildup(pg, m)
s = pg.evaluate('[OE.M.stats().layers,OE.K.stats().length,OE.M.stats().error,OE.K.stats()]'); ok('여섯 점을 모두 열어도 무늬 층이 남고 두 점만 기억한다', s[0] <= 84 and s[1] <= 2 and not s[2], s[:2]); ok('오류 0', not pg.errs, pg.errs[:3]); pg.context.close()
pg = page(1440, 900, 'lang=ko&mode=travel&layers=museum'); ok('?mode= · ?layers= 주소로 바로 열린다', pg.evaluate("OE.S.mode==='travel'&&OE.items.filter(x=>x.vis).every(x=>x.category==='museum')&&OE.items.some(x=>x.vis)")); pg.evaluate("OE.open('art-monalisa')"); pg.wait_for_timeout(400); ok('꺼 둔 층의 항목을 열면 그 층이 켜진다', pg.evaluate("OE.S.on.art&&OE.S.item.id==='art-monalisa'")); pg.evaluate("OE.open('naval-salamis')"); pg.wait_for_timeout(400); ok('사건을 열면 탐험 모드로 옮긴다', pg.evaluate("OE.S.mode==='explore'&&OE.S.item.vis")); pg.context.close()
pg = page(390, 844, 'lang=ko&item=eiffel&build=1', True, reduced_motion='reduce'); buildup(pg, 'eiffel'); pg.wait_for_function('OE.S.b&&OE.S.b.p>=.2', timeout=60000); ok('동작 줄이기에서는 단계마다 한 번에 넘어간다', pg.evaluate('[.2,.5,.85,1].includes(OE.S.b.p)')); ok('오류 0', not pg.errs, pg.errs[:3]); pg.context.close()
pg = page(844, 390, 'lang=ko&clean=1&item=pantheon&build=1', True); buildup(pg, 'pantheon'); ok('?clean=1 촬영 화면: 조작 요소 없이 짓는다', pg.evaluate("['#top','#mode','#cats','#lands','#time','#card'].every(s=>getComputedStyle(document.querySelector(s)).display==='none')") and pg.evaluate('!!OE.M.alt("pantheon")')); pg.context.close()
