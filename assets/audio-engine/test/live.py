"""verify.py 가 부르는 실시간 검사: 수면 시간, 덕킹, 소리 문지기, 화면"""
import asyncio, os, re, subprocess
import numpy as np

MP3 = 'audio/exploration/scene-03.mp3'


async def open_demo(b, base, V, q='', size=(390, 844), lang='ko', touch=True):
    c = await b.new_context(viewport=dict(width=size[0], height=size[1]), has_touch=touch, is_mobile=touch and size[0] < 900, device_scale_factor=2 if touch else 1)
    p = await c.new_page(); p.bad = []
    p.on('pageerror', lambda e: p.bad.append('pageerror %s' % e)); p.on('console', lambda m: p.bad.append(m.text) if m.type == 'error' else None)
    p.on('response', lambda r: p.bad.append('%d %s' % (r.status, r.url)) if r.status >= 400 else None)
    await p.add_init_script("(() => { const A = window.AudioContext; window.__ctx = 0; window.AudioContext = new Proxy(A, { construct(t, a, n) { window.__ctx++; return Reflect.construct(t, a, n); } }); })()")
    await p.goto(base + V.DEMO + '?lang=' + lang + q); await p.wait_for_timeout(700)
    return p


async def sleep(b, base, a, V):
    print('\n수면 페이드아웃 (실제 길이로 만들어 잼)')
    p = await b.new_page(); await p.goto(base + '/__blank')
    for m in (15, 30, 45, 60):
        await p.evaluate("""async ([min, name]) => { const sr = 8000, c = new OfflineAudioContext(1, (min * 60 + 5) * sr, sr), x = UsnAudioMixer.create({ context: c }); x.night('rain', { minutes: min });
          x._mark.onended = null; const b = await c.startRendering(); await fetch('/' + name, { method: 'POST', body: b.getChannelData(0) }); }""", [m, 'sleep'])
        x = np.fromfile(os.path.join(V.TMP, 'sleep'), dtype='<f4'); n = 8000 * 10; d = 10 * np.log10((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-14)
        k = m * 6; h = k * 2 // 3; ref = d[2:h].mean(); hold = np.abs(d[2:h] - ref).max(); mid = d[(h + k) // 2] - ref; end = d[k - 1] - ref; up = np.diff(d[h:k]).max()
        V.say(hold < 2 and abs(mid + 30) < 2.5 and -62 < end < -56 and up < 1, '%d분' % m, '앞 %d분 고름(흔들림 %.1f dB), 그 뒤 %d분 동안 내려감: 가운데 %.1f dB, 끝 %.1f dB, 도중에 커짐 %.1f dB' % (m * 2 // 3, hold, m // 3, mid, end, max(0, up)))
    await p.close()
    p = await open_demo(b, base, V); await p.tap('#narr'); await p.wait_for_timeout(1500)
    await p.evaluate("() => { window.__t = performance.now(); mix.listen(k => { if (k === 'sleepend') window.__end = performance.now() - window.__t; }); mix.sleep(0.15); }")
    await p.wait_for_timeout(7600); low = await p.evaluate('docentAudio.volume'); await p.wait_for_timeout(2400)
    r = await p.evaluate('({ end: window.__end, ctx: mix.state().context, paused: docentAudio.paused, vol: docentAudio.volume, note: note.textContent })')
    V.say(r['end'] and abs(r['end'] - 9000) < 400 and r['ctx'] == 'suspended' and r['paused'] and r['vol'] == 1 and low < .5, '끝나면 모두 멈춤', '9초로 줄인 시험: %.1f초에 끝, 해설 음량 %.2f 까지 내려간 뒤 멈춤, 음량 설정은 %s 로 복구' % (r['end'] / 1000 if r['end'] else -1, low, r['vol']))
    await p.context.close()


def silences(V):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', os.path.join(V.ROOT, MP3), '-af', 'silencedetect=n=-38dB:d=0.25', '-f', 'null', '-'], capture_output=True, text=True).stderr
    s = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', r)]; e = [float(x) for x in re.findall(r'silence_end: (-?[\d.]+)', r)]
    return list(zip(s, e + [1e9] * (len(s) - len(e))))


async def duck(b, base, a, V):
    print('\n덕킹 (실제 해설 녹음을 틀고 50ms 마다 잼)'); gaps = silences(V)
    for how in ('cues', 'listen', 'playing'):
        p = await open_demo(b, base, V); await p.tap('#scenes [data-k=rain]'); await p.tap('#how [data-k=%s]' % how); await p.wait_for_timeout(2500)
        await p.evaluate("() => { window.__log = []; setInterval(() => { const s = mix.state(); __log.push([performance.now() / 1000, docentAudio.ended || docentAudio.paused ? -1 : docentAudio.currentTime, s.duckNowDb, mix.loudness(), s.detect[0]]); }, 50); }")
        await p.tap('#narr'); await p.wait_for_timeout(44600)
        L = await p.evaluate('__log'); await p.context.close()
        talk = [x for x in L if x[1] >= 0]; first = talk[0][0]; cut = [i for i in range(1, len(talk)) if talk[i][0] - talk[i - 1][0] > 1]; talk = talk[:cut[0]] if cut else talk; end = talk[-1][0]; rows = [x for x in L if x[0] < end + 4.6]
        loudest = [x[1] for x in talk if x[1] > .6 and not any(s <= x[1] <= e for s, e in gaps) and x[2] > -9.9]
        full = next(x[0] for x in rows if x[0] >= first and x[2] <= -9.9) - first; back = [x for x in rows if x[0] > end and x[2] > -.1]; back = back[0][0] - end if back else 99
        idle = np.mean([x[3] for x in L if x[0] < first - .2]) if L[0][0] < first - .2 else None; low = np.mean([x[3] for x in talk if x[2] < -9.9]); rest = np.mean([x[3] for x in rows if x[0] > end and x[2] > -.1])
        used = talk[len(talk) // 2][4]; swing = max(x[2] for x in talk if x[1] > .6)
        V.say(used == how and not loudest and full < .8 and 2.5 < back < 4.6 and -12 <= low - rest <= -8, how, '%.2f초에 -10 dB, 말하는 동안 덜 낮아진 때 %d번(가장 높을 때 %.1f dB), 해설이 끝나고 %.1f초에 걸쳐 복귀, 실제로 나간 소리 차이 %.1f dB' % (full, len(loudest), swing, back, low - rest))


REC = """async sec => { const o = window.USAN_GUARD ? USAN_GUARD.outlet()[0] : null, c = mix.ctx, s = c.createScriptProcessor(4096, 2, 2), L = []; (o || mix.meter).connect(s);
  const z = c.createGain(); z.gain.value = 0; s.connect(z); z.connect(c.createMediaStreamDestination()); s.onaudioprocess = e => { const a = e.inputBuffer.getChannelData(0), b = e.inputBuffer.getChannelData(1), x = new Float32Array(8192); for (let i = 0; i < 4096; i++) { x[2 * i] = a[i]; x[2 * i + 1] = b[i]; } L.push(x); };
  await new Promise(r => setTimeout(r, sec * 1000)); s.disconnect(); await fetch('/rec', { method: 'POST', body: new Blob(L) }); return [c.sampleRate, !!o]; }"""
HIDE = "h => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => h ? 'hidden' : 'visible' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }"


async def guard(b, base, a, V):
    print('\n사이트의 소리 문지기(usannote-audio-guard.js)와 함께')
    for s, night in (('rain', True), ('waves', True), ('waves', False), ('rain', False), ('storm', False)):
        p = await open_demo(b, base, V, '&guard=1'); await p.tap('#scenes [data-k=%s]' % s)
        if night:
            await p.tap('#night')
        await p.wait_for_timeout(6000); sr, on = await p.evaluate(REC, 45); i, m, pk = V.lufs('rec', sr); top = 20 * np.log10(np.abs(V.load('rec')).max())
        V.say(on and abs(i + 24) <= 1.5 and top <= -17.9, '%s %s' % (s, '밤의 서재' if night else '기본'), '문지기를 지난 소리 %.1f LUFS, 최대 %.1f dBFS(상한 -18)' % (i, top)); await p.context.close()


ST = """() => { const s = mix.state(), g = window.USAN_GUARD; return { ctx: s.context, on: s.on, keeps: s.keeps, mode: s.mode, duck: s.duckNowDb, db: mix.loudness(), voice: !docentAudio.paused, t: docentAudio.currentTime, note: note.textContent, keeping: g && g.state().keeping, locked: g && g.state().locked }; }"""
DEAD = lambda r: r['ctx'] == 'suspended' and not r['on'] and not r['voice'] and not r['keeping']
ALIVE = lambda r: r['ctx'] == 'running' and r['on'] and r['db'] > -60


async def away(b, base, a, V):
    print('\n화면 이탈: 기본은 멈추고, 밤의 서재만 잇는다')
    old = subprocess.run(['git', '-C', V.ROOT, 'show', '616f8083:assets/usannote-audio-guard.js'], capture_output=True, text=True).stdout
    for q, tag in (('', '문지기 없음'), ('&guard=1', '문지기 있음')):
        async def go(night, prep=None):
            p = await open_demo(b, base, V, q); await p.tap('#narr')
            if night:
                await p.tap('#night')
            if prep:
                await p.evaluate(prep)
            await p.wait_for_timeout(5500); return p
        st = lambda p: p.evaluate(ST)

        p = await go(False); await p.evaluate(HIDE, True); await p.wait_for_timeout(600); r1 = await st(p); await p.evaluate(HIDE, False); await p.wait_for_timeout(1500); r2 = await st(p); await p.tap('#ambSw'); await p.wait_for_timeout(1500); r3 = await st(p)
        V.say(DEAD(r1) and DEAD(r2) and r2['note'] and ALIVE(r3) and not r3['note'], '기본 · ' + tag, '멈춤, 돌아와도 멈춘 채, 한 번 누르면 이어짐' if DEAD(r1) else str([r1, r2, r3])); await p.context.close()

        p = await go(True); r0 = await st(p); await p.evaluate(HIDE, True); await p.wait_for_timeout(5000); r1 = await st(p); await p.evaluate(HIDE, False); await p.wait_for_timeout(1000); r2 = await st(p); await p.tap('#scenes [data-k=rain]'); await p.wait_for_timeout(1500); r3 = await st(p); await p.tap('#ambSw'); await p.wait_for_timeout(3600); r4 = await st(p)
        V.say(ALIVE(r1) and r1['voice'] and r1['t'] - r0['t'] > 4.5 and r1['duck'] < -7.9 and ALIVE(r2) and ALIVE(r3) and not r3['locked'] and r4['ctx'] == 'suspended' and not r4['keeping'], '밤의 서재 · ' + tag, '화면 밖 5초 동안 환경음 %.0f dBFS, 해설 %.1f초 진행, 덕킹 %.1f dB. 돌아와 소리 끄기도 듣는다' % (r1['db'], r1['t'] - r0['t'], r1['duck']) if ALIVE(r1) else str([r0, r1, r2, r3, r4])); await p.context.close()

        p = await go(True); await p.tap('#keep'); await p.evaluate(HIDE, True); await p.wait_for_timeout(600); r1 = await st(p)
        V.say(DEAD(r1), '밤의 서재에서 이어 듣기를 끔 · ' + tag, '멈춤' if DEAD(r1) else str(r1)); await p.context.close()

        p = await go(True); await p.evaluate(HIDE, True); await p.evaluate('mix.sleep(0.1)'); await p.wait_for_timeout(7600); r1 = await st(p); await p.evaluate(HIDE, False); await p.tap('#langs [data-k=en]'); await p.wait_for_timeout(1200); r2 = await st(p)
        V.say(DEAD(r1) and DEAD(r2), '화면 밖에서 수면 시간이 끝남 · ' + tag, '모두 멈추고, 돌아와 다른 단추를 눌러도 켜지지 않음' if DEAD(r1) and DEAD(r2) else str([r1, r2])); await p.context.close()

        p = await go(True); await p.evaluate(HIDE, True); await p.wait_for_timeout(300); await p.evaluate("window.dispatchEvent(new PageTransitionEvent('pagehide'))"); await p.wait_for_timeout(500); r1 = await st(p)
        V.say(r1['ctx'] == 'suspended' and not r1['on'] and not r1['keeping'], '다른 쪽으로 떠남 · ' + tag, '밤의 서재도 멈춤' if not r1['on'] else str(r1)); await p.context.close()

    q = '&guard=1'
    p = await open_demo(b, base, V, q); await p.evaluate("() => { addEventListener('click', () => { if (window.x) return; const c = window.x = new AudioContext(), o = c.createOscillator(); o.connect(c.destination); o.start(); window.y = new Audio('../../audio/exploration/scene-05.mp3'); y.play(); }); }")
    await p.tap('#narr'); await p.tap('#night'); await p.wait_for_timeout(2500); r0 = await p.evaluate('[x.state, y.paused]'); await p.evaluate(HIDE, True); await p.evaluate('() => { x.resume(); y.play().catch(() => 0); window.f = 0; requestAnimationFrame(() => f++); }'); await p.wait_for_timeout(800); r1 = await p.evaluate('[x.state, y.paused, f, mix.state().running]')
    V.say(r0 == ['running', False] and r1 == ['suspended', True, 0, True], '등록하지 않은 소리와 그리기', '밤의 서재가 이어지는 동안에도 모두 멈춤' if r1 == ['suspended', True, 0, True] else str([r0, r1])); await p.evaluate("mix.standard()"); await p.wait_for_timeout(400); r2 = await p.evaluate(ST)
    V.say(r2['ctx'] == 'suspended' and not r2['voice'], '화면 밖에서 밤의 서재를 끔', '그 자리에서 멈춤' if r2['ctx'] == 'suspended' else str(r2)); await p.context.close()
    p = await open_demo(b, base, V, q); await p.tap('#narr'); await p.tap('#night'); await p.wait_for_timeout(2500); await p.evaluate('() => { USAN_GUARD.hold(); USAN_GUARD.show(); }'); await p.wait_for_timeout(600); r = await p.evaluate(ST)
    V.say(DEAD(r), '예고편을 틀 때(화면은 보임)', '밤의 서재도 멈춤' if DEAD(r) else str(r)); await p.context.close()
    if old:
        c = await b.new_context(viewport=dict(width=390, height=844), has_touch=True); p = await c.new_page(); await p.route('**/usannote-audio-guard.js*', lambda r: r.fulfill(body=old, content_type='text/javascript')); await p.goto(base + V.DEMO + '?lang=ko&guard=1'); await p.wait_for_timeout(600)
        await p.tap('#narr'); await p.tap('#night'); await p.wait_for_timeout(2500); await p.evaluate(HIDE, True); await p.wait_for_timeout(600); r = await p.evaluate(ST); v = await p.evaluate('USAN_GUARD.version')
        V.say(v == '1.2' and r['ctx'] == 'suspended' and not r['on'] and not r['voice'], '옛 문지기(1.2)가 남아 있는 쪽', '예전처럼 멈춤' if not r['on'] else str(r)); await c.close()


LAYOUT = """() => { const W = innerWidth, H = innerHeight, bad = [], box = e => e.getBoundingClientRect(), dock = box(document.querySelector('.dock')), wm = box(document.querySelector('.usn-wm'));
  if (document.documentElement.scrollWidth > W || document.querySelector('main').scrollWidth > document.querySelector('main').clientWidth) bad.push('가로 넘침');
  document.querySelectorAll('button,h1,h2,label span,output,.sub').forEach(e => { if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) bad.push('글자 잘림 ' + e.textContent.slice(0, 20)); });
  document.querySelectorAll('button').forEach(e => { const b = box(e); if (b.width && (b.height < 44 || b.width < 36)) bad.push('누르는 자리 ' + e.textContent + ' ' + b.width + 'x' + b.height); });
  const n = document.querySelector('#note'), hit = (a, b) => a.width && b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  n.textContent = Object.values({ a: '화면을 벗어나 멈췄습니다. 누르면 이어집니다.' })[0]; if (hit(box(n), wm)) bad.push('안내와 서명 겹침'); if (hit(box(document.querySelector('#ambSw')), wm)) bad.push('단추와 서명 겹침'); if (hit(box(n), box(document.querySelector('#ambSw')))) bad.push('안내와 단추 겹침'); if (wm.top < dock.top) bad.push('서명이 막대 위로 나감'); n.textContent = '';
  if (!document.querySelector('.usn-wm svg')) bad.push('서명 우산 없음'); return bad; }"""


async def page(b, base, a, V):
    print('\n화면과 1탭 켜기 (자동재생 제한을 켠 크롬)')
    for size in ((390, 844), (844, 390), (1440, 900)):
        bad = []
        for lang in ('ko', 'en', 'ja', 'zh-TW', 'zh-CN'):
            p = await open_demo(b, base, V, size=size, lang=lang, touch=size[0] < 1000); pre = await p.evaluate('[window.__ctx, docentAudio.paused]')
            if pre != [0, True]:
                bad.append('%s 누르기 전에 소리 준비 %s' % (lang, pre))
            bad += ['%s %s' % (lang, x) for x in await p.evaluate(LAYOUT)]
            if a.shots:
                os.makedirs(a.shots, exist_ok=True); await p.screenshot(path=os.path.join(a.shots, '%dx%d-%s.png' % (*size, lang)))
            hit = p.tap if size[0] < 1000 else p.click; await hit('#ambSw'); await p.wait_for_timeout(1500); db = await p.evaluate('mix.loudness()')
            if db < -60:
                bad.append('%s 한 번 눌러도 소리 없음 %.0f' % (lang, db))
            await hit('#narr'); await p.wait_for_timeout(1500); r = await p.evaluate('({ t: docentAudio.currentTime, m: docentAudio.muted, d: mix.state().duckNowDb })')
            if r['t'] < .5 or r['m'] or r['d'] > -7.9:
                bad.append('%s 해설 %s' % (lang, r))
            if a.shots:
                await hit('#night'); await p.wait_for_timeout(5000); await p.screenshot(path=os.path.join(a.shots, '%dx%d-%s-on.png' % (*size, lang)))
                if size[0] == 390:
                    await p.evaluate("document.querySelector('main').scrollTop = 1e5"); await p.screenshot(path=os.path.join(a.shots, '%dx%d-%s-end.png' % (*size, lang)))
            bad += ['%s %s' % (lang, x) for x in p.bad]; await p.context.close()
        V.say(not bad, '%d×%d × 5개국어' % size, ' / '.join(bad[:6]) or '1탭에 소리 남, 넘침·잘림·겹침·콘솔 오류·4xx 0')
