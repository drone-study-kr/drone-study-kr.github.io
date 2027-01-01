"""Run from repository root with Playwright, Pillow and PyMuPDF. CHROME overrides the browser binary."""
import json,os,threading
import http.server as http
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import fitz
class Quiet(http.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=http.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:%s/assets/my-timeline/'%server.server_port
d=json.loads(Path('assets/my-timeline/one-earth.json').read_text())
ids=[e['id'] for e in d['events']]
assert len(ids)==len(set(ids))==998 and sum(bool(e.get('np')) for e in d['events'])==30
sample='i-fire,a-colosseum,r1453,o3e,d1492,w1b,x10g,i-internet'
errors=[]
Path('qa_out').mkdir(exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-webgl'])
    p=b.new_page(viewport={'width':390,'height':844},has_touch=True)
    p.on('requestfailed',lambda r:print('Failed request',r.url[:160],r.failure) if 'ERR_ABORTED' not in str(r.failure) else None)
    p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:180]+' '+m.location['url'][:150]) if m.type=='error' else None)
    p.set_default_timeout(30000)
    click=p.click
    ev=p.evaluate
    def visit(suffix='',page='view.html'):
        p.goto("about:blank")
        p.goto(base+page+suffix)
        p.wait_for_selector('main section, main .empty')
    def view(name):click('[data-mode='+name+']')
    def waitEarth():
        p.wait_for_function("document.querySelector('.sky iframe')?.contentWindow.createEarth && tour?.state()?.ids.length")

    visit('','view.html')
    assert ev("index.size===1507 && events.filter(playable).length===1477")
    assert ev("events.every(e=>langs.every(l=>e.i18n[l]?.[0]))")
    assert ev("events.filter(playable).every(e=>Math.abs(e.lat)<=90 && Math.abs(e.lng)<=180)")
    assert ev("events.every(e=>['eventId','startYear','endYear','lat','lng','category','workId','uncertainty','i18n','experienceMode'].every(k=>k in e))")
    assert ev("Object.values(lexicon).every(s=>s.split('|').length===5)")
    print('PASS original data matches all 998 records, 30 no-pin, schema, translations')
    assert p.is_disabled('#export')
    view('earth');view('list');view('timeline')
    click('#add');click('#results input[value="r1453"]');click('#commit')
    click('.star');click('.event');p.fill('article textarea','비공개 <x> 987')
    p.reload();p.wait_for_selector('article')
    state=ev('JSON.parse(localStorage.getItem(key))')
    assert state['books'][0]['items']==[{'eventId':'r1453','memo':'비공개 <x> 987','star':True}]
    click('.event');click('.map');waitEarth();assert p.is_disabled('#play') and '987' in p.inner_text('#caption')
    click('#settings');click('#lock');click('#close')
    assert p.is_visible('#pan')
    click('.usn-home');click('.usn-pinz button')
    before=ev("tour.state().lon")
    p.focus('#pan');p.keyboard.down('ArrowRight');p.wait_for_timeout(350);p.keyboard.up('ArrowRight')
    p.wait_for_function('x=>tour.state().lon!==x',arg=before)
    view('timeline');view('earth');waitEarth()
    assert p.is_visible('#pan') and ev("tour.state().lon")!=before
    click('#settings');click('#lock');click('#close')
    assert not p.is_visible('#pan')
    print('PASS shared joystick, camera position restored, lock off')
    view('timeline');p.wait_for_selector('article')
    click('#choose');click('#new');p.fill('#name','비교 <b>');click('#save')
    assert not p.locator('article').count()
    click('#add')
    for name in sample.split(',')[:5]:click('#results input[value="'+name+'"]')
    click('#commit')
    assert p.locator('article').count()==5 and p.inner_text('#choose strong')=='비교 <b>'
    click('#choose');click('[data-book="0"]');assert p.locator('article').count()==1
    click('#choose');click('[data-book="1"]');click('article:first-child .star')
    click('#filter');click('#only');click('#apply');assert p.locator('article').count()==1
    click('#filter');click('#reset')
    click('#more');click('#axis');assert p.locator('main.horizontal').count()
    click('#more');click('#axis')
    view('list'); view('timeline'); view('earth');waitEarth()
    assert '4 /' in p.inner_text('#count')
    click('#play');p.locator('#seek').evaluate("el=>{el.value=2;el.dispatchEvent(new Event('input'))}")
    assert p.locator('.peers button').count()==1
    assert set(ev('tour.state().ids'))=={'o3e','r1453'}
    p.select_option('#rate','2');click('#play');click('#cc');p.select_option('#language','ja')
    click('#more');click('#stats')
    p.wait_for_function("document.querySelector('#counter').textContent==='4 / 4'",timeout=12000)
    click('#close');click('#more');click('#share');link=p.input_value('#link')
    assert '987' not in link and 'memo' not in link
    receiver=b.new_page(viewport={'width':390,'height':844})
    receiver.goto(link);receiver.wait_for_selector('#seek')
    assert receiver.evaluate('visible().length')==5 and receiver.evaluate('lang')=='ja'
    assert receiver.evaluate('localStorage.getItem(key)') is None
    receiver.close();click('#close')
    view('timeline');click('#more');click('#clear');click('#confirm');assert p.locator('article').count()==0
    click('#choose');click('[data-book="0"]');assert p.locator('article').count()==1
    print('PASS 0/1/5, isolated books, notes, star filter, axis, three modes, back, same-year, settings playback, URL reopened in clean profile')
    for width,height in [(390,844),(844,390),(820,1180),(1440,900)]:
        p.set_viewport_size(dict(width=width,height=height))
        visit('#ids='+sample+','+','.join(ids[:22]))
        for lang in ['ko','en','ja','zh-tw','zh-cn']:
            p.select_option('#language',lang)
            full,overflow=ev("""()=>{const main=document.querySelector('main'),rows=[...document.querySelectorAll('article')],end=main.getBoundingClientRect().bottom;
            return [rows.filter(r=>r.getBoundingClientRect().bottom<=end).length,
            ['main','header','footer','nav'].some(s=>{const v=document.querySelector(s);return v.scrollWidth>v.clientWidth+1})]}""")
            print(width,lang,p.locator('article').count(),'rows, visible',full,'overflow',overflow)
            assert not overflow and (width!=390 or 5<=full<=6)
            assert p.locator('article').count()>=20
            view('list');view('timeline')
            if lang=='en':p.screenshot(path='qa_out/check-%s.png'%width)
        view('earth');waitEarth()
        for lang in ['en','ja','zh-tw','zh-cn','ko']:
            p.select_option('#language',lang)
            assert ev("document.querySelector('.deck .row').scrollWidth<=document.querySelector('.deck .row').clientWidth+1")
            assert ev('tour.state().lang')==lang
        view('timeline')
    p.set_viewport_size(dict(width=390,height=844))
    visit('#ids='+sample+','+','.join(ids[:22]))
    click('#export');click('#poster');click('#preview');assert p.locator('#preview.large').count()
    click('#preview');click('summary');click('.swatch[data-color="4"]');click('#dark');click('#land')
    assert p.locator('.swatch').count()==6
    with p.expect_download() as out:click('#png')
    im=Image.open(out.value.path());assert im.width>4900 and im.height>3400;im.verify()
    print('PASS PNG',im.size)
    ev('window.print=()=>{window.called=true}')
    for btn,size,n in [('poster',420,1),('paper',297,3)]:
        click('#'+btn);click('#pdf');assert ev('window.called')
        pdf=p.pdf(prefer_css_page_size=True,print_background=True)
        doc=fitz.open(stream=pdf,filetype='pdf')
        print(btn,'PDF',len(doc),'pages',doc[0].rect)
        assert len(doc)==n and abs(doc[0].rect.width*25.4/72-size)<1
        assert all(len(page.get_images()) for page in doc)
        doc[0].get_pixmap(matrix=fitz.Matrix(.55,.55)).save('qa_out/'+btn+'.png')
        ev("window.dispatchEvent(new Event('afterprint'))")
    click('#close')
    visit('#ids=v1a&view=earth')
    assert not p.locator('iframe').count() and '0 /' in p.inner_text('main')
    print('PASS skipped unpinned, export PDF print layout')
    assert not errors,errors[:6]
    b.close()
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
    p.on('requestfailed',lambda r:print('Failed request',r.url[:160],r.failure) if 'ERR_ABORTED' not in str(r.failure) else None)
    p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:180]+' '+m.location['url'][:150]) if m.type=='error' else None)
    p.set_default_timeout(90000)
    ev=p.evaluate
    # Keep local tests out of the production analytics property. Site assets are served unmodified.
    p.route("https://www.googletagmanager.com/gtag/js**",lambda route:route.fulfill(status=204))
    p.goto(base+'../../index.html?lang=ko',wait_until='domcontentloaded')
    p.wait_for_function("window.UsanMyTimeline && window.USN_BACK")
    ev("localStorage.setItem('usannote_mytl_v1',JSON.stringify({ids:['rs1a','k01','ts5a','hj1a','vs1a','mm8d'],t:'한국과 로마',v:false}))")
    p.reload(wait_until='domcontentloaded')
    p.wait_for_function("window.UsanMyTimeline && window.USN_BACK")
    p.keyboard.press("Shift")
    ev("UsanMyTimeline.open('mine')")
    f=p.frame_locator('#mtl .mtl-view')
    f.locator('article').first.wait_for()
    assert f.locator('article').count()==6
    f.locator('article').first.evaluate("el=>window.testMarker=true")
    for language in ['en','ko']:
        ev('l=>document.documentElement.dataset.lang=l',language)
        f.locator('html[lang='+language+']').wait_for(state='attached')
        assert f.locator('article').first.evaluate("el=>window.testMarker")
    print('legacy IDs',ev('UsanMyTimeline.ids()'))
    f.locator('article .star').first.click()
    f.locator('#more').click()
    p.wait_for_function("USN_BACK.list().includes('timeline-panel')")
    n=ev('USN_BACK.list().length')
    ev('history.back()')
    f.locator('dialog').wait_for(state='hidden')
    p.wait_for_function("n=>USN_BACK.list().length===n-1",arg=n)
    p.screenshot(path='qa_out/host.png')
    assert p.locator('#mtl[open]').count()==1
    ev('history.back()')
    p.wait_for_selector('#mtl[open]',state='hidden')
    assert ev("JSON.parse(localStorage.usannote_mytl_v1).books[0].items.find(x=>x.eventId==='k01').star")
    print('PASS S23 hierarchy and v2 migration')
    ev("document.querySelector('[data-seg=mine]').click()")
    inline=p.frame_locator('.mtl-card iframe')
    inline.locator('article').first.wait_for(state='attached')
    assert inline.locator('article').count()==6
    ev("document.querySelector('[data-seg=uni]').click()")
    p.goto(base+'../../korea-3d-hub.html',wait_until='domcontentloaded')
    p.wait_for_function("window.UsanMyTimeline && window.USN_BACK")
    p.keyboard.press("Shift")
    ev("UsanMyTimeline.open('mine')")
    f.locator('article').first.wait_for()
    assert f.locator('article').count()==6
    print('PASS inline home and Korea hub')
    p.goto(base+'../../index.html?clean=1',wait_until='domcontentloaded')
    assert not ev("!!window.UsanMyTimeline")
    print('PASS clean mode')
    assert not errors,errors[:6]
    b.close()
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    p=b.new_page(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
    p.on('requestfailed',lambda r:print('Failed request',r.url[:160],r.failure) if 'ERR_ABORTED' not in str(r.failure) else None)
    p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:180]+' '+m.location['url'][:150]) if m.type=='error' else None)
    p.set_default_timeout(90000)
    ev=p.evaluate
    visit('#ids=r1453,o3e&view=earth')
    waitEarth()
    p.wait_for_function('tour?.state()?.pins.length===2')
    st=ev("tour.state()")
    assert st['webgl'] and st['year']==1453 and set(st['pins'])=={'o3e','r1453'},st
    print('PASS WebGL2 and both 1453 pins')
    assert not errors,errors[:6]
    b.close()
print('PASS. No browser errors.')
