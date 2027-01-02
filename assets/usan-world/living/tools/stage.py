#!/usr/bin/env python3
"""작품이 든 가지를 고치지 않고 이 모듈을 얹어 본다.

    git worktree add --detach /tmp/hulao origin/feat/hulao-pbr
    python3 assets/usan-world/living/tools/stage.py /tmp/hulao 8790

/assets/usan-world/living/ 만 이 가지에서, 나머지는 준 폴더에서 내보낸다.
호로관 주소에 ?living=1 을 붙이면 연결부를 끼운 쪽을 준다(파일은 그대로, 내보내는 글에만 한 줄을 더한다).
  http://127.0.0.1:8790/assets/three-kingdoms-heroes/hulao.html?living=1        켠 것   (&lt=lite|mobile|high|ultra 단계, &ll=0~3 세기)
  http://127.0.0.1:8790/assets/three-kingdoms-heroes/hulao.html                 원래 것
"""
import http.server
import os
import sys
from urllib.parse import urlparse, unquote

HERE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
MOUNT = '/assets/usan-world/living/'
LINE = ("<script type=\"module\">import { attach } from '../usan-world/living/adapters/hulao.js';const q=new URLSearchParams(location.search);"
        "const go=async()=>{while(!window.hulao||!document.body.classList.contains('ready'))await new Promise(r=>setTimeout(r,30));"
        "window.living=await attach(window.hulao,{tier:q.get('lt')||'',level:q.get('ll')==null?null:+q.get('ll')});"
        "document.body.classList.add('living')};go().catch(e=>{window.livingError=e.stack||String(e);console.error(e)})</script></body>")


def make(base):
    class H(http.server.SimpleHTTPRequestHandler):
        extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.glb': 'model/gltf-binary'}

        def translate_path(self, path):
            p = unquote(urlparse(path).path)
            root, rel = (HERE, p[len(MOUNT):]) if p.startswith(MOUNT) else (base, p.lstrip('/'))
            full = os.path.normpath(os.path.join(root, rel))
            return full if full == root or full.startswith(root + os.sep) else os.path.join(root, '__no__')

        def do_GET(self):
            u = urlparse(self.path)
            if u.path.endswith('/hulao.html') and 'living=1' in u.query:
                b = open(self.translate_path(self.path), encoding='utf-8').read().replace('</body>', LINE).encode()
                self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
                return
            super().do_GET()

        def end_headers(self):
            self.send_header('Cache-Control', 'no-store'); super().end_headers()

        def log_message(self, *a):
            pass
    return H


def serve(base, port):
    return http.server.ThreadingHTTPServer(('127.0.0.1', port), make(os.path.abspath(base)))


if __name__ == '__main__':
    serve(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 8790).serve_forever()
