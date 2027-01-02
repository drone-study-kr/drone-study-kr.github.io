#!/usr/bin/env python3
"""언어 지원 판정(assets/lang)을 브라우저에서 확인한다.

  python3 scripts/lang_gate_qa.py                 지금 자료 그대로, 작품 전편
  python3 scripts/lang_gate_qa.py --only ww1-map  한 편
  python3 scripts/lang_gate_qa.py --pilot         자료만 바꾼 시험판(저장소는 건드리지 않는다)
  --shots 폴더                                     시험판 화면을 저장한다

보는 것  ① 사선이 그어진 칸 = 파일을 직접 열어 본 결과  ② 그 칸을 누르면 언어가 그대로이고 '준비 중'이 뜬다
         ③ 사선이 없는 언어로 열면 본문이 비지 않는다  ④ pageerror · 4xx/5xx 0건
"""
import argparse, asyncio, functools, http.server, json, os, re, shutil, subprocess, sys, tempfile, threading

from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import build_lang  # noqa: E402

READ = '''()=>[...document.querySelectorAll('.lng[data-lang],.u3d-langitem[data-lang],.uln-item[data-value],.uwb-langs>.uwb-li,.lang-opt[data-code],.aud-opt[data-aud],.oe-seg>button[lang],.usn-menu>[role=option],[data-usn-lang]')].map((b,i)=>{b.dataset.qa=i;
 const N={'한국어':'ko','English':'en','日本語':'ja','繁體中文':'zh-TW','简体中文':'zh-CN'},c=b.dataset.aud||b.dataset.code||b.dataset.lang||b.dataset.usnLang||b.dataset.value||(b.closest('.usn-menu')?N[b.textContent.trim()]||'-':b.lang); return {i,c,kind:b.matches('.aud-opt')?'audio':b.closest('.uln-val')||b.closest('.usn-menu')&&document.querySelector('[id^=capLang][aria-expanded=true]')?'subs':'text',x:b.classList.contains('usn-lx'),tag:b.classList.contains('usn-la'),dis:b.getAttribute('aria-disabled'),extra:b.hasAttribute('data-usn-extra')}})'''
TIP = '''()=>{const g=document.querySelector('#goldToast.on,#usnLxTip.on');return g?g.textContent:''}'''
STATE = '''()=>[document.documentElement.lang,document.documentElement.getAttribute('data-lang'),location.search,localStorage.getItem('usan_lang'),localStorage.getItem('usannote_audio_lang_v1')].join('|')'''


def code(v):
    v = v.lower()
    return 'zh-TW' if re.match('zh.*(tw|hant)', v) else 'zh-CN' if v.startswith('zh') else v


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def copyfile(self, a, b):
        try:
            super().copyfile(a, b)
        except (BrokenPipeError, ConnectionResetError):
            pass


def serve(root):
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=root))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return 'http://127.0.0.1:%d/' % s.server_port


class Run:
    def __init__(self, browser, url, root):
        self.b, self.u, self.root, self.bad, self.rows = browser, url, root, [], 0

    async def page(self, path, lang=None, size=(390, 844), pref=None):
        ctx = await self.b.new_context(viewport={'width': size[0], 'height': size[1]}, locale='ko-KR')
        await ctx.route(lambda u: u.startswith('http') and not u.startswith(self.u), lambda r: r.abort())
        if pref:
            await ctx.add_init_script("if(!sessionStorage.qa){sessionStorage.qa=1;localStorage.setItem('usan_lang','%s')}" % pref)
        p = await ctx.new_page()
        p.errs = []
        p.on('pageerror', lambda e: p.errs.append('pageerror ' + str(e)[:160]))
        p.on('response', lambda r: p.errs.append('%d %s' % (r.status, r.url)) if r.status >= 400 else None)
        await p.goto(self.u + path + ('?lang=' + lang if lang else ''), wait_until='domcontentloaded', timeout=90000)
        return p

    async def ready(self, p, want=True):
        """언어 목록이 생기고 판정이 끝날 때까지"""
        try:
            await p.wait_for_function("()=>window.USN_LANG&&USN_LANG.langs.length", timeout=60000)
            if want:
                await p.wait_for_function("()=>document.querySelector('.u3d-langitem,.uwb-langs>.uwb-li,.lang-opt,.oe-seg>button[lang],#bLang')", timeout=60000)

        except Exception:
            return False
        await p.wait_for_timeout(1500)
        return True

    def no(self, what, why):
        self.bad.append('%s: %s' % (what, why))

    async def work(self, key, page, w):
        """한 작품: 목록의 사선 = 표, 누르면 안내만"""
        p = await self.page(page, 'ko')
        try:
            if not await self.ready(p):
                return self.no(key, '언어 목록을 찾지 못했다')
            if await p.evaluate('USN_LANG.key()') != key:
                self.no(key, '작품 이름을 %s 로 읽었다' % await p.evaluate('USN_LANG.key()'))
            n = x = t = 0
            pop = await p.evaluate("()=>!!document.querySelector('#bLang')")
            for _ in range(20):                       # 눌러야 생기는 목록은 화면 크기가 바뀌면 닫히므로 열릴 때까지 누른다
                if pop:
                    await p.evaluate("()=>document.querySelector('.usn-menu')||document.querySelector('#bLang').click()")
                    await p.wait_for_timeout(300)
                items = await p.evaluate(READ)
                if sum(o['c'] != '-' and not o['extra'] for o in items) >= 5:
                    break
            else:
                self.no(key, '언어 칸을 다 읽지 못했다 (%d칸)' % len(items))
            two = any(o['kind'] == 'audio' for o in items)
            for o in items:
                c, kind = code(o['c']), o['kind']
                if c not in w['_codes'] or o['extra']:
                    continue
                n += 1
                if kind == 'text' and o['c'] == '-':
                    continue
                ok = c in w.get(kind, w['text'] if kind == 'subs' else w['_codes'])
                if ok == o['x']:
                    self.no(key, '%s %s 지원 %s 인데 사선 %s' % (kind, c, ok, o['x']))
                tag = kind == 'text' and ok and not two and bool(w.get('audio')) and c not in w['audio']
                t += bool(o['tag'])
                if tag != bool(o['tag']):
                    self.no(key, '%s 음성 표 %s, 있어야 할 값 %s' % (c, o['tag'], tag))
                if not o['x']:
                    continue
                x += 1
                was = await p.evaluate(STATE)
                tip = await p.evaluate("i=>{document.querySelectorAll('#goldToast,#usnLxTip').forEach(e=>e.classList.remove('on'));const b=document.querySelector('[data-qa=\"'+i+'\"]');if(!b)return '목록이 닫힘';b.click();return ("+TIP+")()}", o['i'])
                await p.wait_for_timeout(60)
                if '준비 중' not in tip:
                    self.no(key, '%s %s 안내가 없다 (%r)' % (kind, c, tip))
                if await p.evaluate(STATE) != was:
                    self.no(key, '%s %s 를 눌렀더니 상태가 바뀌었다' % (kind, c))
                if await p.evaluate("()=>[...document.querySelectorAll('audio')].some(a=>!a.paused)"):
                    self.no(key, '%s %s 를 눌렀더니 소리가 재생됐다' % (kind, c))
            if not n:
                self.no(key, '확인한 칸이 없다')
            if two:
                n, x = await self.captions(p, key, w, n, x)
            for e in p.errs:
                self.no(key, e)
            self.rows += n
            print('%-34s 칸 %2d · 사선 %2d · 음성 표 %d' % (key, n, x, t), flush=True)
        finally:
            await p.context.close()

    async def captions(self, p, key, w, n, x):
        """지도의 자막 언어 목록은 눌러야 생기고, 화면 크기가 바뀌면 저절로 닫힌다. 열릴 때까지 다시 누른다"""
        have = w.get('subs', w['text'])
        for _ in range(12):
            await p.evaluate("()=>document.querySelector('.usn-menu')||document.querySelector('#capLangSel').click()")
            await p.wait_for_timeout(250)
            items = [o for o in await p.evaluate(READ) if o['kind'] == 'subs' and o['c'] != '-' and not o['extra']]
            if len(items) >= 5:
                break
        else:
            self.no(key, '자막 언어 목록을 읽지 못했다')
            return n, x
        for o in items:
            n += 1
            if (o['c'] in have) == o['x']:
                self.no(key, 'subs %s 지원 %s 인데 사선 %s' % (o['c'], o['c'] in have, o['x']))
            if o['x']:
                x += 1
                tip = await p.evaluate("i=>{const b=document.querySelector('.usn-menu [data-qa=\"'+i+'\"]');if(!b)return '닫힘';b.click();const g=document.querySelector('#goldToast.on,#usnLxTip.on');return g?g.textContent:''}", o['i'])
                if '자막은 준비 중' not in tip:
                    self.no(key, 'subs %s 안내가 없다 (%r)' % (o['c'], tip))
        return n, x

    async def body(self, key, page, codes):
        """되는 언어로 열면 글이 있고, 그 언어로 열린다"""
        for c in codes:
            p = await self.page(page, c.lower())      # 사이트 안의 주소는 모두 소문자다
            try:
                if not await self.ready(p):
                    self.no(key, '%s 로 열리지 않는다' % c)
                    continue
                for _ in range(40):
                    if code(await p.evaluate('document.documentElement.lang')) == c:
                        break
                    await p.wait_for_timeout(500)
                got = code(await p.evaluate("()=>document.documentElement.getAttribute('data-lang')||document.documentElement.lang"))
                txt = await p.evaluate("()=>document.body.innerText.replace(/\\s+/g,'').length")
                if got != c or txt < 20:
                    self.no(key, '%s 로 열었는데 %s, 글 %d자' % (c, got, txt))
                self.rows += 1
            finally:
                await p.context.close()


async def real(o, br):
    site = build_lang.Site(REPO)
    j, works = site.build()
    codes = [l['code'] for l in site.langs]
    paths = {site.key(p): p for p in site.pages()}
    r = Run(br, serve(REPO), REPO)
    sem = asyncio.Semaphore(o.jobs)

    async def one(k, w):
        async with sem:
            await r.work(k, paths[k], dict(w, _codes=codes))
            if o.body:
                await r.body(k, paths[k], [c for c in w.get('text', []) if c != 'ko'])
    await asyncio.gather(*[one(k, w) for k, _, w in works if not o.only or k.split('/')[-1] in o.only])
    return r


def overlay():
    """저장소를 가리키는 링크만 모은 시험용 사이트. 고칠 파일만 진짜 사본으로 바꾼다"""
    t = tempfile.mkdtemp(prefix='usn-lang-')
    for n in os.listdir(REPO):
        if n not in ('.git', '_backup', 'node_modules'):
            subprocess.run(['cp', '-rs', os.path.join(REPO, n), t], check=True)
    return t


class Site2:
    def __init__(self):
        self.root = overlay()

    def put(self, p, data):
        f = os.path.join(self.root, p)
        os.makedirs(os.path.dirname(f), exist_ok=True)
        if os.path.lexists(f):
            os.remove(f)
        with open(f, 'wb') as h:
            h.write(data if isinstance(data, bytes) else data.encode())

    def drop(self, p):
        os.remove(os.path.join(self.root, p))

    def json(self, p):
        return json.load(open(os.path.join(self.root, p), encoding='utf-8'))

    def build(self):
        subprocess.run([sys.executable, os.path.join(HERE, 'build_lang.py'), '--root', self.root], check=True, stdout=subprocess.DEVNULL)
        # 링크를 따라가 저장소의 표를 덮지 않았는지 본다
        return self.json('assets/lang/availability.json')['works']


async def pilot(o, br):
    s = Site2()
    bad, done = [], []

    def say(name, ok, more=''):
        done.append(name)
        print('%s %s%s' % ('🟢' if ok else '🔴', name, ' · ' + more if more else ''), flush=True)
        if not ok:
            bad.append(name + ' ' + more)
    try:
        voice = open(os.path.join(REPO, 'audio/ww1/scene-01.mp3'), 'rb').read()
        av = open(os.path.join(REPO, 'assets/lang/availability.json'), encoding='utf-8').read()
        s.put('assets/lang/availability.json', av)
        # ① 번외 01 을 한국어·영어만 있는 작품으로
        wb = s.json('assets/wordbook/stardust-3d.json')
        for it in wb['items']:
            it['l'] = it['l'][:2]
        s.put('assets/wordbook/stardust-3d.json', json.dumps(wb, ensure_ascii=False))
        for c, d in (('ja', 'ja'), ('zh-TW', 'zh-tw'), ('zh-CN', 'zh-cn')):
            s.drop('specials/stardust/i18n-%s.json' % c)
            s.drop('specials/stardust/%s.srt' % c)
            s.put('specials/stardust/audio/%s/narration.mp3' % d, b'')
        # ② 로마 3D 에 일본어 음성을 넣는다
        s.put('audio/roman-3d/roman-empire-3d-ja.mp3', voice)
        # ③ 명작관 한 편에 한국어 음성만 넣는다
        s.put('assets/audio/museum/mass-extinctions-3d/ko.mp3', voice)
        # ④ 1차 세계대전 지도에 일본어 음성 전 장면
        for i in range(1, 9):
            s.put('audio/ww1/ja/scene-%02d.mp3' % i, voice)
        # ⑤ 2차 세계대전 지도는 일본어가 한 장면 모자란다
        for i in range(1, 10):
            s.put('audio/ww2/ja/scene-%02d.mp3' % i, voice)
        s.put('audio/ww2/ja/scene-10.mp3', b'')
        # 성경 지도는 일본어 자막만 없다
        ej = s.json('episodes/bible/episode.json')
        for sc in ej['audio']['cues']['ko']:
            for c in sc:
                c[4] = ''
        s.put('episodes/bible/episode.json', json.dumps(ej, ensure_ascii=False))
        # ⑥ 새 작품: 규칙도 코드도 더하지 않고 자료만 둔다 (한국어·영어)
        t = open(os.path.join(REPO, 'specials/storm-sea-showcase-3d.html'), encoding='utf-8').read()
        s.put('tales/island/index.html', t.replace('../assets/', '../../assets/').replace('storm-sea/', '../../specials/storm-sea/'))
        for c, x in (('ko', '섬에 배가 닿았다'), ('en', 'A ship reached the island')):
            s.put('tales/island/i18n-%s.json' % c, json.dumps({'title': x, 'body': x}, ensure_ascii=False))
        s.put('tales/island/audio/ko/narration.mp3', voice)
        # ⑦ 새 언어: 목록에 한 줄, 십자군 지도에 그 언어 음성 전 장면
        lj = s.json('assets/lang/languages.json')
        lj['languages'].append({'code': 'fr', 'dir': 'fr', 'name': 'Français', 'short': 'FR', 'index': 5, 'soon': {
            'label': 'Bientôt', 'audioTag': 'Audio', 'text': '{name} : bientôt disponible', 'subs': '{name} : bientôt disponible', 'audio': '{name} : bientôt disponible'}})
        s.put('assets/lang/languages.json', json.dumps(lj, ensure_ascii=False))
        for i in range(1, 9):
            s.put('audio/crusades/fr/scene-%02d.mp3' % i, voice)

        w = s.build()
        say('저장소의 표는 그대로', open(os.path.join(REPO, 'assets/lang/availability.json'), encoding='utf-8').read() == av)
        say('표: 번외 KO+EN', w['specials/stardust-3d'] == {'text': ['ko', 'en'], 'subs': ['ko', 'en'], 'audio': ['ko', 'en']}, json.dumps(w['specials/stardust-3d']))
        say('표: 로마 3D 일본어 음성', w['roman-empire-3d']['audio'] == ['ko', 'en', 'ja'])
        say('표: 한 장면 모자란 음성은 없는 것', w['ww1-map']['audio'] == ['ko', 'ja'] and w['ww2-map']['audio'] == ['ko'])
        say('표: 새 작품이 저절로 들어옴', w.get('tales/island') == {'text': ['ko', 'en'], 'audio': ['ko']}, json.dumps(w.get('tales/island')))
        say('표: 자막만 없는 언어', 'ja' in w['bible-map']['text'] and 'ja' not in w['bible-map']['subs'])
        say('표: 새 언어', w['crusades-map']['audio'] == ['ko', 'fr'] and 'fr' not in w['crusades-map']['text'])

        u = serve(s.root)
        r = Run(br, u, s.root)
        codes = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN', 'fr']
        for k, pg in (('specials/stardust-3d', None), ('roman-empire-3d', None), ('museum/mass-extinctions-3d', None), ('ww1-map', None), ('ww2-map', None), ('bible-map', None), ('crusades-map', None), ('one-earth', 'one-earth/index.html'), ('tales/island', 'tales/island/index.html')):
            if o.works and k not in o.works:
                continue
            n = len(r.bad)
            await r.work(k, pg or k + '.html', dict(w[k], _codes=codes))
            say('화면: ' + k, len(r.bad) == n, '; '.join(r.bad[n:]))

        # 본문이 없는 언어의 주소와 저장된 언어
        for how, kw in (('주소', {'lang': 'ja'}), ('저장된 언어', {'pref': 'ja'})):
            p = await r.page('specials/stardust-3d.html', **kw)
            await p.wait_for_function("()=>document.querySelector('#h1')&&document.querySelector('#h1').textContent&&document.querySelector('#usnLxTip')&&document.querySelector('#usnLxTip').textContent", timeout=60000)
            await p.wait_for_timeout(1200)
            got = await p.evaluate("()=>[document.documentElement.lang,document.querySelector('#h1').textContent,document.querySelector('#usnLxTip').textContent,localStorage.getItem('usan_lang')]")
            say('없는 언어로 들어옴(%s) → English' % how, got[0] == 'en' and len(got[1]) > 3 and '日本語' in (got[2] or '') and (got[3] == 'ja' or 'pref' not in kw), json.dumps(got, ensure_ascii=False))
            await p.context.close()

        # 새로 들어온 음성은 눌러서 고를 수 있다
        for pg, c in (('ww1-map.html', 'ja'), ('crusades-map.html', 'fr')):
            p = await r.page(pg, 'ko')
            await r.ready(p)
            await p.wait_for_timeout(2500)
            await p.evaluate("c=>document.querySelector('.aud-opt[data-aud=\"'+c+'\"]').click()", c)
            await p.wait_for_timeout(600)
            st = await p.evaluate('USAN_LANG_AUDIO.state()')
            say('새 음성 고르기 %s %s' % (pg, c), st['playing'] == c and not p.errs, '%s %s' % (st['playing'], p.errs[:3]))
            await p.context.close()

        # 새 언어 칸은 어느 목록에나 사선으로 보인다
        for pg in ('bible-3d.html', 'museum/cosmic-zoom.html', 'one-earth/index.html', 'history-map.html', 'index.html'):
            p = await r.page(pg, 'ko')
            await r.ready(p, pg != 'index.html')
            got = [x for x in await p.evaluate(READ) if code(x['c']) == 'fr']
            say('새 언어 칸 ' + pg, bool(got) and all(x['x'] for x in got), '%d칸' % len(got))
            await p.context.close()

        # 표를 받지 못하면 아무것도 막지 않는다
        p = await br.new_page()
        await p.route('**/availability.json', lambda x: x.abort())
        await p.goto(u + 'specials/stardust-3d.html?lang=ko', wait_until='domcontentloaded')
        await p.wait_for_timeout(6000)
        say('표를 못 받으면 막지 않음', not await p.evaluate("()=>document.querySelector('.usn-lx')"))
        await p.close()
        # 촬영 화면에는 붙지 않는다
        p = await br.new_page()
        await p.goto(u + 'ww1-map.html?clean=1', wait_until='domcontentloaded')
        await p.wait_for_timeout(5000)
        say('?clean=1 에는 붙지 않음', not await p.evaluate("()=>window.USN_LANG||document.querySelector('.usn-lx,#usnLxTip')"))
        await p.close()

        if o.shots:
            await shots(r, o.shots)
    finally:
        shutil.rmtree(s.root, ignore_errors=True)
    print('시험판 %d건 가운데 실패 %d건' % (len(done), len(bad)))
    return bad


async def shots(r, to):
    """사람이 볼 화면: 실제 손가락 자리를 눌러 목록을 열고, 사선 칸을 누른 직후"""
    os.makedirs(to, exist_ok=True)
    for name, pg, opener, cell in (
            ('stardust', 'specials/stardust-3d.html', '[data-u=lang]', '.uwb-langs .uwb-li:nth-child(3)'),
            ('ww2-map', 'ww2-map.html', '#hLang,#gLang', '.aud-opt[data-aud=ja]'),
            ('roman-3d', 'roman-empire-3d.html', '#u3dLangBtn', '[data-usn-extra]'),
            ('one-earth', 'one-earth/index.html', '', '.oe-seg [data-usn-extra]')):
        for size in ((390, 844), (844, 390), (1440, 900)):
            p = await r.page(pg, 'ko', size)
            await r.ready(p)
            await p.wait_for_timeout(9000)
            await p.evaluate("()=>[...document.querySelectorAll('button')].filter(b=>/건너뛰기/.test(b.textContent)).forEach(b=>b.click())")
            await p.wait_for_timeout(600)
            g = await p.query_selector('.usn-gear button, .usn-cap button')
            if name in ('stardust', 'one-earth', 'ww2-map') and g:
                await p.evaluate("()=>{const b=[...document.querySelectorAll('button')].filter(x=>x.offsetWidth&&/설정|열기|메뉴|펼치/.test(x.title||x.getAttribute('aria-label')||''));b.length&&b[0].click()}")
                await p.wait_for_timeout(800)
            if opener:
                await p.evaluate("q=>{const a=[...document.querySelectorAll(q)];(a.find(x=>x.offsetWidth)||a[0]).click()}", opener)
                await p.wait_for_timeout(500)
            await p.evaluate("q=>{const e=document.querySelector(q);e&&e.click()}", cell)
            await p.wait_for_timeout(350)
            await p.screenshot(path=os.path.join(to, '%s-%dx%d.png' % (name, *size)))
            await p.context.close()


async def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('--only', nargs='*')
    a.add_argument('--pilot', action='store_true')
    a.add_argument('--body', action='store_true', help='되는 언어마다 열어 본문이 비지 않는지도 본다')
    a.add_argument('--shots')
    a.add_argument('--works', nargs='*', help='시험판에서 이 작품 화면만')
    a.add_argument('--jobs', type=int, default=3)
    o = a.parse_args()
    async with async_playwright() as pw:
        br = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'])
        if o.pilot:
            bad = await pilot(o, br)
        else:
            r = await real(o, br)
            bad = r.bad
            print('확인 %d칸 · 어긋남 %d건' % (r.rows, len(bad)))
        for b in bad:
            print('🔴 ' + b)
        await br.close()
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
