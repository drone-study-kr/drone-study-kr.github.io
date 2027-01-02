"""샘플 도구가 함께 쓰는 것: 저장소를 여는 작은 서버와, 소프트웨어 WebGL2 로 장면을 여는 쪽"""
import functools, http.server, pathlib, shutil, threading
ROOT = pathlib.Path(__file__).resolve().parents[4]; HERE = pathlib.Path(__file__).resolve().parents[1]
SCENES = ['rome', 'sail', 'hansan']; CUTS = [2.5, 7.5, 12.5]
COLOR = dict(rome='#A3625A', sail='#56779B', hansan='#56779B')      # assets/theme-map.json 의 작품 색
DEVICE = dict(pc=('high', 1920, 1080), mobile=('medium', 488, 1055))      # 휴대폰은 390×844 를 그 단계의 배율 1.25 로
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--no-sandbox', '--disable-background-networking']


def serve():
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(ROOT))); threading.Thread(target=s.serve_forever, daemon=True).start(); return f'http://127.0.0.1:{s.server_port}'


def browser(p):
    exe = next((x for x in ('/usr/bin/google-chrome', shutil.which('chromium') or '') if x and pathlib.Path(x).exists()), None)
    return p.chromium.launch(executable_path=exe, args=ARGS)


OPEN = '''async([sc,mode,tier,W,H,o={}])=>{const B=location.origin+'/assets/';const M=await import(B+'usan-engine-gpt/usan-engine-gpt.js');const D=(await import(B+'usan-world/samples/scenes/'+sc+'.js?mode='+(mode==='before'?'before':'after'))).default;
if(window.E){E.dispose();E.canvas.remove();}const c=document.createElement('canvas');c.width=W;c.height=H;document.body.append(c);const E_=window.E=await M.create(c,{base:B,tier,webgl:true,off:mode==='before'?['base']:mode==='plain'?['subject','ship']:[],...o,w:W,h:H,worker:B+'usan-engine-gpt/deps/characters-aaa/src/worker.js'});await E_.open(D);const i=E_.info();return {ready:Math.round(E_.ready),memMB:Math.round(E_.memory().total/1048576),gpu:E_.renderer.backend.gl.getParameter(37446)}}'''


def page(b, url, w, h, err):
    g = b.new_page(viewport=dict(width=w, height=h)); g.set_default_timeout(900000); g.on('pageerror', lambda e: err.append(str(e)[:400])); g.on('console', lambda m: err.append(m.text[:400]) if m.type == 'error' else None)
    g.route('**/blank.html', lambda r: r.fulfill(content_type='text/html', body='<!doctype html><meta charset=utf-8><style>body{margin:0;background:#000}canvas{display:block}</style><body></body>')); g.goto(url + '/blank.html'); return g
