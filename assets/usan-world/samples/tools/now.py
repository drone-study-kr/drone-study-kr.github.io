"""지금 공개된 3D 영상에서 같은 사건의 화면을 찍는다(참고용, 구도는 다르다). python3 assets/usan-world/samples/tools/now.py"""
import io
from PIL import Image
from playwright.sync_api import sync_playwright
from common import *
AT = dict(rome=('roman-empire-3d.html', 290), sail=('discovery-3d.html', 200), hansan=('korea-3d.html', 370))
with sync_playwright() as p:
    url = serve(); b = browser(p)
    for s, (f, t) in AT.items():
        g = b.new_page(viewport=dict(width=1280, height=720)); g.set_default_timeout(300000); g.goto(f'{url}/{f}?clean=1&lang=ko'); g.wait_for_function('window.__READY'); g.evaluate('t=>__seek(t)', t); g.wait_for_timeout(1500); Image.open(io.BytesIO(g.screenshot(timeout=200000))).convert('RGB').save(HERE / f'shots/{s}-now.webp', quality=84); g.close(); print(s)
    b.close()
