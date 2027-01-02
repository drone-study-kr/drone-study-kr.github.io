#!/usr/bin/env python3
"""제안 패치를 라이브 파일을 건드리지 않고 '덮어쓰기 폴더'에 만들어, perf/tools 로 전후를 잴 수 있게 한다.
  python3 perf/patches/build_overlay.py <출력 폴더> [esbuild 경로]
만드는 것(모바일용 시험본): 명작관 글꼴·그림 분리, 모바일용 텍스처, 지도 지구 텍스처, episode.json 분리, 스크립트 압축, 홈 썸네일.
출력 폴더는 저장소 밖에 둔다. 실제 반영은 REPORT.md 의 패치 번호별 안내를 따른다."""
import base64, glob, hashlib, io, json, os, re, struct, subprocess, sys, zlib
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')) + '/'
O = os.path.abspath(sys.argv[1]) + '/'
ES = sys.argv[2] if len(sys.argv) > 2 else ''
LOG = []

def rd(p): return open(R + p, encoding='utf8').read()
def wr(p, b):
    os.makedirs(os.path.dirname(O + p), exist_ok=True)
    open(O + p, 'wb').write(b if isinstance(b, bytes) else b.encode())
def one(s, a, b, n=1):
    assert s.count(a) >= 1, '바꿀 곳을 찾지 못함: ' + a[:80]
    return s.replace(a, b, n)
def enc(raw, w=0, q=75, ll=False):
    im = Image.open(io.BytesIO(raw)); m = 'RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB'; im = im.convert(m)
    if w and w < im.width: im = im.resize((w, round(im.height * w / im.width)), Image.NEAREST if ll == 'near' else Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'WEBP', method=6, **({'lossless': True, 'quality': 90} if ll else {'quality': q}))
    return b.getvalue() if len(b.getvalue()) < len(raw) else raw
def img(p, w=0, q=75, ll=False, out=None):
    raw = open(R + p, 'rb').read(); b = enc(raw, w, q, ll); wr(out or p, b); LOG.append((p, len(raw), len(b)))

# ── P1~P4 명작관: 인라인 글꼴과 그림을 밖으로 ──────────────────────────────────
# 해시: (모바일 폭, 품질, 무손실). 여기 없으면 원본 바이트 그대로 분리만 한다
T = {'6f4e4c76': (3072, 75), '510451c1': (3072, 70), 'ea6ef23e': (3072, 75), 'b536785e': (3072, 75), '18989f17': (2048, 80), '40d9c247': (1536, 75), '7313e84e': (1536, 75),
     '21c501e2': (3072, 75), '6f4b84e4': (4096, 75), '5fcdfb9d': (2048, 80), '08fa5c4f': (2048, 80), 'b950245a': (1536, 75), 'aca27e71': (1536, 75), 'a7815d34': (1536, 70),
     '014c54c1': (2048, 90), '3e470288': (2048, 80), 'f135987d': (2048, 80), '79cf519a': (1536, 75), '765d69d1': (1536, 70), '43af1967': (0, 0, True),
     # 원자에서 우주까지: 본문이 휴대폰에서 2048² → 1024², 4096 → 2048 로 줄여 쓴다. 받을 때부터 그 크기여야 한다(1536 은 줄이기를 비껴가 메모리가 오히려 늘었다)
     'f1056989': (1024, 82), '3bdec6f7': (1024, 82), '72a1b08b': (1024, 82), '7b70063b': (1024, 82), 'fbe26d13': (1024, 82), '26f88c0a': (2048, 80),
     '6545b3b4': (2048, 80), '773ca915': (2048, 80), '5dce9f25': (2048, 0, True), '0c918e2d': (1536, 75)}
made = {}
def ext(raw, kind):
    h = hashlib.md5(raw).hexdigest()[:8]
    if h not in made:
        b, e = raw, kind
        if kind == 'img':
            e = {'RIFF': 'webp', '\x89PNG': 'png'}.get(raw[:4].decode('latin1'), 'jpg')
            if h in T:
                t = T[h]; b = enc(raw, t[0], t[1], len(t) > 2)
                if b is not raw: e = 'webp'
        made[h] = 'px/%s.%s' % (h, e); wr('museum/' + made[h], b); LOG.append((h, len(raw), len(b)))
    return made[h]
def museum(p):
    s = rd(p); pre = []
    def d(m):
        raw = base64.b64decode(m[2])
        if 'font' in m[1]: return ext(raw, 'woff2')
        if len(raw) < 20000: return m[0]
        u = ext(raw, 'img'); pre.append((u, 'image')); return u
    s = re.sub(r'data:([a-z]+/[a-z0-9.+-]+)(?:;[a-z0-9=-]+)*;base64,([A-Za-z0-9+/=]{1500,})', d, s)
    if 'cosmic-zoom' in p or 'earth-time-machine' in p:
        def blk(m):
            raw = base64.b64decode(m[2])
            if len(raw) < 15000: return m[0]
            u = ext(raw, 'img' if raw[:4] in (b'RIFF', b'\x89PNG') else 'bin'); pre.append((u, 'fetch'))
            return '<script type="text/plain" id="%s" data-src="%s"></script>' % (m[1], u)
        s = re.sub(r'<script type="text/plain" id="([\w-]+)">([A-Za-z0-9+/=]+)</script>', blk, s)
        G = 'if(%s.dataset.src){let u=%s.dataset.src;%s.remove();return new Uint8Array(await(await fetch(u)).arrayBuffer())}'
        if 'cosmic' in p:
            s = one(s, 'Vd=i=>{let e=document.getElementById("a-"+i),t=', 'Vd=async i=>{let e=document.getElementById("a-"+i);' + G % (('e',) * 3) + 'let t=')
            s = s.replace('new Blob([Vd(i)]', 'new Blob([await Vd(i)]')
        else:
            s = one(s, 'Zo=i=>{let t=document.getElementById(i),e=', 'Zo=async i=>{let t=document.getElementById(i);' + G % (('t',) * 3) + 'let e=')
            s = re.sub(r'Cc\(Zo\(("d-\w+")\)\)', r'Cc(await Zo(\1))', s); s = one(s, 'let rt=Zo("a-"+q)', 'let rt=await Zo("a-"+q)')
    if 'naval' in p: pre = [x for x in pre if x[0] in ()]       # 12해전: 고른 해전 것만 받는다
    # 회색 그림(음영·높이·가면)은 셰이더가 .r 만 읽는다 → RGBA8(4바이트) 대신 R8(1바이트)로 올린다. 1028 = THREE.RedFormat
    if re.search(r'tC(:|=)\{value:', s):
        s, n = re.subn(r'\b(t[RSHDN])(:|=)\{value:(\w+\(\w+(?:,\{[^}]*\})?\))\}', r'\1\2{value:USN_R8(\3)}', s)
        if n: s = one(s, '<script>', '<script>var USN_R8=function(t){t.format=1028;return t}</script><script>'); print('R8', p, n)
    hint = ''.join('<link rel="preload" href="%s" as="%s"%s>' % (u, a, ' crossorigin' if a == 'fetch' else '') for u, a in pre)
    s = one(s, '</title>', '</title>' + hint); wr(p, s)
for p in sorted(glob.glob(R + 'museum/*.html')): museum(p[len(R):])
# 실크로드 재질판은 해상도를 줄이면 무대 그림이 깨진다(1024→512 시험에서 모래·산 질감이 무너짐을 확인). 크기는 그대로 두고 다시 압축만 한다
img('museum/silkroad/mat-c.webp', 0, 72); img('museum/silkroad/mat-n.webp', 0, 70); img('museum/silkroad/sand-nr-2048.webp', 0, 72)

# ── P5~P7 지도 11편 ────────────────────────────────────────────────────────────
EK = {'depth': (1536, 75), 'sea': (1024, 80), 'nx': (1536, 70), 'ny': (1536, 70), 'ao': (1536, 65), 'elev': (1024, 75), 'cloud': (1024, 60), 'alb': (1024, 80)}
s = rd('assets/discovery-3d-embed/usannote-earth-2k.js')
def ek(m):
    raw = base64.b64decode(m[2]); w, q = EK[m[1]]; b = enc(raw, w, q); LOG.append(('earth2k ' + m[1], len(raw), len(b))); return m[1] + ':"data:image/webp;base64,' + base64.b64encode(b).decode()
wr('assets/discovery-3d-embed/usannote-earth-2k.js', re.sub(r'(\w+):"data:image/webp;base64,([A-Za-z0-9+/=]+)', ek, s))
img('assets/alexander-fx/relief.93e694e8.webp', 4096, 75); img('assets/3d-lite/relief/mongol.b383d681.webp', 4096, 75)
img('assets/3d-lite/relief/bible-local.41b98ead.webp', 3072, 78); img('assets/3d-lite/relief/crusades.e8b11a04.webp', 2700, 78); img('assets/discovery-3d-embed/relief-4k.webp', 0, 55)
img('assets/alexander-fx/terrain-pbr.jpg', 1024, 85); img('assets/alexander-fx/units.webp', 0, 70)
img('assets/mongol-fx/tex/pbr-a.webp', 1024, 82); img('assets/mongol-fx/tex/pbr-n.webp', 1024, 82)
for p in glob.glob(R + 'episodes/*/episode.json'):
    p = p[len(R):]; d = json.loads(rd(p)); n = len(zlib.compress(json.dumps(d, ensure_ascii=False).encode(), 6))
    wr(p.replace('episode.json', 'i18n.json'), json.dumps(d.get('i18n', {}), ensure_ascii=False, separators=(',', ':'))); d['i18n'] = {}
    if len(d.get('map2d', {}).get('svg', '')) > 300000: del d['map2d']['svg']      # 로마: 코어의 buildSvg() 가 geo 에서 다시 그린다
    b = json.dumps(d, ensure_ascii=False, separators=(',', ':')); wr(p, b); LOG.append((p, n, len(zlib.compress(b.encode(), 6))))
h = rd('history-map.html'); v = re.search(r'data-episode="[^"]+\?v=(\w+)', h)[1]
wr('history-map.html', re.sub(r'(episodes/history/episode\.json\?v=)\w+(">|" )', r'\g<1>' + v + r'\2', h))

# ── P10 스페셜 ───────────────────────────────────────────────────────────────
img('specials/assets/journey-paint-s.v21.jpg', 0, 78); img('specials/assets/nautilus-world.v21.webp', 3072, 75); img('specials/assets/nautilus-inset.v21.webp', 1536, 75)
import numpy as np
q = 'specials/assets/journey-height.v21.webp'; raw = open(R + q, 'rb').read(); a = np.asarray(Image.open(io.BytesIO(raw)).convert('RGB')).copy()
a[..., 1] = (a[..., 1] >> 4 << 4) + 8                              # 높이 = R*256+G. 아래 4비트(전체 높이의 1/4096)를 버리면 무손실 압축이 잘 된다
b = io.BytesIO(); Image.fromarray(a).save(b, 'WEBP', lossless=True, quality=100, method=6, exact=True); wr(q, b.getvalue()); LOG.append((q, len(raw), len(b.getvalue())))
img('assets/alpine-engine/detail.webp', 1024, 85)
b = open(R + 'assets/alpine-engine/climbers.bin', 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; H = json.loads(b[8:8 + n]); D = zlib.decompress(b[8 + n:]); P = H['parts']; nv = P[-1]['v0'] + P[-1]['nv']
vv = ii = b''; keep = []
for x in P:                                                       # 첫 장면(1786년)에 나오는 사람만. 나머지는 장면별 파일로 나눈다
    if not x['id'].endswith('1786') and x['id'] != 'ladder': continue
    keep.append({'id': x['id'], 'v0': len(vv) // 16, 'nv': x['nv'], 'i0': len(ii) // 4, 'ni': x['ni']}); vv += D[x['v0'] * 16:(x['v0'] + x['nv']) * 16]; ii += D[nv * 16 + x['i0'] * 4:nv * 16 + (x['i0'] + x['ni']) * 4]
h = json.dumps({'v': 1, 'parts': keep}, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); c = b'ALP1' + struct.pack('<I', len(h)) + h + zlib.compress(vv + ii, 9)
wr('assets/alpine-engine/climbers.bin', c); LOG.append(('climbers(첫 장면)', len(b), len(c)))
s = rd('specials/stardust/player.js'); s2 = re.sub(r"preload='auto'|preload=\"auto\"", "preload='none'", s); LOG.append(('stardust preload 바꾼 곳', s.count("preload='auto'"), 0)); # 아직 아무것도 누르지 않았으면 브라우저가 소리를 막으므로 받지도 않는다. 첫 손짓에서 원래 있던 need 경로가 재생한다
s2 = one(s2, "function auPlay(){if(!hasAu())return;", "function auPlay(){if(!hasAu())return;if(navigator.userActivation&&!navigator.userActivation.hasBeenActive){need=true;voice();return;}")
wr('specials/stardust/player.js', s2)
x = rd('specials/index.html')
for k in ('xiyouji', 'nautilus', 'chibi', 'comedy'): x = re.sub(r'%s-hero\.webp' % k, '%s-hero-960.webp' % k, x)
wr('specials/index.html', x)

# ── P9 홈 ─────────────────────────────────────────────────────────────────
img('assets/hero-globe.webp', 1024, 80)
for p in glob.glob(R + 'assets/thumbs/*-map.webp'): img(p[len(R):], 480, 76)
for p in glob.glob(R + 'museum/img/*-thumb.webp') + glob.glob(R + 'specials/img/*-thumb.webp'): img(p[len(R):], 560, 74)

# ── P10 별의 먼지, 그리고 시험만 한 것 ──────────────────────────────────────────────
# ① (효과 없음, 제안에서 뺌) 화면 크기를 한 번만 읽기. 2차 세계대전·알렉산드로스 지도에서 두 번씩 재어 보니 빨라지지 않았다. 'vp' 를 붙이면 다시 시험할 수 있다
VP = "(function(){if(window.USN_VP)return;var v=window.USN_VP={w:innerWidth,h:innerHeight};addEventListener('resize',function(){v.w=innerWidth;v.h=innerHeight;},true);})();\n"
if 'vp' in sys.argv:
    wr('assets/shell/usn-head.js', VP + rd('assets/shell/usn-head.js'))
    for q in ('assets/core-v3.js', 'assets/shell/usn-shell.js'):
        x = rd(q); c = 0
        for a, b in (('Width', 'w'), ('Height', 'h')): x, k = re.subn(r'(?<![\w.$])(?:window\.)?inner%s(?![\w:])' % a, 'USN_VP.' + b, x); c += k
        wr(q, (VP if 'usn-shell' in q else '') + x); print('화면 크기 읽기 바꾼 곳', q, c)
# ② 별의 먼지: 사람 모양 점 60,000개 계산에서 배열 만들기와 Math.hypot 을 없앤다(결과는 비트까지 같다: perf/tools/stardust_same.js)
q = 'specials/stardust/engine.js'; x = rd(q)
x = one(x, "function sd(p,q){var a=q[0],b=q[1],ab_=add(b,a,-1),pa=add(p,a,-1),h=clamp(dot(pa,ab_)/dot(ab_,ab_),0,1),d=add(pa,ab_,-h);return[Math.hypot(d[0],d[1],d[2]/q[4])-mix(q[2],q[3],h),h];}",
  "function sd(p,q){var a=q[0],b=q[1],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=p[0]-a[0],v=p[1]-a[1],w=p[2]-a[2],h=clamp((u*x+v*y+w*z)/(x*x+y*y+z*z),0,1),i=u-x*h,j=v-y*h,k=(w-z*h)/q[4];return Math.sqrt(i*i+j*j+k*k)-mix(q[2],q[3],h);}")
wr(q, one(x, 'var e=sd(p,P[i])[0];', 'var e=sd(p,P[i]);'))

# ── P8 공용 스크립트 압축(esbuild) ────────────────────────────────────────────
if ES:
    L = [p for p in glob.glob(R + 'assets/**/*.js', recursive=True) + glob.glob(R + 'assets/**/*.css', recursive=True) + glob.glob(R + 'specials/*/*.js') + glob.glob(R + 'museum/silkroad/*.js') if '/vendor/' not in p and '.min.' not in p and 'usannote-earth-' not in p and os.path.getsize(p) < 3e6 and '/tools/' not in p]
    a = z = 0
    for p in L:
        q = p[len(R):]; src = O + q if os.path.exists(O + q) else p
        f = ['--minify-whitespace', '--minify-syntax'] if 'alpine-engine' in q or 'alexander-fx' in q else ['--minify']
        r = subprocess.run([ES, src, *f, '--charset=utf8', '--log-level=error', '--legal-comments=none'], capture_output=True)
        if r.returncode or not r.stdout: print('건너뜀', q, r.stderr[:120]); continue
        a += len(zlib.compress(open(src, 'rb').read(), 6)); z += len(zlib.compress(r.stdout, 6)); wr(q, r.stdout)
    LOG.append(('스크립트·CSS 압축 합계(gzip)', a, z))
for n, a, b in LOG: print('%-58s %8.0f KB → %7.0f KB  %4.0f%%' % (n, a / 1024, b / 1024, 100 * (b - a) / max(a, 1)))
