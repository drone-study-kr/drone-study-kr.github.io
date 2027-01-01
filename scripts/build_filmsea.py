#!/usr/bin/env python3
"""3D 영상 9편: 배와 병사가 해안을 비켜 가는 길을 미리 계산한다 → assets/usannote-3d/sea/<편>.js

  python3 scripts/build_filmsea.py            # 9편 모두 다시 굽고 html 의 ?v= 를 맞춘다
  python3 scripts/build_filmsea.py ww2 korea  # 고른 편만
  python3 scripts/build_filmsea.py --check    # 굽지 않고, 구운 답이 지금 연출·해안선과 맞는지만 본다(틀리면 1)

연출(<편>-timeline*.json), 해안선(<편>-geo.js), film-sea.js·film-steady.js·steady.js 를 고쳤으면 돌린다.
잊어도 화면은 틀리지 않는다. 답이 없는 길은 브라우저가 예전처럼 그 자리에서 셈하므로 그만큼 늦게 열릴 뿐이다."""
import functools, hashlib, http.server, json, os, re, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORKS = ['bible', 'crusades', 'discovery', 'korea', 'moneypower', 'roman-empire', 'worldciv', 'ww1', 'ww2']
LANGS = ['ko', 'en', 'ja', 'zh-tw', 'zh-cn']


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

    def copyfile(self, a, b):
        try: super().copyfile(a, b)
        except (ConnectionResetError, BrokenPipeError): pass          # 쪽을 먼저 닫으면 받다 만 소리 파일이 끊긴다


def opened(br, base, work, lang, bake):
    """한 편을 한 언어로 열어 길을 모두 놓은 뒤의 상태를 돌려준다"""
    c = br.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='ko-KR')
    p = c.new_page(); err = []
    p.on('pageerror', lambda e: err.append(str(e)))
    p.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
    # 길을 그림 자료(RGBA32F)로 올리는 순간이 길 놓기가 모두 끝난 때다
    p.add_init_script(('window.__SEABAKE={};' if bake else '') + "(()=>{const P=WebGL2RenderingContext.prototype,f=P.texImage2D;P.texImage2D=function(...a){if(a[2]===34836&&a[3]>=64&&a[8] instanceof Float32Array&&window.USN_FILMSEA)window.__seaRows=a[4];return f.apply(this,a)}})()")
    p.goto('%s/%s-3d.html?lang=%s' % (base, work, lang), wait_until='commit')
    p.wait_for_function('() => window.__seaRows > 0 || window.__SHADER_ERROR', timeout=120000)
    if p.evaluate('() => !!window.__SHADER_ERROR'): raise SystemExit('🔴 %s %s: %s' % (work, lang, p.evaluate('() => window.__SHADER_ERROR')))
    o = p.evaluate("() => ({rows: window.__seaRows, bake: window.__SEABAKE || null, miss: USN_FILMSEA.miss.n, sig: window.USN_FILMSEA_BAKE ? USN_FILMSEA_BAKE.sig : null})")
    c.close()
    if err: raise SystemExit('🔴 %s %s: %s' % (work, lang, err[0][:200]))
    return o


def main():
    check = '--check' in sys.argv; pick = [a for a in sys.argv[1:] if not a.startswith('-')] or WORKS; bad = 0
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = 'http://127.0.0.1:%d' % srv.server_address[1]
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=['--no-sandbox', '--no-proxy-server', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'])
        for w in pick:
            if check:
                m = {g: opened(br, base, w, g, False)['miss'] for g in LANGS}; n = sum(m.values()); bad += n
                print('%s %s: 그 자리에서 셈한 길 %d개 %s' % ('🔴' if n else '✅', w, n, m if n else '')); continue
            A, sig = {}, None
            for g in LANGS:
                o = opened(br, base, w, g, True)['bake']
                if sig not in (None, o.get('sig')): raise SystemExit('🔴 %s: 언어마다 해안선이 다르다' % w)
                sig = o.get('sig', sig)
                for k, v in o.get('a', {}).items():
                    if k in A and A[k] != v: raise SystemExit('🔴 %s: 같은 길에 다른 답 %s' % (w, k))
                    A[k] = v
            js = '/* python3 scripts/build_filmsea.py 가 만든다. 손으로 고치지 않는다 */\nwindow.USN_FILMSEA_BAKE=' + json.dumps({'sig': sig, 'a': {k: A[k] for k in sorted(A)}}, separators=(',', ':')) + ';\n'
            f = os.path.join(ROOT, 'assets/usannote-3d/sea', w + '.js'); os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'w', encoding='utf8').write(js)
            h = os.path.join(ROOT, w + '-3d.html'); s = open(h, encoding='utf8').read(); tag = '<script src="assets/usannote-3d/sea/%s.js?v=%s"></script>' % (w, hashlib.md5(js.encode()).hexdigest()[:8])
            s = re.sub(r'<script src="assets/usannote-3d/sea/[^>]*></script>', tag, s) if '/sea/' in s else re.sub(r'(<script src="assets/usannote-3d/film-sea\.js[^>]*></script>\n)', lambda m: m[1] + tag + '\n', s, count=1)
            if tag not in s: raise SystemExit('🔴 %s-3d.html 에 film-sea.js 가 없다' % w)
            open(h, 'w', encoding='utf8').write(s); print('✅ %s: 답 %d개, %.0f KB' % (w, len(A), len(js) / 1024), flush=True)
        br.close()
    srv.shutdown(); sys.exit(1 if bad else 0)


if __name__ == '__main__': main()
