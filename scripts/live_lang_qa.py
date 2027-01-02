#!/usr/bin/env python3
"""3D 영상 2편(로마 제국 · 대항해시대)의 바깥 5개국어 단추 검사: 3화면 × 5개국어 × 재생 · 1탭 전환 · 싱크 · 겹침 · 오류.

  python3 scripts/live_lang_qa.py [--only roman|discovery] [--shots 폴더]

자동재생 제한을 켠 크롬에서 실제로 눌러 본다. 소리가 나는지는 audio 요소의 상태(paused · muted · currentTime 증가)로 본다.
하나라도 어긋나면 1로 끝난다. 시각표 자체가 녹음과 맞는지는 scripts/build_3d_sync.py --check 와 usan_qa.py 의 A05 가 본다.
"""
import argparse, functools, http.server, json, os, re, socketserver, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LANGS = ['ko', 'en', 'ja', 'zh-tw', 'zh-cn']
VIEWS = [(390, 844), (844, 390), (1440, 900)]
MORE = [(360, 780), (740, 360), (667, 375), (690, 840), (768, 1024), (1280, 720)]   # 배치만 본다
FILMS = [('roman', 'roman-empire-3d.html'), ('discovery', 'discovery-3d.html')]
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required']


class H(http.server.SimpleHTTPRequestHandler):
    """Range 를 지원하는 서버(소리를 중간부터 트는 데 필요하다)"""
    protocol_version = 'HTTP/1.1'

    def log_message(self, *a): pass

    def do_GET(self):
        m, f = re.match(r'bytes=(\d+)-(\d*)', self.headers.get('Range') or ''), self.translate_path(self.path)
        try:
            if not m or not os.path.isfile(f):
                return super().do_GET()
            n = os.path.getsize(f); a = int(m[1]); b = min(int(m[2] or n - 1), n - 1)
            self.send_response(206); self.send_header('Content-Type', self.guess_type(f)); self.send_header('Accept-Ranges', 'bytes')
            self.send_header('Content-Range', 'bytes %d-%d/%d' % (a, b, n)); self.send_header('Content-Length', str(b - a + 1)); self.end_headers()
            with open(f, 'rb') as h:
                h.seek(a); left = b - a + 1
                while left > 0:
                    d = h.read(min(65536, left))
                    if not d: break
                    self.wfile.write(d); left -= len(d)
        except (BrokenPipeError, ConnectionResetError):
            pass


# 그래픽카드가 없는 서버는 한 장에 1초가 걸려 시각을 잴 수 없다. 검사하는 동안 WebGL 의 그리기만 건너뛴다(캡처할 때만 켠다). 시계, 자막, 소리 코드는 그대로 돈다
NODRAW = """(()=>{window.__draw=true;for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','blitFramebuffer','generateMipmap']){const f=WebGL2RenderingContext.prototype[k];WebGL2RenderingContext.prototype[k]=function(...a){if(window.__draw||!window.__READY)return f.apply(this,a)}}})()"""

# 지금 화면의 자막, 소리, 시각. cap = 화면의 자막, need = 소리가 지금 말하는 문장의 자막(문장 시작 뒤 0.15초부터 다음 문장 앞까지)
STATE = """()=>{const h=__U3D,a=__U3D_AUDIO,t=h.time,f=__U3D_FILM(a.currentTime);return{t,f,v:a.currentTime,src:a.src.split('/').pop(),paused:a.paused,muted:a.muted,vol:a.volume,ready:a.readyState,playing:h.playing,dur:a.duration,
 cap:__INFO.items.filter(x=>x.kind==='cap'&&x.a<t&&x.b>t).map(x=>x.text),on:[...document.querySelectorAll('.u3d-lang5[aria-pressed=true]')].map(b=>b.dataset.voice).join(),html:document.documentElement.lang,title:document.querySelector('.u3d-title').textContent,url:location.search,loads:performance.getEntriesByType('navigation').length+':'+window.__stay}}"""
LAYOUT = """()=>{const q=s=>[...document.querySelectorAll(s)],vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>1&&r.height>1&&c.visibility!=='hidden'&&c.display!=='none'&&+c.opacity>.05},out=[];
 const B=q('.u3d-lang5'),W=innerWidth,Hh=innerHeight;B.forEach(b=>{const r=b.getBoundingClientRect();if(r.left<0||r.right>W||r.top<0||r.bottom>Hh)out.push('화면 밖 '+b.textContent);if(r.height<(W>Hh&&Hh<400?37.5:43.5)||r.width<43.5)out.push('작음 '+b.textContent+' '+r.width.toFixed(0)+'x'+r.height.toFixed(0));if(b.scrollWidth>b.clientWidth+1)out.push('글자 잘림 '+b.textContent);
  const e=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);if(e!==b)out.push('가려짐 '+b.textContent+' ← '+(e&&(e.id||e.className)))});
 if(B.length!==5)out.push('단추 '+B.length+'개');
 const g=document.querySelector('.u3d-langs').getBoundingClientRect();q('#u3dPlay,#u3dRange,#u3dTime,#u3dRate,#u3dSound,#u3dSoundHint,.usn-films-b,#u3dWm,.usn-pp-o,.usn-tag button,.u3d-back,.u3d-title,.usn-gear,.usn-find,#oeGfx,.u3d-langbtn,.u3d-mode,.usn-ask-b,.uask-b').filter(vis).forEach(e=>{const r=e.getBoundingClientRect(),x=Math.min(g.right,r.right)-Math.max(g.left,r.left),y=Math.min(g.bottom,r.bottom)-Math.max(g.top,r.top);if(x>1&&y>1)out.push('겹침 '+(e.id||e.className))});
 const tt=document.querySelector('.u3d-title');if(tt.scrollWidth>tt.clientWidth+1)out.push('제목 잘림 '+tt.textContent);
 B.forEach(b=>{const k=document.createRange();k.selectNodeContents(b);const r=k.getBoundingClientRect(),o=b.getBoundingClientRect();if(r.left-o.left<3||o.right-r.right<3)out.push('글자가 칸에 꽉 참 '+b.textContent)});
 /* 그림 안의 자막 자리(1920×1080 기준): 본문은 가장 넓을 때 1720px 에 바닥에서 80px 위까지, 출처 줄은 가운데 952px(실측 최대)에 바닥에서 60px 위까지 */
 const cv=document.getElementById('c').getBoundingClientRect(),z=cv.width/1920,cap=__INFO.items.filter(x=>x.kind==='cap').length?[[100,200,80],[484,200,60]].map(k=>[cv.left+k[0]*z,cv.bottom-k[1]*z,cv.right-k[0]*z,cv.bottom-k[2]*z]):[];if(cap.some(k=>Math.min(g.right,k[2])-Math.max(g.left,k[0])>1&&Math.min(g.bottom,k[3])-Math.max(g.top,k[1])>1))out.push('자막을 가림');
 if(document.documentElement.scrollWidth>W)out.push('가로 넘침');const rg=document.getElementById('u3dRange').getBoundingClientRect();if(rg.width<80)out.push('재생 막대 '+rg.width.toFixed(0)+'px');return out}"""


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--only', default=''); ap.add_argument('--shots', default=''); A = ap.parse_args()
    socketserver.ThreadingTCPServer.allow_reuse_address = True; socketserver.ThreadingTCPServer.daemon_threads = True
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); base = 'http://127.0.0.1:%d/' % srv.server_address[1]
    srv.handle_error = lambda *a: None                            # 크롬이 받던 소리를 그만 받으면 연결이 끊긴다
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    bad, n, gaps, lags = [], 0, [], []
    with sync_playwright() as p:
        kw = {'args': ARGS}
        if os.path.exists('/usr/bin/google-chrome'): kw['executable_path'] = '/usr/bin/google-chrome'
        b = p.chromium.launch(**kw)
        for name, page in FILMS:
            if A.only and A.only not in name: continue
            for w, h in VIEWS:
                c = b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 1000, is_mobile=w < 1000); g = c.new_page(); g.add_init_script(NODRAW); err = []
                g.on('pageerror', lambda e: err.append('pageerror ' + str(e)[:200])); g.on('console', lambda m: m.type == 'error' and err.append('콘솔 ' + m.text[:200]))
                g.on('response', lambda r: r.status >= 400 and err.append('HTTP %d %s' % (r.status, r.url)))
                g.route('**/*', lambda r: r.continue_() if r.request.url.startswith((base, 'data:', 'blob:')) else r.fulfill(status=204, body=''))
                tag = '%s %dx%d' % (name, w, h)
                def no(m): bad.append(tag + ' · ' + m); print('  🔴', m, flush=True)
                print(tag, flush=True)
                g.goto(base + page + '?t=62'); g.wait_for_function('window.__READY===true||window.__SHADER_ERROR', timeout=240000); g.evaluate('window.__stay=1;window.__draw=false')
                g.wait_for_timeout(600); s = g.evaluate(STATE)
                if not s['paused'] and s['v'] > 0 and not s['muted']: no('누르기 전에 소리가 남')
                # ▶ 한 번(A06)
                g.click('#u3dPlay'); g.wait_for_function('!__U3D_AUDIO.paused&&__U3D_AUDIO.currentTime>0', timeout=15000)
                seq = LANGS[1:] + ['ko'] + ['ja', 'ko', 'zh-cn', 'en', 'zh-tw']          # 다섯 언어를 한 바퀴 돌고 건너뛰며 한 번 더
                for k, l in enumerate(seq):
                    x = g.evaluate(STATE)
                    # 누르는 순간의 처리 시간과, 새 목소리가 실제로 흐르기까지
                    g.evaluate("""()=>{window.__m=null;const b=document.querySelector('.u3d-langs');b.addEventListener('click',()=>{const t0=performance.now(),q0=__U3D.time;setTimeout(()=>{window.__jump=__U3D.time-q0},0);requestAnimationFrame(()=>{window.__m={raf:performance.now()-t0};const a=__U3D_AUDIO,v0=a.currentTime;(function w(){if(!a.paused&&!a.seeking&&a.readyState>2&&a.currentTime>v0)__m.voice=performance.now()-t0;else requestAnimationFrame(w)})()})},{once:true,capture:true})}""")
                    btn = g.locator('.u3d-lang5[data-voice="%s"]' % l)
                    (btn.tap if w < 1000 else btn.click)()
                    try: g.wait_for_function('window.__m&&__m.voice', timeout=12000)
                    except Exception: no('%s: 누른 뒤 12초 안에 목소리가 흐르지 않음' % l); continue
                    m = g.evaluate('__m'); gaps.append(m['raf']); lags.append(m['voice']); y = g.evaluate(STATE); n += 1
                    want = {'roman': 'roman-empire-3d%s.mp3', 'discovery': 'discovery-3d%s.mp3'}[name] % ('' if l == 'ko' and name == 'roman' else '-' + l)
                    if y['src'] != want: no('%s: 소리 파일 %s' % (l, y['src']))
                    if y['paused'] or y['muted'] or y['vol'] <= 0 or not y['playing']: no('%s: 재생이 이어지지 않음 %s' % (l, y))
                    if y['on'] != l or not y['html'].lower().startswith({'zh-tw': 'zh-hant', 'zh-cn': 'zh-hans'}.get(l, l)): no('%s: 단추나 페이지 언어 표시가 다름 %s %s' % (l, y['on'], y['html']))
                    if y['loads'] != '1:1': no('%s: 페이지를 다시 엶' % l)
                    j = g.evaluate('window.__jump')
                    if not -.3 <= j <= .5: no('%s: 전환하며 자리가 튐 %+.2f초' % (l, j))
                    if abs(y['t'] - y['f']) > .25: no('%s: 그림과 소리의 시각 차이 %.2f초' % (l, y['t'] - y['f']))
                    live = g.evaluate("[...new Set(Object.values(performance.getEntriesByType('resource')).map(e=>e.name))].length") and g.evaluate('__U3D_AUDIO.currentTime')
                    g.wait_for_timeout(450); lay = g.evaluate(LAYOUT)
                    for q in lay: no('%s 배치: %s' % (l, q))
                    g.wait_for_timeout(700); z = g.evaluate(STATE)
                    if z['v'] <= live: no('%s: 소리가 멈춤' % l)
                    if A.shots and k < 5: os.makedirs(A.shots, exist_ok=True); g.evaluate('window.__draw=true'); g.wait_for_timeout(2500); g.screenshot(path='%s/%s-%d-%s.png' % (A.shots, name, w, l)); g.evaluate('window.__draw=false')
                # 장마다 건너뛰며 언어를 바꿔도 화면의 자막이 소리가 말하는 문장인가
                caps = g.evaluate('__INFO.items.filter(x=>x.kind==="cap").map(x=>[x.a,x.b])')
                for k, (a, e) in enumerate(caps[6::max(1, len(caps) // 15)]):
                    l = LANGS[k % 5]; g.evaluate('t=>{const r=document.getElementById("u3dRange");r.value=t;r.dispatchEvent(new Event("input",{bubbles:true}));r.dispatchEvent(new Event("change",{bubbles:true}));if(!__U3D.playing)document.getElementById("u3dPlay").click()}', (a + e) / 2 - .8)
                    b5 = g.locator('.u3d-lang5[data-voice="%s"]' % l); (b5.tap if w < 1000 else b5.click)()
                    try: g.wait_for_function('!__U3D_AUDIO.paused&&!__U3D_AUDIO.seeking&&__U3D_AUDIO.readyState>2&&Math.abs(__U3D_FILM(__U3D_AUDIO.currentTime)-__U3D.time)<.25', timeout=12000)
                    except Exception: no('%s %.0f초: 건너뛴 뒤 소리와 그림이 맞지 않음 %s' % (l, a, g.evaluate(STATE))); continue
                    y = g.evaluate(STATE); n += 1
                    if not y['cap'] and not (y['t'] > e - .3 or y['t'] < a + .2): no('%s %.0f초: 자막 없음 (그림 %.2f)' % (l, a, y['t']))
                # 멈춘 채 바꾸면 글만 바뀌고 멈춰 있어야 한다
                g.click('#u3dPlay'); g.wait_for_timeout(300); q0 = g.evaluate(STATE); l = 'ja' if q0['on'] != 'ja' else 'en'
                b5 = g.locator('.u3d-lang5[data-voice="%s"]' % l); (b5.tap if w < 1000 else b5.click)(); g.wait_for_timeout(600); q1 = g.evaluate(STATE); n += 1
                if q1['playing'] or not q1['paused'] or abs(q1['t'] - q0['t']) > .05 or q1['on'] != l: no('멈춘 채 바꾸기: %s → %s' % (q0, q1))
                # 다시 열어도 그 언어
                g.reload(); g.wait_for_function('window.__READY===true', timeout=240000); g.wait_for_timeout(300)
                if g.evaluate(STATE)['on'] != l: no('다시 열면 언어가 이어지지 않음')
                for e in err: no(e)
                c.close()
            for w, h in MORE:
                c = b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 1000, is_mobile=w < 1000); g = c.new_page(); g.add_init_script(NODRAW)
                g.route('**/*', lambda r: r.continue_() if r.request.url.startswith((base, 'data:', 'blob:')) else r.fulfill(status=204, body=''))
                g.goto(base + page + '?t=62'); g.wait_for_function('window.__READY===true', timeout=240000); g.evaluate('window.__draw=false')
                for l in LANGS[1:] + ['ko']:
                    g.evaluate('l=>USAN_LIVE5.set(l)', l); g.wait_for_timeout(600); n += 1
                    for q in g.evaluate(LAYOUT): bad.append('%s %dx%d %s 배치: %s' % (name, w, h, l, q)); print('  🔴', bad[-1], flush=True)
                if A.shots: g.evaluate('window.__draw=true;__seek(62)'); g.screenshot(path='%s/%s-%d-more.png' % (A.shots, name, w))
                c.close()
        b.close()
    gaps.sort(); lags.sort()
    print('눌러 본 횟수 %d · 글 전환 중앙 %.0fms 최대 %.0fms · 새 목소리 중앙 %.0fms 최대 %.0fms (이 컴퓨터, 로컬 서버)' % (n, gaps[len(gaps) // 2], gaps[-1], lags[len(lags) // 2], lags[-1]))
    print('🔴 %d건' % len(bad) if bad else '🟢 어긋남 0건')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
