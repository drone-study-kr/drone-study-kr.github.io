#!/usr/bin/env python3
"""gallery.html 을 파일 하나로 묶는다(스크립트를 모두 안에 넣는다). 미리 보기 공유용이며 저장소에는 넣지 않는다.
쓰는 법: python3 assets/monuments/aaa/tools/build_standalone.py 나올파일.html"""
import pathlib, re, sys
G = pathlib.Path(__file__).resolve().parents[2] / 'gallery.html'
s = G.read_text(encoding='utf-8')
def put(m):
    js = (G.parent / m.group(1).split('?')[0]).resolve().read_text(encoding='utf-8')
    return '<script>\n' + js.replace('</script', '<\\/script') + '\n</script>'
logo = re.search(r'<script src="([^"]*logo-live[^"]*)"[^>]*></script>\n', s)
s = s.replace(logo.group(0), ''); s = re.sub(r'<script src="([^"]+)"[^>]*></script>', put, s)
s = s.replace('</body>', put(logo) + '\n</body>'); s = re.sub(r'<link rel="icon"[^>]*>\n', '', s)
s = s.replace('</title>', '</title>\n<meta name="claude:search" content="세계 10대 유적을 360도로 돌려 보는 3D 쇼케이스. 콜로세움, 기자 대피라미드와 스핑크스, 파르테논, 만리장성, 태화전, 근정전, 앙코르와트, 마추픽추, 페트라, 노트르담을 황금시간대, 한낮, 야간 횃불 조명으로 본다. 3D monument viewer with lighting and detail-level controls.">', 1)
pathlib.Path(sys.argv[1]).write_text(s, encoding='utf-8'); print(sys.argv[1], round(len(s.encode()) / 1024), 'KB')
