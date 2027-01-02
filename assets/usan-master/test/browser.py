#!/usr/bin/env python3
"""시범 2편(로마 · 대항해시대)의 지도와 3D 영상, One Earth 를 실제 브라우저로 본다. 저장소는 바꾸지 않는다(사본에서 돌린다)

  python3 assets/usan-master/test/browser.py [결과 폴더]      약 15분

  ① 그대로     고친 것이 없을 때: 허브가 이어지고, 작품이 받은 자료가 원본과 같다
  ② 한 번 고침  사본의 one-earth/data/edits.json 에 시험 글을 적고 build_master.py 한 번 → 작품 파일은 그대로인데 One Earth · 지도 · 영상 · 특집이 모두 바뀐다
  ③ 폴백       목록 없음 · 늦음 · 깨짐, 자료의 지문 다름, 모듈의 지문 다름, 작품 끔, ?master=off, 허브 파일 없음: 모두 원본으로 열린다
  ④ 시험 모듈   ?master=trial 에서 장수 · 현장음이 붙고, 평소 주소에서는 붙지 않는다
  ⑤ 재질 · 살아 있는 세계: 지문을 확인하고 불러와 판이 맞는지까지만(시범 2편에는 three.js 장면이 없어 붙이지 않는다)"""
import base64, functools, http.server, io, json, os, re, shutil, subprocess, sys, tempfile, threading, time
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')); OUT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else tempfile.mkdtemp(prefix='usan-master-'); os.makedirs(OUT, exist_ok=True)
LANG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']; VIEW = {'390x844': (390, 844), '844x390': (844, 390), '1440x900': (1440, 900)}; RES = []
def ok(c, name, note=''): RES.append({'ok': bool(c), 'name': name, 'note': str(note)[:400]}); print(('✓ ' if c else '🔴 ') + name + (' · ' + str(note)[:240] if note != '' else ''), flush=True)

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def copyfile(self, a, b):
        try: super().copyfile(a, b)
        except (ConnectionError, BrokenPipeError): pass      # 쪽을 닫아 받다 만 것
def serve(d):
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=d)); threading.Thread(target=s.serve_forever, daemon=True).start(); return 'http://127.0.0.1:%d/' % s.server_address[1]
def copy():
    d = tempfile.mkdtemp(prefix='usan-copy-'); t = os.path.join(d, 'site'); names = subprocess.run(['git', '-C', ROOT, 'ls-files', '-co', '--exclude-standard'], capture_output=True, text=True).stdout.split('\n')
    for f in names:
        f = f.strip('"')
        if not f or f.startswith(('_backup/', 'docs/', 'blog/')) or not os.path.isfile(os.path.join(ROOT, f)): continue
        os.makedirs(os.path.dirname(os.path.join(t, f)), exist_ok=True); shutil.copyfile(os.path.join(ROOT, f), os.path.join(t, f))
    return t
rj = lambda p: json.load(open(p, encoding='utf-8'))

class Tab:
    def __init__(s, br, base, view='1440x900', lang='ko', rules=(), sw=False):
        w, h = VIEW[view]; s.base, s.lang = base, lang; s.ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=w < 900, is_mobile=w < 900, service_workers='block'); s.err, s.net = [], []
        s.p = s.ctx.new_page(); s.p.on('pageerror', lambda e: s.err.append('pageerror ' + str(e)[:200])); s.p.on('console', lambda m: s.err.append('console ' + m.text[:200]) if m.type == 'error' else None); s.p.on('response', lambda r: s.net.append('%d %s' % (r.status, r.url[len(base):])) if r.status >= 400 and r.url.startswith(base) else None)
        s.p.route(lambda u: not u.startswith(base) and u.startswith('http'), lambda r: r.abort())      # 바깥 주소(통계 등)는 부르지 않는다
        for pat, f in rules: s.p.route(pat, f)
    def open(s, path, q=''):
        u = s.base + path + '?lang=' + (s.lang.lower() if '3d' in path else s.lang) + q; s.p.goto(u, wait_until='domcontentloaded', timeout=90000); return s
    def wait(s, js, ms=90000): 
        try: s.p.wait_for_function(js, timeout=ms, polling=400); return True
        except Exception as e: return False
    def js(s, x): return s.p.evaluate(x)
    def own(s): return [e for e in s.err if 'ERR_FAILED' not in e and 'net::' not in e]
    def close(s): s.ctx.close()
MAPOK = 'window.USN&&USN.loaded&&window.USAN_MASTER'; FILMOK = 'window.__READY===true&&window.USAN_MASTER'; EARTHOK = "document.documentElement.classList.contains('ready')&&window.USAN_MASTER"
PIN = "(id)=>{for(const S of USN.episode.scenes)for(const p of S.pins)if(p.id===id)return p}"
def visible(x):
    """그렸다고 보이는 것은 아니다(근접 연출이 덮을 수 있다). 장수를 그린 화소에서, 층을 켠 화면과 끈 화면이 얼마나 다른지 본다"""
    C = "document.querySelector('canvas.c2d-layer')"; shot = lambda o: (x.js("%s.style.opacity='%s'" % (C, o)), x.p.wait_for_timeout(300), Image.open(io.BytesIO(x.p.screenshot())).convert('L'))[2]
    on = shot('1'); m = Image.open(io.BytesIO(base64.b64decode(x.js("%s.toDataURL().split(',')[1]" % C)))).getchannel('A'); b = x.js("(r=>[r.left,r.top,r.width,r.height])(%s.getBoundingClientRect())" % C); off = shot('0'); x.js("%s.style.opacity='1'" % C)
    full = Image.new('L', on.size); full.paste(m.resize((round(b[2]), round(b[3]))), (round(b[0]), round(b[1]))); d = ImageChops.difference(on, off).tobytes(); k = [i for i, a in enumerate(full.tobytes()) if a > 200]; return len(k), sum(d[i] > 12 for i in k) / max(1, len(k))
def same(a, b): return json.dumps(a, sort_keys=True) == json.dumps(b, sort_keys=True)

EDITS = {'ev-rs2c': {'lat': .1, 'lon': .2, 't': 1, 'y': 1, 'd': 1}, 'ev-xs6d': {'lat': .1, 'lon': .1, 't': 1}, 'ev-xs3e': {'t': 1}, 'her-pont-du-gard': {'t': 1, 'd': 1}, 'climb-montblanc': {'t': 1, 'd': 1}}
MARK = ['[시험]', '[TEST]', '[試験]', '[測試]', '[测试]']
def edited():
    """사본에서만: 시험 글을 적고 도구를 한 번 돌린다. 특집 한 편(등반의 역사)도 사본에서 잇는다"""
    t = copy(); I = {i['id']: i for i in rj(t + '/one-earth/data/items.json')['items']}; T = [rj(t + '/one-earth/data/text-%s.json' % l) for l in LANG]; E = rj(t + '/one-earth/data/edits.json')
    for i, c in EDITS.items():
        was, new = {}, {}
        for k, v in c.items():
            if k in ('lat', 'lon'): was[k] = I[i][k]; new[k] = round(I[i][k] + v, 4)
            else: n = {'t': 0, 'y': 1, 'd': 3}[k]; was[k] = [x[i][n] for x in T]; new[k] = [m + ' ' + x[i][n] for m, x in zip(MARK, T)]
        E['edits'][i] = {'ok': '2027-01-02', 'why': '자동 시험(사본)', 'was': was, 'set': new}
    json.dump(E, open(t + '/one-earth/data/edits.json', 'w', encoding='utf-8'), ensure_ascii=False)
    S = rj(t + '/assets/usan-master/master.src.json'); S['works']['mountaineering-3d'] = {'state': 'on', 'kind': 'book', 'page': 'specials/mountaineering-3d.html', 'source': 'mountaineering-3d'}; json.dump(S, open(t + '/assets/usan-master/master.src.json', 'w', encoding='utf-8'), ensure_ascii=False)
    p = t + '/specials/mountaineering-3d.html'; h = open(p, encoding='utf-8').read(); h = h.replace('<title>', '<script src="../assets/usan-master/usan-master.js?v=1.0.0" data-work="mountaineering-3d"></script><title>', 1); open(p, 'w', encoding='utf-8').write(h)
    subprocess.run(['git', 'init', '-q'], cwd=t); subprocess.run(['git', 'add', '-A', '*.html'], cwd=t, capture_output=True)
    r = subprocess.run([sys.executable, t + '/scripts/build_master.py'], capture_output=True, text=True, cwd=t); open(OUT + '/edited-build.txt', 'w').write(r.stdout + r.stderr); ok(r.returncode == 0, '② build_master.py 한 번', r.stdout.strip().split('\n')[-1]); return t, E['edits']

def main():
    site = serve(ROOT); t, E = edited(); ed = serve(t)
    frozen = ['episodes/roman-empire/episode.json', 'episodes/exploration/episode.json', 'discovery-timeline-v2.json', 'roman-empire-3d.html', 'roman-empire-map.html', 'exploration-map.html', 'discovery-3d.html', 'assets/core-v3.js', 'assets/usannote-loader.js', 'assets/wordbook/mountaineering-3d.json', 'assets/monuments/data/roman-empire-map.json', 'assets/heritage/heritage.json']
    ok(all(open(ROOT + '/' + f, 'rb').read() == open(t + '/' + f, 'rb').read() for f in frozen), '② 작품과 엔진 파일 %d개는 그대로' % len(frozen))
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
        # ① 그대로
        for w in ('roman-empire-map', 'exploration-map'):
            for v in VIEW:
                got = []      # 허브를 끈 쪽과 견준다. 엔진이 읽어 들인 자료가 통째로 같아야 한다
                for q in ('', '&master=off'):
                    x = Tab(br, site, v).open(w + '.html', q); up = x.wait(MAPOK); st = x.js('USAN_MASTER.state()') if up else {}; got.append(x.js("(async()=>{const go=(v,up)=>{if(v===null||typeof v!=='object')return typeof v==='function'?'f':v;if(up.includes(v))return 'loop';const q=up.concat([v]);return Array.isArray(v)?v.map(x=>go(x,q)):Object.fromEntries(Object.keys(v).sort().map(k=>[k,go(v[k],q)]))},s=JSON.stringify(['scenes','i18n','reveal','figures','labels','flow','gloss','quiz'].map(k=>go(USN.episode[k],[]))),h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return s.length+':'+[...new Uint8Array(h)].map(b=>b.toString(16)).join('')})()") if up else None)
                    if not q: s, e, n = st, x.own(), x.net; x.p.wait_for_timeout(2500); x.p.screenshot(path='%s/1-%s-%s.png' % (OUT, w, v))
                    x.close()
                ok(got[0] and got[0] == got[1] and s['mode'] == 'synced' and not s['applied'] and not s['conflicts'] and not e and not n, '① %s %s: 허브를 켠 것과 끈 것의 자료가 같음' % (w, v), [s.get('mode'), (got[0] or '')[:16], (got[1] or '')[:16], e[:3], n[:3]])
        for w in ('roman-empire-3d', 'discovery-3d'):
            for v in VIEW:
                x = Tab(br, site, v).open(w + '.html'); up = x.wait(FILMOK, 180000); s = x.js('USAN_MASTER.state()') if x.js('!!window.USAN_MASTER') else {}; ok(up and s['mode'] == 'synced' and not s['applied'] and not x.own() and not x.net, '① %s %s' % (w, v), [s.get('mode'), s.get('why'), x.own()[:3], x.net[:3]]); x.p.screenshot(path='%s/1-%s-%s.png' % (OUT, w, v), timeout=90000); x.close()
        x = Tab(br, site).open('one-earth/index.html'); up = x.wait(EARTHOK); v4 = x.js("performance.getEntriesByType('resource').map(r=>r.name).filter(n=>/items\\.json/.test(n))") if up else []; M = rj(ROOT + '/assets/usan-master/manifest.json'); ok(up and v4 and v4[0].endswith('?v=' + M['data']['one-earth/data/items.json']) and not x.own(), '① One Earth: 자료 주소가 지문으로 바뀜', v4); x.close()
        # ② 한 번 고침
        e = E['ev-rs2c']['set']; m = E['ev-xs6d']['set']
        for li, l in enumerate(LANG):
            x = Tab(br, ed, '390x844' if li else '1440x900', l).open('roman-empire-map.html'); up = x.wait(MAPOK); p = x.js('(%s)("s2c")' % PIN) if up else {}; g = x.js('ROME.scene(1,%s,true).pins[2]' % json.dumps(l)) if up else {}; s = x.js('USAN_MASTER.state()') if up else {}
            ok(up and p['ll'] == [e['lon'], e['lat']] and (g.get('name') or '').startswith(MARK[li]) and not s['conflicts'] and not x.own(), '② 로마 지도 %s: 칸나이의 자리와 글' % l, [p.get('ll'), g.get('name'), s.get('conflicts'), x.own()[:2]])
            if not li and up:
                 r = x.js("fetch('assets/monuments/data/roman-empire-map.json?v=1').then(r=>r.json()).then(j=>j.items.filter(i=>i.m==='pont-du-gard')[0])"); ok(r['n'][0].startswith(MARK[0]) and r['t'][4].startswith(MARK[4]), '② 로마 지도: 유적 모형의 이름과 해설(퐁뒤가르)', r['n'][0])
            if not li:
                for b_, n in ((site, 'before'), (ed, 'after')):
                    y = Tab(br, b_).open('roman-empire-map.html', '&scene=2'); y.wait(MAPOK); y.wait('window.USAN_DGATE'); y.p.wait_for_timeout(1500); y.js('USAN_DGATE.seek(42)'); y.p.wait_for_timeout(3000); y.p.screenshot(path='%s/2-roman-map-%s.png' % (OUT, n)); y.close()
            x.close(); x = Tab(br, ed, '390x844', l).open('exploration-map.html'); up = x.wait(MAPOK); q = x.js('[(%s)("s6d").ll, ROME.scene(5,%s,true).pins[3].name, ROME.scene(2,%s,true).pins[4].name]' % (PIN, json.dumps(l), json.dumps(l))) if up else [None, '', '']
            ok(up and q[0] == [m['lon'], m['lat']] and q[1].startswith(MARK[li]) and q[2].startswith(MARK[li]) and not x.own(), '② 대항해시대 지도 %s: 막탄의 자리와 글, 아조레스의 글' % l, [q, x.own()[:2]]); x.close()
            x = Tab(br, ed, '390x844', l).open('one-earth/index.html', '&item=ev-rs2c'); up = x.wait(EARTHOK); x.wait("!document.getElementById('card').hidden", 30000); h = x.js("document.getElementById('cT').textContent"); ok(up and h.startswith(MARK[li]), '② One Earth %s: 같은 글' % l, h); x.close()
            x = Tab(br, ed, '1440x900', l).open('discovery-3d.html'); up = x.wait(FILMOK, 180000); s = x.js('USAN_MASTER.state()'); ok(up and s['applied'] == ['ev-xs6d:ll'] and not s['conflicts'] and not x.own(), '② 대항해시대 3D %s: 막탄의 핀' % l, [s['applied'], s['conflicts'], x.own()[:2]])
            if not li: x.p.screenshot(path=OUT + '/2-discovery-3d.png', timeout=90000)
            x.close(); x = Tab(br, ed, '1440x900', l).open('roman-empire-3d.html'); up = x.wait(FILMOK, 180000); s = x.js('USAN_MASTER.state()'); ok(up and s['applied'] == ['ev-rs2c:ll'] and not s['conflicts'] and not x.own(), '② 로마 3D %s: 칸나이의 핀' % l, [s['applied'], s['conflicts'], x.own()[:2]]); x.close()
        x = Tab(br, ed).open('specials/mountaineering-3d.html'); x.wait('window.USAN_MASTER'); j = x.js("fetch('/assets/wordbook/mountaineering-3d.json?v=1').then(r=>r.json()).then(j=>j.items[0].l.map(l=>l.t))"); ok(all(a.startswith(b) for a, b in zip(j, MARK)), '② 특집(사본에서만 이음) 등반의 역사: 설명 창 자료 5개국어', j); x.close()
        # ③ 폴백
        new = rj(ROOT + '/episodes/roman-empire/episode.json')['scenes'][1]['pins'][2]
        def orig(name, rules, q='', hub=True, base=ed):
            x = Tab(br, base, rules=rules).open('roman-empire-map.html', q); up = x.wait('window.USN&&USN.loaded'); p = x.js('(%s)("s2c")' % PIN) if up else {}; s = x.js('window.USAN_MASTER?USAN_MASTER.state():null'); ok(up and p['ll'] == new['ll'] and p['name'] == new['name'] and (not hub or s['mode'] in ('original', 'off')) and not [a for a in x.err if 'pageerror' in a], '③ ' + name, [s and s['mode'], s and s['why'], x.own()[:2]]); x.close()
        bad = lambda b: (lambda r: r.fulfill(status=200, content_type='application/json', body=b))
        orig('목록이 없음(404)', [('**/usan-master/manifest.json*', lambda r: r.fulfill(status=404, body=''))]); orig('목록이 늦음(6초)', [('**/usan-master/manifest.json*', lambda r: (time.sleep(6), r.continue_()))]); orig('목록이 깨짐', [('**/usan-master/manifest.json*', bad('{'))]); orig('다른 형식의 목록', [('**/usan-master/manifest.json*', bad('{"schema":"usannote.master/9"}'))])
        orig('자료의 지문이 다름(올리는 도중)', [('**/usan-master/data/*', bad('{"parts":[]}'))]); orig('허브 파일이 없음', [('**/usan-master/usan-master.js*', lambda r: r.abort())], hub=False); orig('?master=off', [], '&master=off')
        M = rj(t + '/assets/usan-master/manifest.json'); M['works']['roman-empire-map']['state'] = 'off'; orig('작품 하나만 끔(state: off)', [('**/usan-master/manifest.json*', bad(json.dumps(M)))])
        def drift(r):
            j = rj(t + '/episodes/roman-empire/episode.json'); p = j['scenes'][1]['pins'][2]; p['ll'] = [15, 40]; p['name'] = '그사이 바뀐 이름'; r.fulfill(status=200, content_type='application/json', body=json.dumps(j))
        x = Tab(br, ed, rules=[('**/episodes/roman-empire/episode.json*', drift)]).open('roman-empire-map.html'); x.wait(MAPOK); p = x.js('(%s)("s2c")' % PIN); s = x.js('USAN_MASTER.state()'); ok(p['ll'] == [15, 40] and p['name'] == '그사이 바뀐 이름' and 'ev-rs2c:ll' in s['conflicts'] and 'ev-rs2c:t:ko' in s['conflicts'], '③ 원본이 그사이 바뀜: 덮어쓰지 않고 conflicts 에 적음', s['conflicts']); x.close()
        # ④ 시험 모듈
        M0 = rj(ROOT + '/assets/usan-master/manifest.json')
        x = Tab(br, site).open('roman-empire-map.html'); x.wait(MAPOK); x.p.wait_for_timeout(3000); s = x.js('USAN_MASTER.state()'); ok(set(s['modules'].values()) == {'trial'} and not x.js('!!(window.C2D||window.USAN_AUDIO)'), '④ 평소 주소에서는 승인 전 모듈을 받지 않음', s['modules']); x.close()
        for w, v, sc, sc_at in (('roman-empire-map', '1440x900', 1, 33), ('roman-empire-map', '390x844', 1, 33), ('exploration-map', '1440x900', 2, 58), ('exploration-map', '390x844', 5, 20)):
            x = Tab(br, site, v).open(w + '.html', '&master=trial&scene=%d' % (sc + 1)); up = x.wait(MAPOK) and x.wait("(m=>/attached/.test(m['commander-2d'])&&/attached/.test(m.audio))(USAN_MASTER.state().modules)", 60000); s = x.js('USAN_MASTER.state()'); ok(up and not x.own() and not x.net, '④ %s %s: 장수 · 현장음이 붙음' % (w, v), [s['modules'], x.own()[:3], x.net[:3]])
            if up:
                x.js('USAN_DGATE.play()'); played = x.wait("USAN_DGATE.state().playing&&USAN_AUDIO.state().playing.length>0", 25000); snd = x.js('USAN_AUDIO.state().playing'); x.js('USAN_DGATE.seek(%d)' % sc_at); x.p.wait_for_timeout(2500)
                best = (0, 0)
                for _ in range(6):      # 카메라가 멎고 앞 연출이 걷힐 때까지 기다리며 본다
                    best = max(best, visible(x), key=lambda q: q[1])
                    if best[1] > .5: break
                    x.p.wait_for_timeout(1500)
                ink, seen = best; off = x.js('USAN_AUDIO.state().playing'); ok(ink > 120 and seen > .5, '④ %s %s: 장수가 화면에 보임' % (w, v), '그린 %d화소 가운데 %d%%가 보임' % (ink, seen * 100)); ok(played and not off, '④ %s %s: 재생 중에만 현장음' % (w, v), [snd, '멈춘 뒤', off]); x.p.screenshot(path='%s/4-%s-%s.png' % (OUT, w, v))
                x.wait('window.USN_PEOPLE&&USN_PEOPLE.count()>0', 20000); n = x.js("USN_PEOPLE.list(),document.querySelectorAll('.usn-pp-r button').length"); ok(n > 0, '④ %s %s: 위인 연표' % (w, v), n)
            x.close()
        x = Tab(br, site).open('exploration-map.html', '&master=trial&scene=3'); x.wait(MAPOK); x.wait("/attached/.test(USAN_MASTER.state().modules['commander-2d'])", 60000); x.js('USAN_DGATE.seek(30)'); x.p.wait_for_timeout(3000); n = visible(x); ok(n[1] < .3, '④ 근접 항해 연출 중에는 연출이 장수를 덮음(둘이 겹쳐 보이지 않음)', '%d%%' % (n[1] * 100)); x.close()
        for w in ('roman-empire-3d', 'discovery-3d'):
            x = Tab(br, site).open(w + '.html'); up = x.wait(FILMOK, 180000) and x.wait("document.querySelector('.usn-pp-o')", 60000); u = x.js("performance.getEntriesByType('resource').map(r=>r.name).filter(n=>/people\\.json/.test(n))"); ok(up and u and u[0].endswith('?v=' + M0['data']['assets/people/people.json']) and not x.own(), '④ %s: 쪽이 부르는 위인 모듈과 함께 돌고, 그 자료도 지문으로 받음' % w, [u, x.own()[:2]]); x.p.screenshot(path='%s/4-%s.png' % (OUT, w), timeout=90000); x.close()
        x = Tab(br, site, rules=[('**/commander-2d/data.js*', lambda r: r.fulfill(status=200, content_type='text/javascript', body='window.BAD=1'))]).open('roman-empire-map.html', '&master=trial'); x.wait(MAPOK); x.wait("/fallback/.test(USAN_MASTER.state().modules['commander-2d'])", 30000); s = x.js('USAN_MASTER.state()'); ok('fallback' in s['modules']['commander-2d'] and not x.js('!!window.BAD') and x.js('USN.loaded'), '④ 지문이 다른 모듈은 실행하지 않고 그것만 빠짐', s['modules']); x.close()
        # ⑤
        x = Tab(br, site).open('one-earth/index.html'); x.wait(EARTHOK); r = x.js("Promise.all(['materials','living'].map(k=>USAN_MASTER.use(k).then(m=>k+' '+m.VERSION,e=>'X '+e.message)))"); ok(r == ['materials 2.0.0', 'living 1.0.0'], '⑤ 재질 · 살아 있는 세계: 불러오기와 판 확인', r); x.close(); br.close()
    json.dump(RES, open(OUT + '/result.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1); n = sum(not r['ok'] for r in RES); print('%d항목 · 🔴 %d · %s' % (len(RES), n, OUT)); shutil.rmtree(os.path.dirname(t), ignore_errors=True); return 1 if n else 0
if __name__ == '__main__': sys.exit(main())
