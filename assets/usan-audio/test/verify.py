#!/usr/bin/env python3
"""USAN AUDIO ENGINE 실측 검사. 자동재생 제한을 켠 브라우저에서 데모를 열고 스피커로 나가는 신호를 잰다.

  python3 assets/usan-audio/test/verify.py [--shots 폴더]

재는 데 쓰는 시험음(사인파)은 이 파일이 메모리에서 만들어 브라우저에 건넨다. assets/sfx/ 에는 아무것도 쓰지 않는다.
"""
import argparse
import functools
import hashlib
import http.server
import json
import math
import os
import struct
import sys
import tempfile
import threading
import time

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
DEMO = '/assets/usan-audio/demo.html'
VIEWS = [(360, 780), (390, 844), (844, 390), (768, 1024), (1440, 900)]
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
TAP = '''(() => { const c = AudioNode.prototype.connect; window.__tap = null;
AudioNode.prototype.connect = function (to) { if (to instanceof AudioDestinationNode) { const a = to.context.createAnalyser(); a.fftSize = 4096; c.call(this, a); window.__tap = a; } return c.apply(this, arguments); };
const C = window.AudioContext, d = C.prototype.decodeAudioData; window.__decoded = 0; C.prototype.decodeAudioData = function () { window.__decoded++; return d.apply(this, arguments); };
const S = AudioBufferSourceNode.prototype.start; window.__src = []; AudioBufferSourceNode.prototype.start = function () { window.__src.push(this); return S.apply(this, arguments); };
window.__rms = () => { if (!window.__tap) return 0; const x = new Float32Array(4096); __tap.getFloatTimeDomainData(x); return Math.sqrt(x.reduce((s, v) => s + v * v, 0) / 4096); };
window.__peak = () => { const x = new Float32Array(4096); __tap.getFloatTimeDomainData(x); return x.reduce((m, v) => Math.max(m, Math.abs(v)), 0); };
window.__rec = []; window.__start = () => { __rec.length = 0; clearInterval(window.__it); const t0 = performance.now(); window.__it = setInterval(() => __rec.push([(performance.now() - t0) / 1000, __rms()]), 20); }; })()'''


def sine(hz, sec=3, sr=48000, amp=1.0):
    n = int(sec * sr)
    d = b''.join(struct.pack('<h', round(32767 * amp * math.sin(2 * math.pi * hz * i / sr))) for i in range(n))
    return b'RIFF' + struct.pack('<I', 36 + len(d)) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, 1, sr, sr * 2, 2, 16) + b'data' + struct.pack('<I', len(d)) + d


TONES = {'sea_sail_rope': 500, 'war_distant_battle': 300, 'sea_shore_wave': 2828, 'city_construction': 30, 'sea_wooden_hull': 1000, 'literature_page_turn': 500, 'bgm_history': 300, 'bgm_science': 300}
FULL = 'sea_sail_rope'                                     # 상한을 볼 때만 쓰는 꽉 찬 사인파
LOST = 'ui_map_pin'                                        # 목록에는 있는데 서버에 없는 파일


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--shots', default='')
    a = ap.parse_args()
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = 'http://127.0.0.1:%d' % srv.server_port
    AMP = .1                                               # 문지기의 상한에 눌리지 않는 크기
    wav = {k: sine(f, amp=1 if k == FULL else AMP) for k, f in TONES.items()}
    man = json.load(open(os.path.join(ROOT, 'assets/usan-audio/manifest.json'), encoding='utf-8'))
    real = {k: e for k, e in man['sounds'].items() if e['file']}
    empty = [k for k, e in man['sounds'].items() if not e['file']]
    man = json.loads(json.dumps(man))
    for k in list(wav) + [LOST]:
        man['sounds'][k].pop('loopRangeSec', None)
        man['sounds'][k]['trimDb'] = 0
        man['sounds'][k]['loopCrossfadeSec'] = 0               # 사인파는 겹치면 커지므로 시험음에서만 끈다
        man['sounds'][k]['file'] = dict(name=k + '.wav', sha256=hashlib.sha256(wav.get(k, b'')).hexdigest())
    sys.path.insert(0, os.path.join(ROOT, 'scripts')); sys.dont_write_bytecode = True
    import build_sfx as SFX
    fails, n = [], 0

    def ok(name, cond, note=''):
        nonlocal n
        n += 1
        print('%s %s %s' % ('🟢' if cond else '🔴', name, note))
        if not cond:
            fails.append(name)

    dbr = lambda x, y: 20 * math.log10(max(x, 1e-9) / max(y, 1e-9))
    with sync_playwright() as p:
        br = p.chromium.launch(args=['--autoplay-policy=document-user-activation-required'])

        def page(view=(390, 844), files=False, guard=True, q='', motion=None):
            c = br.new_context(viewport=dict(width=view[0], height=view[1]), device_scale_factor=2, reduced_motion=motion)
            c.add_init_script(TAP)
            g = c.new_page()
            g.errs, g.reqs = [], []
            g.on('pageerror', lambda e: g.errs.append('pageerror ' + str(e)))
            g.on('console', lambda m: m.type == 'error' and g.errs.append('console ' + m.text))
            g.on('response', lambda r: r.status >= 400 and g.errs.append('%d %s' % (r.status, r.url)))
            g.on('request', lambda r: '/assets/sfx/' in r.url and g.reqs.append(r.url))
            if files:
                g.route('**/usan-audio/manifest.json', lambda r: r.fulfill(json=man))

                def give(r):
                    k = r.request.url.split('/')[-1].split('.')[0]
                    r.fulfill(body=wav[k], content_type='audio/wav') if k in wav else r.fulfill(status=404, body='')
                g.route('**/assets/sfx/**', give)
            if not guard:
                g.route('**/usannote-audio-guard.js*', lambda r: r.fulfill(body='', content_type='text/javascript'))
            g.goto(base + DEMO + q)
            g.wait_for_selector('[data-id=bgm_literature]')
            return g

        # 1. 화면, 그리고 파일이 없는 칸
        for v in VIEWS:
            g = page(v)
            bad = []
            for l in LANGS:
                g.evaluate('l => document.querySelector(`#langs [data-l="${l}"]`).click()', l)
                g.wait_for_timeout(60)
                bad += g.evaluate('''l => { const o = [], W = innerWidth; if (document.documentElement.scrollWidth > W) o.push(l + ' 가로 넘침');
                    document.querySelectorAll('button,h1,h2,p,small,.g b,.st,label').forEach(e => { if (!e.offsetParent) return; const r = e.getBoundingClientRect(); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth || r.right > W + 1) o.push(l + ' 잘림 ' + e.textContent.slice(0, 20)); });
                    document.querySelectorAll('.g button').forEach(b => { const [n, k, s] = b.children, S = s.getBoundingClientRect(); for (const e of [n, k]) { const r = e.getBoundingClientRect(); if (r.right > S.left + 1 && r.bottom > S.top + 1) o.push(l + ' 겹침 ' + b.dataset.id); } if (b.getBoundingClientRect().height < 44) o.push(l + ' 낮음'); }); return o; }''', l)
            g.click('#gear')
            bad += g.evaluate('''() => { const o = [], r = document.querySelector('#gear').getBoundingClientRect(), q = document.querySelector('#panel').getBoundingClientRect(); if (Math.abs(r.top - 12) > .5 || Math.abs(innerWidth - r.right - 12) > .5) o.push('⚙ 자리'); if (q.left < 0 || q.right > innerWidth || q.bottom > innerHeight) o.push('패널이 화면 밖'); return o; }''')
            if a.shots:
                g.screenshot(path=os.path.join(a.shots, 'panel-%dx%d.png' % v))
            g.keyboard.press('Escape')
            for k in empty:
                g.click('[data-id=%s]' % k)
            g.wait_for_timeout(120)
            over = g.evaluate('''() => { const m = document.querySelector('#msg').getBoundingClientRect(), w = document.querySelector('.usn-wm').getBoundingClientRect(); return (m.width > 0 && m.right > w.left && m.bottom > w.top) || document.querySelector('main').getBoundingClientRect().bottom > w.top + 1; }''')
            ok('빈 칸 %d개 누르기 %dx%d × 5개국어' % (len(empty), *v), not bad and not g.errs and not g.reqs and not over and g.evaluate('USAN_AUDIO.state().context') is None, '콘솔·4xx 0, 요청 0, 겹침 0' if not (bad or g.errs or g.reqs or over) else str((bad[:4], g.errs[:3], g.reqs[:3], over)))
            g.context.close()

        # 1-0. 파일별 보정: 모두 같은 크기가 되는지
        lv = {k: SFX.loudness(ROOT, e) + e['trimDb'] for k, e in real.items()}
        far = ['%s %.1f' % x for x in lv.items() if abs(x[1] - man['trimTargetLufs']) > .3]
        ok('보정 뒤 %d개 모두 %d LUFS ±0.3' % (len(lv), man['trimTargetLufs']), not far, ', '.join(far))

        # 1-1. 들어 있는 원본: 하나씩 눌러 모두 소리가 나는지, 루프의 이음매에서 꺼지지 않는지
        g = page()
        loud, dead = {}, []
        for k, e in real.items():
            g.evaluate('__start()'); g.click('[data-id=%s]' % k)
            g.wait_for_timeout(2600 if e['loop'] else 1500)
            loud[k] = max([v for _, v in g.evaluate('__rec')] or [0])
            g.evaluate('USAN_AUDIO.stopAll(0.02)'); g.wait_for_timeout(250)
            if loud[k] < 1e-6 or g.evaluate("k => USAN_AUDIO.status(k)", k) != 'ready':
                dead.append(k)
        ok('원본 %d개 모두 받아서 소리가 남' % len(real), not dead and not g.errs and len(set(g.reqs)) == len(real), str(dead or g.errs[:2] or ''))
        print('   나가는 소리(RMS 최댓값 dBFS): ' + ', '.join('%s %.0f' % (k, dbr(v, 1)) for k, v in loud.items()))
        seams = g.evaluate('''() => __src.filter(s => s.loop).map(s => { const x = s.buffer.getChannelData(0), r = s.buffer.sampleRate, a = Math.round(s.loopStart * r), b = Math.round(s.loopEnd * r), w = Math.round(r * .4), q = (f, n) => { let t = 0; for (let i = 0; i < n; i++) t += f(i) ** 2; return 20 * Math.log10(Math.sqrt(t / n) + 1e-9); };
            const at = i => i < w / 2 ? x[b - w / 2 + i] : x[a + i - w / 2], all = []; for (let i = a; i + w <= b; i += w) all.push(q(j => x[i + j], w)); all.sort((m, n) => m - n); return [q(at, w & ~1), all[all.length >> 1], (b - a) / r]; })''')
        names = [k for k, e in real.items() if e['loop']]
        weak = ['%s %.0f dB' % (k, j - m) for k, (j, m, _) in zip(names, seams) if j - m < -12]
        ok('루프 %d개의 이음매가 꺼지지 않음' % len(names), len(seams) == len(names) and not weak, str(weak) if weak else ', '.join('%s %+.0f dB/%.1f초' % (k, j - m, d) for k, (j, m, d) in zip(names, seams)))
        g.context.close()

        # 2. 음량: 사인파가 정확히 기본 음량으로 나간다
        G = man['defaultGain']
        for guard in (True, False):
            g = page(files=True, guard=guard)
            g.click('[data-id=sea_wooden_hull]')
            g.wait_for_timeout(1300)
            pk = g.evaluate('__rms()') * math.sqrt(2)
            ok('기본 음량 %s (문지기 %s)' % (G, '있음' if guard else '없음'), abs(dbr(pk, G * AMP)) < .15, '최댓값 %.5f = %.2f dBFS' % (pk, dbr(pk, 1)))
            if guard:
                off = []
                for b in ('0.05', '0.10', '0.40'):
                    g.click('#pre button:text-is("%s")' % b); g.wait_for_timeout(400)
                    v, want = g.evaluate('__rms()') * math.sqrt(2), float(b)
                    c = .1258                                     # 문지기의 상한 곡선: 작은 소리는 그대로, 커질수록 조금 눌린다
                    if abs(dbr(v, c * math.tanh(want * AMP / c))) > .15 or abs(g.evaluate("USAN_AUDIO.gain('sfx')") / want - 1) > .01:
                        off.append('%s → %.4f' % (b, v))
                ok('비교 단추가 그 배율로 나감', not off, ', '.join(off) or g.inner_text('#lvO'))
                g.evaluate("USAN_AUDIO.volume('sfx', 0)"); g.wait_for_timeout(400)
                ok('슬라이더 0 = 무음', g.evaluate('__rms()') < 1e-6)
                g.evaluate("USAN_AUDIO.volume('sfx', 100)"); g.click('[data-id=%s]' % FULL); g.wait_for_timeout(900)
                v = g.evaluate('__peak()')
                ok('슬라이더 100, 상한 -18 dBFS 안', dbr(v, 1) < -18, '%.1f dBFS' % dbr(v, 1))
                g.reload(); g.wait_for_selector('[data-id=bgm_literature]')
                ok('새로 열어도 음량 기억', g.evaluate("USAN_AUDIO.volume('sfx')") == 100)
            g.context.close()

        # 3. 덕킹과 다이내믹 EQ
        for k, lo, hi in (('war_distant_battle', -10.4, -9.6), ('sea_shore_wave', -16.5, -15.5)):
            g = page(files=True)
            g.click('[data-id=%s]' % k); g.wait_for_timeout(1400)
            ref = g.evaluate('__rms()')
            g.evaluate('__start()'); g.click('#nar')
            g.wait_for_function('USAN_AUDIO.state().voice'); t0 = g.evaluate('__rec.length ? __rec[__rec.length-1][0] : 0')
            g.wait_for_timeout(2200)
            rec = g.evaluate('__rec'); deep = dbr(rec[-1][1], ref)
            ok('해설 중 %d Hz' % TONES[k], lo < deep < hi, '%.1f dB' % deep)
            if k == 'war_distant_battle':
                start = next(t for t, v in rec if dbr(v, ref) < -.3); end = next(t for t, v in rec if dbr(v, ref) < -9.6)
                ok('내려가는 시간 0.4초', .28 < end - start < .55, '%.2f초' % (end - start))
                if a.shots:
                    g.screenshot(path=os.path.join(a.shots, 'duck.png'))
                g.evaluate('__start()'); g.click('#nar'); g.wait_for_timeout(3600)
                rec = g.evaluate('__rec'); start = next(t for t, v in rec if dbr(v, ref) > -9.7); end = next(t for t, v in rec if dbr(v, ref) > -.3)
                ok('돌아오는 시간 3초', 2.6 < end - start < 3.2, '%.2f초' % (end - start))
            ok('해설 시험 중 오류 0', not g.errs, str(g.errs[:2]) if g.errs else '')
            g.context.close()

        # 4. 하이패스
        g = page(files=True)
        g.click('[data-id=city_construction]'); g.wait_for_timeout(1400)
        v = dbr(g.evaluate('__rms()') * math.sqrt(2), man['defaultGain'] * AMP)
        ok('하이패스: 30 Hz 는 깎임', v < -10, '%.1f dB' % v)

        # 5. 한 번만 받아 한 번만 푼다, 짧은 소리는 겹쳐도 4개까지, 배경 음악은 바꿔 탄다
        g.evaluate("() => { for (let i = 0; i < 9; i++) USAN_AUDIO.play('literature_page_turn'); }"); g.wait_for_timeout(500)
        ok('아홉 번 불러도 받기 1회·풀기 1회', sum('page_turn' in u for u in g.reqs) == 1 and g.evaluate('__decoded') == 2)
        g.click('[data-id=bgm_history]'); g.wait_for_timeout(1900); g.click('[data-id=bgm_science]'); g.wait_for_timeout(1900)
        ok('배경 음악 바꾸기', g.evaluate('USAN_AUDIO.state().bgm') == 'bgm_science' and g.evaluate("USAN_AUDIO.playing('bgm_history')") is False and not g.errs)
        # 6. 화면을 벗어나면 멈추고, 돌아와 누르면 이어진다
        g.evaluate('USAN_GUARD.hold()'); g.wait_for_timeout(300)
        h = g.evaluate('USAN_AUDIO.state()')
        g.evaluate('USAN_GUARD.show()'); g.wait_for_timeout(700)
        still = g.evaluate('USAN_AUDIO.state().context')
        g.click('[data-id=city_construction]'); g.wait_for_timeout(900)
        z = g.evaluate('USAN_AUDIO.state()')
        ok('화면 이탈 → 멈춤 → 누르면 이어짐', h['held'] and h['context'] == 'suspended' and still == 'suspended' and z['context'] == 'running' and not z['held'] and 'city_construction' in z['playing'] and z['bgm'] == 'bgm_science', str((h['context'], still, z['context'])))
        # 7. 끄기 스위치
        g.click('#gear'); g.click('.ua-sw'); g.wait_for_timeout(2000)
        ok('스위치 끄기 = 무음', g.evaluate('__rms()') < 1e-6 and not g.evaluate('USAN_AUDIO.playing()'))
        g.click('.ua-sw'); g.wait_for_timeout(1500)
        ok('다시 켜면 이어짐', g.evaluate("USAN_AUDIO.playing('bgm_science') && USAN_AUDIO.playing('city_construction')"))
        # 8. 목록에는 있는데 받지 못한 파일
        g.errs.clear(); g.keyboard.press('Escape'); g.click('[data-id=%s]' % LOST); g.wait_for_timeout(500)
        ok('받지 못한 파일도 예외 없이 건너뜀', not [e for e in g.errs if 'pageerror' in e] and g.evaluate("USAN_AUDIO.status('%s')" % LOST) == 'broken')
        g.context.close()

        g = page(files=True, q='?sfx=0')
        for k in ('war_distant_battle', 'bgm_history'):
            g.click('[data-id=%s]' % k)
        g.wait_for_timeout(500)
        ok('?sfx=0: 요청 0, AudioContext 0', not g.reqs and not g.errs and g.evaluate('USAN_AUDIO.state().context') is None)
        g.context.close()

        # 9. 내 파일로 들어 보기
        g = page()
        with tempfile.TemporaryDirectory() as d:
            fs = []
            for nme in ('war_horse_gallop.wav', 'My BGM-Literature v2.wav', 'unknown.wav'):
                fs.append(os.path.join(d, nme)); open(fs[-1], 'wb').write(sine(300 if 'gallop' in nme else 700, 2))
            g.set_input_files('#file', fs)
            msg = g.inner_text('#msg')
            g.click('[data-id=war_horse_gallop]'); g.click('[data-id=bgm_literature]'); g.wait_for_timeout(2200)
        if a.shots:
            g.evaluate("document.querySelector('main').scrollTop = 0"); g.click('#nar'); g.click('#pre button:text-is("0.20")'); g.wait_for_timeout(1500); g.screenshot(path=os.path.join(a.shots, 'compare.png')); g.click('#nar'); g.evaluate("USAN_AUDIO.gain('sfx', .013)"); g.wait_for_timeout(3300)
        ok('내 파일 연결', g.evaluate("USAN_AUDIO.playing('war_horse_gallop') && USAN_AUDIO.playing('bgm_literature')") and g.evaluate('__rms()') > .009 and not g.reqs and not g.errs and 'unknown' in msg, '%s %s' % (msg, g.errs[:2] or g.evaluate('[__rms(), JSON.stringify(USAN_AUDIO.state())]')))
        if a.shots:
            g.evaluate("document.querySelector('main').scrollTop = 420"); g.wait_for_timeout(200); g.screenshot(path=os.path.join(a.shots, 'playing.png'))
        g.context.close()
        br.close()
    srv.shutdown()
    print('\n%d개 중 %d개 통과' % (n, n - len(fails)))
    sys.exit(bool(fails))


if __name__ == '__main__':
    main()
