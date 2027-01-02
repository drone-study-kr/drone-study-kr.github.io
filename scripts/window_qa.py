#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""S42 창 공통 조절 검사(assets/shell/usn-window.js). 창과 3D 무대의 명도 · 크기 · 최소화를 실제로 눌러 본다.

    python3 scripts/window_qa.py                         연결한 편 전부
    python3 scripts/window_qa.py --only one-earth        한 편
    python3 scripts/window_qa.py --shot 폴더              화면도 저장
    python3 scripts/window_qa.py --selftest              판정 코드 자가 점검(브라우저 없이)

세 화면(390×844 · 844×390 · 1440×900) × 5개국어에서 창을 하나씩 열어 다음을 위반으로 본다.
  ① [− ↺ +][명도]가 창의 왼쪽 아래에 이 차례로 있지 않거나, 누르는 자리가 40×40px 보다 작거나, 가려져 눌리지 않는다. [_]가 오른쪽 위 [×]의 바로 왼쪽에 없다
  ② 눌러도 크기 · 명도가 바뀌지 않거나, ↺ 와 명도 숫자를 눌러도 처음으로 돌아가지 않는다. 명도를 가장 어둡게 · 밝게 해도 글의 명암비가 4.5:1 에 못 미친다
  ③ 최소화하면 [↺ 제목] 탭이 생기지 않거나, 탭을 눌러도 같은 창이 같은 자리 · 크기 · 읽던 곳으로 돌아오지 않는다
  ④ 창이 서명을 덮거나(S28 · H04) 서명이 움직인다. 창 밑에 지구본의 이름표가 깔린다. 창 · 탭 · 무대 묶음이 다른 단추나 글과 겹친다
  ⑤ 조작하는 동안 pause() 가 불리거나 재생 시각이 뒤로 가거나 멈춘다(S35). 뒤로 가기(S23)의 칸이 창 수와 다르다
usan_qa.py 가 이 파일을 불러 --spec 과 전체 검사에 함께 쓴다. 연결하는 편은 한 편씩 사람의 승인을 받아 PAGES 에 더한다."""
import argparse, asyncio, os, re, sys
sys.dont_write_bytecode = True

VIEWS = [(390, 844), (844, 390), (1440, 900)]
LANGS = ('ko', 'en', 'ja', 'zh-TW', 'zh-CN')
HIT, RATIO, MOVE = 40, 4.5, 1.5                                  # 누르는 자리(px) · 글 명암비 · 돌아온 자리의 허용 오차(px)
# 편: 준비됐는지, 창(아이디 → 여는 법 · 글을 재는 곳), 무대 묶음을 보이게 하는 법
PAGES = {
    'roman-empire-map.html': dict(
        ready="window.USN_WIN && USN_WIN.state().stage && USN_WIN.state().wins.length >= 2 && window.USN_HERITAGE && USN_HERITAGE.state().ready && window.USN_PEOPLE && USN_PEOPLE.count() && !document.documentElement.classList.contains('us-boot') && document.querySelector('#zen .z-year').textContent",
        wins={'zen-study': ("USN_ZEN.sheet('study')", '#zen-study .ctitle,#zen-study .lede,#zen-study .kicker'), 'zen-tl': ("USN_ZEN.sheet('tl')", '#zen-tl .z-list i,#zen-tl .z-list span'), 'her': ("USN_HERITAGE.open('colosseum')", '.usn-her-n,.usn-her-y,.usn-her-d,.usn-her-s'),
              'her|who': ("USN_PEOPLE.open('caesar')||USN_PEOPLE.open(Object.keys(USN_PEOPLE.data()).find(k=>/lbrutus|camillus|pyrrhus/.test(k)))", '.usn-her-n,.usn-her-y,.usn-her-d,.usn-her-s'), 'people': ("USN_PEOPLE.list()", '.usn-pp-h div,.usn-pp-h small,.usn-pp-y b,.usn-pp-y span,.usn-pp-r span')},
        clear="USN_ZEN.sheet('');USN_HERITAGE.close();USN_PEOPLE.close();USN_ZEN.wake()", explore=True, wake='USN_ZEN.wake()',
        size="MV2.current() === 'explore' ? 1 / (EXPLORATION_GLOBE.v2.pose()[2] - 1) : parseFloat(document.querySelector('#zen .usn-zoom button:nth-child(2)').textContent)",
        play="document.querySelector('#gvPlay').click()", clock="(() => { const s = USAN_DGATE.state(), a = document.querySelector('#docentAudio'); return a && !a.paused ? ['a' + s.scene, a.currentTime, true] : ['g' + s.scene, s.pct, s.playing]; })()"),
    'one-earth/index.html': dict(
        ready="window.USN_WIN && USN_WIN.state().stage && window.OE && document.documentElement.classList.contains('ready') && !document.getElementById('usLoader')",
        wins={'oe-sheet': ("OE.land('IT','')", '#sT,#sS,#sL b,#sL span'), 'oe-card': ("OE.open('colosseum')", '#cT,#cY,#cD,#cG span,#cK span')},
        clear="OE.close()", explore=False, run=['OE.play()', '[OE.TL.u, OE.TL.play]'], rest="OE.idle()", size="1 / OE.G.pose.d"),
}

HOOK = "window.__paused=0;(()=>{const P=HTMLMediaElement.prototype,f=P.pause;P.pause=function(){if(window.__watch&&!this.paused)window.__paused++;return f.apply(this,arguments)};})();try{localStorage.setItem('usannote_map_tut_v1','1')}catch(e){}"
COMMON = r"""const W=innerWidth,H=innerHeight,vis=e=>{if(!e||!e.getClientRects().length)return false;let o=1;for(let n=e;n&&n.nodeType===1;n=n.parentElement){const c=getComputedStyle(n);if(c.visibility==='hidden'||c.display==='none')return false;o*=+c.opacity;if(o<.1)return false}return true},
 box=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(v=>Math.round(v*10)/10)},hit=e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return [[0,0],[-15,0],[15,0],[0,-15],[0,15]].every(([a,b])=>{const t=document.elementFromPoint(x+a,y+b);return !!t&&(t===e||e.contains(t))})},
 nm=e=>(e.id?'#'+e.id:'.'+String(e.className.baseVal??e.className).trim().split(' ')[0])+' "'+(e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,14)+'"';"""
# 창 하나의 모양
LOOK = "id=>{" + COMMON + r"""const e=document.querySelector('.usn-win[data-usn-win="'+id+'"]');if(!vis(e))return null;const f=e.querySelector('.usn-win-f'),g=f&&[...f.querySelectorAll('.usn-win-g button')],l=f&&f.querySelector('[data-w=lum]'),m=e.querySelector('[data-w=min]'),x=e.querySelector('[data-usn-close]'),s=document.querySelector('.usn-wm');
 const one=b=>b&&vis(b)?{b:box(b),hit:hit(b)||b.disabled}:null;return {W,H,box:box(e),size:(g||[]).map(one),lum:one(l),min:one(m),close:one(x),sign:s?box(s):null,foot:f?box(f):null,inner:f?f.scrollWidth-f.clientWidth:0,level:f?[...f.querySelectorAll('.usn-win-g button,[data-w=lum]')].filter(vis).map(b=>{const s=b.querySelector('svg');if(s)return (s.getBoundingClientRect().top+s.getBoundingClientRect().bottom)/2;const c=getComputedStyle(b,'::before'),r=b.getBoundingClientRect();return c.position==='absolute'?(r.top+r.bottom)/2:r.top+parseFloat(c.height)/2}):[],under:[...document.querySelectorAll('.lb')].filter(vis).filter(t=>{const a=box(t),z=box(e);return Math.min(a[2],z[2])-Math.max(a[0],z[0])>2&&Math.min(a[3],z[3])-Math.max(a[1],z[1])>2}).map(t=>t.textContent.slice(0,12)),k:+(e.style.getPropertyValue('--usn-w-k')||1)}}"""
# 화면 위에 떠 있는 탭 · 무대 묶음이 다른 단추 · 글과 겹치는지. 지도 그림 안의 지명 · 핀은 그림이 비켜 서는 것이라 따로 본다
LAP = "()=>{" + COMMON + r"""const mine=[...document.querySelectorAll('#usnWin .usn-tab,#usnWin .usn-stg')].filter(vis),out=[],cap=window.USN_CAP&&USN_CAP.rect&&USN_CAP.rect('cap');
 const other=[...document.querySelectorAll('button,a[href],input,.usn-wm,.usn-src,#zen .z-now,#zen .z-bar,.usn-scene-note,#speechBar.on,#ttl,#mode,#time,#hint,#note,.pane,.lb,#aT,#aM,.z-sheet,.usn-her,.usn-pp-w')].filter(e=>!e.closest('#usnWin,#globeOverlay,.globe-overlay,.usn-hk')&&vis(e)&&(r=>r.width>4&&r.height>4)(e.getBoundingClientRect()));
 const cut=e=>{let a=box(e);for(let n=e.parentElement;n&&n!==document.body;n=n.parentElement){const c=getComputedStyle(n);if(/hidden|auto|scroll/.test(c.overflowX+c.overflowY)){const q=box(n);a=[Math.max(a[0],q[0]),Math.max(a[1],q[1]),Math.min(a[2],q[2]),Math.min(a[3],q[3])]}}return a};
 const on=(a,b)=>Math.min(a[2],b[2])-Math.max(a[0],b[0])>1&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>1;
 mine.forEach((m,i)=>{const a=box(m);if(a[0]<-1||a[1]<-1||a[2]>W+1||a[3]>H+1)out.push(nm(m)+' 화면 밖');other.forEach(e=>{if(on(a,cut(e)))out.push(nm(m)+' × '+nm(e))});if(cap&&on(a,[cap.l,cap.t,cap.r,cap.b]))out.push(nm(m)+' × 자막');mine.slice(i+1).forEach(n=>{if(on(a,box(n)))out.push(nm(m)+' × '+nm(n))});
  m.querySelectorAll('span').forEach(s=>{if(s.closest('.usn-tab')&&s.scrollWidth>s.clientWidth+1)out.push(nm(m)+' 글자 잘림')})});
 const st=document.querySelector('#usnWin .usn-stg');return {out,tabs:[...document.querySelectorAll('#usnWin .usn-tab')].filter(vis).map(t=>({b:box(t),t:t.textContent,hit:hit(t)})),stage:vis(st)?{W,H,box:box(st),btn:[...st.querySelectorAll('button')].filter(vis).map(b=>({k:b.dataset.w,b:box(b),hit:hit(b)||b.disabled}))}:null,sign:(s=>s?box(s):null)(document.querySelector('.usn-wm')),x:document.scrollingElement.scrollWidth-W}}"""
# 글과 그 바탕의 명암비. 명도 필터는 글과 바탕에 똑같이 곱해지므로 셈으로 더한다(sRGB 값에 곱하고 255 에서 자른다)
INK = "([id,sel,lum])=>{" + COMMON + r"""const E=document.querySelector('.usn-win[data-usn-win="'+id+'"]'),num=v=>{const m=(v||'').match(/[\d.]+/g)||[0,0,0,0];return [+m[0],+m[1],+m[2],m.length>3?+m[3]:1]},L=c=>c.slice(0,3).reduce((s,v,i)=>{v=Math.min(255,v*lum/100)/255;return s+[.2126,.7152,.0722][i]*(v<=.03928?v/12.92:((v+.055)/1.055)**2.4)},0);
 let low=[99,''];for(const e of document.querySelectorAll(sel)){if(!vis(e)||!e.textContent.trim())continue;let bg=null;for(let n=e;n&&!bg;n=n.parentElement){const c=getComputedStyle(n),b=num(c.backgroundColor);if(b[3]>.5)bg=b;else if(/rgba?\(/.test(c.backgroundImage)&&/gradient/.test(c.backgroundImage)){const q=[...c.backgroundImage.matchAll(/rgba?\([^)]*\)/g)].map(m=>num(m[0])).filter(q=>q[3]>.5);if(q.length)bg=q[0]}if(n===E)break}
  if(!bg)continue;const a=L(num(getComputedStyle(e).color)),b=L(bg),r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(r<low[0])low=[Math.round(r*100)/100,e.textContent.trim().slice(0,12)]}return low}"""


def judge(d):
    """LOOK 이 잰 창 → 위반"""
    bad = []
    if not d:
        return ['창이 열리지 않음']
    b, size = d['box'], d['size']
    if len(size) != 3 or not all(size) or not d['lum']:
        return ['왼쪽 아래의 [− ↺ +][명도] 가 모두 보이지 않음']
    row = [x['b'] for x in size + [d['lum']]]
    if row[0][0] - b[0] > 32 or b[3] - row[0][3] > 16:
        bad.append('크기 단추가 창의 왼쪽 아래에 없음(왼쪽 %.0fpx · 아래 %.0fpx)' % (row[0][0] - b[0], b[3] - row[0][3]))
    if any(p[2] > q[0] + 1 for p, q in zip(row, row[1:])):
        bad.append('단추의 차례가 − ↺ + 명도 가 아님')
    if not d['min'] or not d['close'] or not 0 <= d['close']['b'][0] - d['min']['b'][2] <= 12 or b[2] - d['close']['b'][2] > 24 or d['min']['b'][1] - b[1] > 24:
        bad.append('오른쪽 위에 [_][×] 가 나란히 있지 않음')
    for n, x in zip('−↺+☀_', size + [d['lum'], d['min']]):
        if x and (min(x['b'][2] - x['b'][0], x['b'][3] - x['b'][1]) < HIT - .5 or not x['hit']):
            bad.append('%s 누르는 자리 %.0f×%.0f 이거나 가려짐' % (n, x['b'][2] - x['b'][0], x['b'][3] - x['b'][1]))
    if b[0] < -1 or b[1] < -1 or b[2] > d['W'] + 1 or b[3] > d['H'] + 1:
        bad.append('창이 화면 밖으로 나감 %s' % b)
    s = d['sign']
    if s and min(b[2], s[2]) - max(b[0], s[0]) > 1 and min(b[3], s[3]) - max(b[1], s[1]) > 1:
        bad.append('창이 서명을 덮음')
    bad += ['창 밑에 이름표가 깔림: ' + ', '.join(d['under'][:3])] if d['under'] else []
    bad += ['아래 줄의 아이콘 높이가 %.0fpx 어긋남' % (max(d['level']) - min(d['level']))] if d['level'] and max(d['level']) - min(d['level']) > 1.5 else []
    return bad + (['왼쪽 아래 줄이 창보다 넓음'] if d['inner'] > 1 else [])


def judge_stage(s):
    """LAP 이 잰 무대 묶음 → 위반"""
    if not s:
        return ['무대 묶음이 보이지 않음']
    bad, b = [], s['box']
    if (b[0] + b[2]) / 2 > s['W'] * .5 or (b[1] + b[3]) / 2 < s['H'] * .55:
        bad.append('무대 묶음이 왼쪽 아래에 없음 %s' % b)
    if [x['k'] for x in s['btn']] != ['less', 'home', 'more', 'lum', 'min']:
        bad.append('무대 묶음의 단추가 − ↺ + 명도 _ 가 아님')
    return bad + ['무대 %s 가 작거나 가려짐' % x['k'] for x in s['btn'] if min(x['b'][2] - x['b'][0], x['b'][3] - x['b'][1]) < HIT - .5 or not x['hit']]


_b = lambda x, y, w=44, h=44, hit=True: dict(b=[x, y, x + w, y + h], hit=hit)
GOOD = dict(W=390, H=844, box=[8, 400, 382, 800], size=[_b(14, 755), _b(58, 755), _b(102, 755)], lum=_b(146, 755), min=_b(290, 403), close=_b(334, 403), sign=[270, 808, 378, 834], foot=[8, 755, 382, 800], inner=0, k=1, level=[777, 777, 777, 777], under=[])
BAD = dict(GOOD, box=[8, 400, 382, 850], size=[_b(200, 410), _b(150, 410, 30, 30), _b(244, 410)], min=_b(60, 403), inner=9, level=[770, 777], under=['로마'])
STAGE = dict(W=390, H=844, box=[8, 800, 228, 844], btn=[dict(_b(8 + 44 * i, 800), k=k) for i, k in enumerate(('less', 'home', 'more', 'lum', 'min'))])


def selftest():
    fail = [n for n, v in (('정상 창', not judge(GOOD)), ('나쁜 창', len(judge(BAD)) == 9), ('빈 창', judge(None) and judge(dict(GOOD, lum=None))), ('정상 무대', not judge_stage(STAGE)),
                           ('나쁜 무대', len(judge_stage(dict(STAGE, box=[250, 100, 380, 144], btn=STAGE['btn'][:3] + [dict(_b(0, 0, 20, 20), k='lum')]))) == 3)) if not v]
    print('S42 자가 점검 %s' % ('실패: %s %s' % (', '.join(fail), judge(BAD)) if fail else '통과 (5종)'))
    return not fail


NEVER = re.compile(r"\.pause\(|\.seek\(|currentTime\s*=|new Event\(.resize|pushState|history\.(?:back|go)|usannote\.com</|UsanLogoLive|UsanWatermark")
NEED = ("'usannote_win_v1'", 'BMIN=75', 'BMAX=130', "'less','home','more'", "btn('min'", 'usn-tab', 'prefers-reduced-motion')


def static(root):
    """브라우저 없이: 파일이 있고, 재생 · 방문 기록 · 서명을 건드리지 않으며, 승인한 편에만 같은 ?v= 로 붙어 있다"""
    import glob
    bad, f, ver = [], os.path.join(root, 'assets/shell/usn-window.js'), set()
    s = open(f, encoding='utf-8').read() if os.path.isfile(f) else ''
    bad += ['assets/shell/usn-window.js: ' + x for x in (['"%s" 없음' % n for n in NEED if n not in s] if s else ['파일 없음'])]
    m = NEVER.search(re.sub(r'/\*.*?\*/', '', s, flags=re.S))
    bad += ['assets/shell/usn-window.js: 재생 · 방문 기록 · 서명을 건드리는 코드 %s' % m[0]] if m else []
    for g in sorted(glob.glob(os.path.join(root, '**', '*.html'), recursive=True)):
        rel = os.path.relpath(g, root).replace(os.sep, '/')
        if rel.split('/')[0] in ('_backup', 'qa_out', 'node_modules'):
            continue
        v = re.findall(r'shell/usn-window\.js\?v=([\w.]+)', open(g, encoding='utf-8', errors='replace').read())
        ver |= set(v)
        bad += ['%s: usn-window.js 를 한 번 부르지 않음(%d번)' % (rel, len(v))] if rel in PAGES and len(v) != 1 else ['%s: 승인하지 않은 편에 창 공통 조절이 붙음' % rel] if rel not in PAGES and v else []
    bad += ['%s: 파일 없음' % x for x in PAGES if not os.path.isfile(os.path.join(root, x))]
    return bad + (['usn-window.js 의 ?v= 가 다름: %s' % ' · '.join(sorted(ver))] if len(ver) > 1 else [])


async def page_scan(pw, base, path, chrome='', shot='', log=None, langs=LANGS, views=VIEWS):
    P, bad = PAGES[path], []
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'], executable_path=chrome or None)
    try:
        for w, h in views:
            touch = w < 1000
            c = await b.new_context(viewport=dict(width=w, height=h), locale='ko-KR', is_mobile=touch, has_touch=touch)
            await c.add_init_script(HOOK)
            for l in langs:
                p, errs, at = await c.new_page(), [], '%d×%d %s' % (w, h, l)
                p.on('pageerror', lambda e: errs.append('pageerror ' + str(e)[:160]))
                p.on('console', lambda m: errs.append('콘솔 오류 ' + m.text[:160]) if m.type == 'error' and 'ERR_' not in m.text and 'Failed to load' not in m.text else None)
                p.on('response', lambda r: errs.append('%d %s' % (r.status, r.url)) if r.status >= 400 and base in r.url else None)
                R = []
                add = lambda xs, pre='': R.extend('%s: %s%s' % (at, pre, x) for x in xs)
                await p.route(lambda u: base not in u and not u.startswith(('blob:', 'data:')), lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))
                # 앞 언어에서 남은 값 없이 처음 온 사람처럼 연다
                await p.goto(base.rstrip('/') + '/robots.txt')
                await p.evaluate("l=>{localStorage.removeItem('usannote_win_v1');localStorage.removeItem('usannote_capbox_v1');localStorage.setItem('usan_lang',l)}", l)
                await p.goto(base.rstrip('/') + '/' + path.replace('index.html', '') + '?lang=' + l, wait_until='load', timeout=180000)
                await p.wait_for_function(P['ready'], timeout=180000)
                await p.wait_for_timeout(1200)

                async def rest(ms=700):
                    await p.wait_for_timeout(ms)
                    if P.get('rest'):
                        await p.wait_for_function(P['rest'], timeout=120000)
                        await p.wait_for_timeout(350)

                async def steady(js, arg, ok, n=6):
                    """느린 서버에서 움직임이 끝나기를 기다린다. 여섯 번 모두 어기면 진짜다"""
                    v = None
                    for _ in range(n):
                        if P.get('wake'):                            # 재생 중에는 3초 뒤 조작이 물러난다(S40). 사람이 만진 것처럼 깨운 뒤 잰다
                            await p.evaluate(P['wake'])
                            await p.wait_for_timeout(80)
                        v = await p.evaluate(js, arg) if arg is not None else await p.evaluate(js)
                        if ok(v):
                            break
                        await p.wait_for_timeout(450)
                    return v
                tap = lambda s: p.evaluate("([s,k])=>{document.querySelector(s).click();if(k)(0,eval)(k)}", [s, P.get('wake')])   # 손가락은 누를 때마다 화면을 깨운다
                snap = (lambda n: p.screenshot(path=os.path.join(shot, '%s_%d_%s_%s.png' % (path.split('/')[0].replace('.html', ''), w, l, n)))) if shot else None
                sign0 = (await p.evaluate(LAP))['sign']
                if P.get('play') and l == langs[0]:                # 재생하면서 모든 조작을 한다
                    for _ in range(4):                             # 이미 재생 중이면 누르지 않는다
                        if (await p.evaluate(P['clock']))[2]:
                            break
                        await p.evaluate(P['play'])
                        await p.wait_for_timeout(1500)
                    await p.evaluate('()=>{window.__watch=1}')
                    t0 = await p.evaluate(P['clock'])
                for i0, (js, ink) in P['wins'].items():
                    i = i0.split('|')[0]                              # 같은 창을 쓰는 다른 내용(her|who = 인물)
                    q = '.usn-win[data-usn-win="%s"] ' % i
                    await p.evaluate(js)
                    await rest()
                    d = await steady(LOOK, i, lambda v: not judge(v))
                    o = judge(d)
                    add(o, i + ' ')
                    if snap:
                        await snap(i)
                    if o and (not d or len(d['size']) != 3 or not d['lum']):
                        await p.evaluate(P['clear'])
                        continue
                    for v in (75, 130):
                        r = await p.evaluate(INK, [i, ink, v])
                        add(['명도 %d%%에서 글 명암비 %.2f "%s"' % (v, r[0], r[1])] if r[0] < RATIO else [], i + ' ')
                    # 크기: + 로 커지고 ↺ 로 돌아온다
                    g = q + '.usn-win-g button:nth-child(%d)'
                    await tap(g % 3)
                    await tap(g % 3)
                    await p.wait_for_timeout(450)
                    e = await steady(LOOK, i, lambda v: not judge(v))
                    add(judge(e), i + ' 크게: ')
                    add(['+ 를 눌러도 커지지 않음(%s → %s)' % (d['k'], e['k'])] if not e['k'] > d['k'] else [], i + ' ')
                    if snap:
                        await snap(i + '-big')
                    await tap(g % 2)
                    await p.wait_for_timeout(450)
                    f = await steady(LOOK, i, lambda v: v and abs(v['k'] - 1) < .01 and max(abs(x - y) for x, y in zip(v['box'], d['box'])) <= MOVE)
                    add(['↺ 를 눌러도 처음 크기로 돌아가지 않음 %s → %s' % (d['box'], f and f['box'])] if not f or abs(f['k'] - 1) > .01 or max(abs(x - y) for x, y in zip(f['box'], d['box'])) > MOVE else [], i + ' ')
                    # 명도: 막대로 바뀌고 숫자를 누르면 100%
                    await tap(q + '[data-w=lum]')
                    lit = "([q,v])=>{const r=document.querySelector(q+'.usn-win-l input');if(v){r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}))}else document.querySelector(q+'.usn-win-v').click();return [getComputedStyle(document.querySelector(q.trim())).filter,USN_WIN.light('win'),r.getBoundingClientRect().width]}"
                    a = await p.evaluate(lit, [q, 80])
                    add(['명도 막대가 듣지 않음 %s' % a] if a[0] != 'brightness(0.8)' or a[1] != 80 or a[2] < 60 else [], i + ' ')
                    add(judge(await p.evaluate(LOOK, i)), i + ' 명도 막대: ')
                    a = await p.evaluate(lit, [q, 0])
                    add(['숫자를 눌러도 명도가 100%%로 돌아가지 않음 %s' % a] if a[0] != 'none' or a[1] != 100 else [], i + ' ')
                    await tap(q + '[data-w=lum]')
                    # 최소화 → 탭 → 제자리
                    top = "([i,v])=>{const e=[...document.querySelectorAll('.usn-win[data-usn-win=\"'+i+'\"] *')].filter(e=>e.scrollHeight>e.clientHeight+8&&/auto|scroll/.test(getComputedStyle(e).overflowY))[0];if(!e)return 0;if(v)e.scrollTop=v;return Math.round(e.scrollTop)}"
                    s0 = await p.evaluate(top, [i, 40])
                    dep = await p.evaluate("()=>USN_BACK.open().length")
                    await tap(q + '[data-w=min]')
                    await rest(600)
                    L = await steady(LAP, None, lambda v: not v['out'] and v['tabs'])
                    add(['최소화해도 [↺ 제목] 탭이 하나가 아님(%d)' % len(L['tabs'])] if len(L['tabs']) != 1 or not L['tabs'][0]['t'].strip() or not L['tabs'][0]['hit'] or await p.evaluate(LOOK, i) else [], i + ' ')
                    add(['겹침 ' + x for x in L['out']], i + ' 수납: ')
                    if snap:
                        await snap(i + '-min')
                    # 자막이 한 줄에서 세 줄로 바뀌어도 탭은 그 자리다
                    if P.get('wake'):
                        y = await p.evaluate("()=>{const t=document.querySelector('#usnWin .usn-tab'),r=document.documentElement,a=r.style.getPropertyValue('--zch'),f=()=>t?Math.round(t.getBoundingClientRect().top):0;r.style.setProperty('--zch','22px');const u=f();r.style.setProperty('--zch','66px');const v=f();r.style.setProperty('--zch',a);return [u,v]}")
                        add(['자막 줄 수가 바뀌면 탭이 움직임 %s' % y] if y[0] != y[1] else [], i + ' ')
                    n = await p.evaluate("()=>USN_BACK.open().length")
                    add(['수납한 창이 뒤로 가기에 남음(%d → %d)' % (dep, n)] if n != dep - 1 else [], i + ' ')
                    if L['tabs']:
                        t = (await steady(LAP, None, lambda v: v['tabs'] and v['tabs'][0]['hit']))['tabs'][0]['b']
                        await p.mouse.click((t[0] + t[2]) / 2, (t[1] + t[3]) / 2)
                        await rest(600)
                        z = await steady(LOOK, i, lambda v: v and max(abs(x - y) for x, y in zip(v['box'], d['box'])) <= MOVE)
                        s1 = await p.evaluate(top, [i, 0])
                        add(['탭을 눌러도 있던 자리로 돌아오지 않음 %s → %s' % (d['box'], z and z['box'])] if not z or max(abs(x - y) for x, y in zip(z['box'], d['box'])) > MOVE else [], i + ' ')
                        add(['읽던 곳을 잃음(%d → %d)' % (s0, s1)] if abs(s1 - s0) > 2 else [], i + ' ')
                        add(['돌아온 뒤 탭이 남음'] if (await p.evaluate(LAP))['tabs'] else [], i + ' ')
                    await p.evaluate(P['clear'])
                    await rest(500)
                # 무대
                if P['explore']:
                    await p.mouse.move(w * .62, h * .45)
                    await p.mouse.down()
                    await p.mouse.move(w * .62 - 60, h * .45 + 12, steps=6)
                    await p.mouse.up()
                await rest(1200)
                L = await steady(LAP, None, lambda v: not judge_stage(v['stage']) and not v['out'])
                add(judge_stage(L['stage']) + ['겹침 ' + x for x in L['out']], '무대: ')
                if snap:
                    await snap('stage')
                if L['stage']:
                    # 보이는 크기: + 로 커지고 − 로 작아진다. 느린 서버의 움직임을 기다린다
                    K = [await p.evaluate(P['size'])]
                    for k in ('more', 'more', 'less', 'less', 'less'):
                        await tap('#usnWin .usn-stg [data-w=%s]' % k)
                        await rest(500)
                        K.append(await p.evaluate(P['size']))
                    add(['무대 − + 가 듣지 않음 %s' % [round(x, 2) for x in K]] if not (K[2] > K[0] * 1.15 and K[5] < K[2] * .85) else [], '')
                    await tap('#usnWin .usn-stg [data-w=home]')
                    await rest(900)
                    lit = "v=>{const r=document.querySelector('#usnWin .usn-stg input');if(v){r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}))}else document.querySelector('#usnWin .usn-stg .usn-win-v').click();const c=[...document.querySelectorAll('#gl,#globeCanvas')][0],s=document.querySelector('.usn-wm');return [getComputedStyle(c).filter,USN_WIN.light('stage'),getComputedStyle(s).filter]}"
                    await tap('#usnWin .usn-stg [data-w=lum]')
                    a, z = await p.evaluate(lit, 130), await steady(LAP, None, lambda v: v['stage'] and not v['out'])
                    add(['무대 명도가 듣지 않거나 서명까지 바뀜 %s' % a] if a != ['brightness(1.3)', 130, 'none'] else [], '')
                    add(['명도 막대 겹침 ' + x for x in z['out']] + (['명도 막대를 열면 묶음의 폭이 바뀜'] if z['stage'] and abs(z['stage']['box'][2] - L['stage']['box'][2]) > 1 else []), '무대: ')
                    if snap:
                        await snap('stage-lum')
                    a = await p.evaluate(lit, 0)
                    add(['무대 명도가 100%%로 돌아가지 않음 %s' % a] if a[:2] != ['none', 100] else [], '')
                    await tap('#usnWin .usn-stg [data-w=lum]')
                    await tap('#usnWin .usn-stg [data-w=min]')
                    a = await steady("()=>{const s=document.querySelector('#usnWin .usn-stg');return [[...s.querySelectorAll('button')].filter(b=>b.getClientRects().length).length,Math.round(s.getBoundingClientRect().width)]}", None, lambda v: v[0] == 1 and v[1] <= 48)
                    add(['무대 묶음이 [↺] 한 칸으로 접히지 않음 %s' % a] if a[0] != 1 or a[1] > 48 else [], '')
                    await tap('#usnWin .usn-stg [data-w=min]')
                if P.get('play') and l == langs[0]:
                    await p.wait_for_timeout(600)
                    t1, n = await p.evaluate(P['clock']), await p.evaluate('()=>window.__paused')
                    add(['조작하는 동안 pause() %d회' % n] if n else [], '')
                    add(['조작하는 동안 재생이 멈추거나 되감김 %s → %s' % (t0, t1)] if not t1[2] and not (t1[0][0] == 'g' and t1[1] >= 99.5) or t1[0] == t0[0] and t1[1] <= t0[1] else [], '')   # 그 장면이 끝까지 재생된 것(100%)은 멈춘 것이 아니다
                if P.get('run') and l == langs[0]:                 # 연도 재생 중에 무대 단추를 모두 눌러도 이어진다
                    await p.evaluate(P['run'][0])
                    await p.wait_for_timeout(1200)
                    await p.evaluate('()=>{window.__watch=1}')
                    t0 = await p.evaluate(P['run'][1])
                    for k in ('more', 'less', 'home', 'lum', 'lum', 'min', 'min'):
                        await tap('#usnWin .usn-stg [data-w=%s]' % k)
                        await p.wait_for_timeout(250)
                    t1, n = await p.evaluate(P['run'][1]), await p.evaluate('()=>window.__paused')
                    L = await steady(LAP, None, lambda v: not v['out'])
                    add(['재생 중 겹침 ' + x for x in L['out']] + (['무대를 조작하는 동안 연도 재생이 멈추거나 되감김 %s → %s' % (t0, t1)] if not t1[1] or t1[0] <= t0[0] or n else []), '')
                S = await p.evaluate(LAP)
                add(['서명이 움직임 %s → %s' % (sign0, S['sign'])] if S['sign'] != sign0 else [], '')
                add(['가로 넘침 %dpx' % S['x']] if S['x'] > 1 else [], '')
                add(list(dict.fromkeys(errs))[:4], '')
                bad += R
                if log:
                    log('    %s %s' % (at, ' · '.join(x.split(': ', 1)[1] for x in R) or '통과'))
                await p.close()
            await c.close()
    finally:
        await b.close()
    return bad


async def main():
    a = argparse.ArgumentParser()
    a.add_argument('--only', default='')
    a.add_argument('--root', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    a.add_argument('--shot', default='')
    a.add_argument('--lang', default='')
    a.add_argument('--view', default='', help='예: 390x844,1440x900')
    a.add_argument('--chrome', default=os.environ.get('USAN_QA_CHROME', ''))
    a.add_argument('--selftest', action='store_true')
    a = a.parse_args()
    if a.selftest:
        return 0 if selftest() else 1
    import usan_qa as Q
    from playwright.async_api import async_playwright
    root = os.path.abspath(a.root)
    srv, base = Q.serve(root)
    if a.shot:
        os.makedirs(a.shot, exist_ok=True)
    bad = static(root)
    print('%s 파일 %s' % ('🔴' if bad else '🟢', ' · '.join(bad) or '정상'), flush=True)
    async with async_playwright() as pw:
        for x in PAGES:
            if a.only and a.only not in x:
                continue
            print(x, flush=True)
            r = await page_scan(pw, base, x, a.chrome, a.shot, lambda s: print(s, flush=True), a.lang.split(',') if a.lang else LANGS, [tuple(map(int, v.split('x'))) for v in a.view.split(',')] if a.view else VIEWS)
            bad += r
            print('%s %s 위반 %d' % ('🔴' if r else '🟢', x, len(r)), flush=True)
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
