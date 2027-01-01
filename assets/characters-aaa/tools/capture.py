"""쇼케이스 촬영: 저장소 맨 위에서 `python3 -m http.server 8765` 를 띄운 뒤 `python3 assets/characters-aaa/tools/capture.py`
   lineup.html?clean=1 을 열어 captures/ 에 webp 로 남긴다. 로컬 소프트웨어 렌더러로도 같은 그림이 나온다(느릴 뿐이다)"""
import io, os, sys
from PIL import Image
from playwright.sync_api import sync_playwright
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'captures')
SHOTS = [('faces', 2400, 760, 'mode=faces&weather=20'), ('faces-weary', 2400, 760, 'mode=faces&expr=weary&seed=12&weather=35'), ('hands-grip', 1800, 1040, 'mode=hands&hand=grip'), ('hands-bare', 1800, 1040, 'mode=hands&hand=bare'), ('dress', 2000, 1100, 'mode=full'),
         ('ranks-rome', 1700, 900, 'mode=ranks&army=rome-soldier&weather=30'), ('ranks-mongol', 1700, 900, 'mode=ranks&army=mongol-cavalry&weather=30'), ('ranks-joseon', 1700, 900, 'mode=ranks&army=joseon-soldier&weather=30'), ('ranks-20c', 1700, 900, 'mode=ranks&army=modern-soldier&weather=30'),
         ('wear-0', 1700, 900, 'mode=ranks&army=modern-soldier&weather=0'), ('wear-100', 1700, 900, 'mode=ranks&army=modern-soldier&weather=100'), ('motion', 1800, 1010, 'mode=motion'), ('unit', 1800, 1010, 'mode=squad&army=modern-soldier&danger=75&weather=70')]
only = sys.argv[1:]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--disable-background-networking', '--disable-sync'])
    for name, w, h, q in SHOTS:
        if only and name not in only: continue
        g = b.new_page(viewport={'width': w, 'height': h}); g.on('pageerror', lambda e: print('pageerror', name, e))
        g.goto('http://127.0.0.1:8765/assets/characters-aaa/lineup.html?clean=1&lang=ko&' + q); g.wait_for_function('window.__ready', timeout=240000)
        if name == 'unit': g.evaluate('__kit.scaleBudget = 1; __kit.govern = () => {}'); g.wait_for_timeout(6000); g.wait_for_function('!__kit.queue.length && !__kit.busy', timeout=240000)
        g.wait_for_timeout(1200); g.evaluate('window.__freeze = 1'); Image.open(io.BytesIO(g.screenshot(timeout=120000))).convert('RGB').save(os.path.join(OUT, name + '.webp'), quality=88, method=6); print(name); g.close()
    b.close()
