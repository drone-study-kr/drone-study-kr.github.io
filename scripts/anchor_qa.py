#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""L01~L05 좌표 안정성 검사. 이름표 · 핀 · 모형 · 배가 카메라를 따라 흔들림 없이 움직이는지 프레임마다 잰다.

    python3 scripts/anchor_qa.py --only history-map.html            한 편(모든 장면 × 5개국어)
    python3 scripts/anchor_qa.py                                    지도 전편
    python3 scripts/anchor_qa.py --only history-map.html --langs ko --scene 1
    python3 scripts/anchor_qa.py --sync                             공용 엔진을 core-v3.js 안의 사본에 옮기기
    python3 scripts/anchor_qa.py --selftest                         판정 코드 자가 점검(브라우저 없이)
    python3 scripts/anchor_qa.py --json 결과.json --root 다른폴더     수정 전 · 후를 견줄 때

시계를 얼려 한 프레임(1/60초)씩 넘기므로 검사 서버가 느려도 결과가 같다. 그리기는 쉬고 자리만 셈한다.
  탐험: 모든 장면에서 지도를 끌고(1.2초, 언어마다 한 장면은 10초), 멈춘 뒤 0.7초를 더 본다
  감상: 장면이 저절로 넘어가는 순간의 앞뒤를 이어서 보고, 언어마다 한 장면은 처음부터 10초를 본다
  학습: 언어마다 다른 네 장면을 탐험처럼 끈다
위반(모두 막는다)
  L01 이름표가 카메라의 움직임을 뺀 뒤에도 한 프레임에 25px 넘게 튐
  L02 같은 장면에서 이름표가 앵커의 왼쪽과 오른쪽을 오감
  L03 모형 · 핀 · 이름표가 앵커에서 2px 넘게 어긋나거나, 한 화면에 다른 프레임 번호가 섞이거나, 지도의 기록(__ANCHORLOG)이 빠짐
  L04 카메라가 멈추고 0.3초가 지났는데 0.5px 넘게 떨림
  L05 배가 한 프레임에 15% 넘게 커지거나 작아지고, 잠깐 사라졌다 나타나고, 뭍에 걸침
재지 못한 것도 위반이다: 이어진 프레임이 30장이 안 되거나, 10초 길이 없거나, 언어가 빠지면 L03 으로 막는다.
usan_qa.py 가 이 파일을 불러 --spec 과 전편 검사에 함께 쓴다."""
import argparse, asyncio, collections, glob, json, os, re, sys, time
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
JUMP, ANCHOR, STILL, SCALE = 25, 2, .5, .15                      # px/프레임 · px · px · 비율/프레임. 기준은 사람이 정한다(2027-01-02)
RUN, LONG, CUT = 30, 10, 60                                      # 이어진 프레임 · 초 · 장면이 바뀐 뒤 보는 프레임
GRACE = .3                                                       # 멈춘 뒤 글자가 미끄러지기를 마치는 시간(초)
IDS = ('L01', 'L02', 'L03', 'L04', 'L05')
ENGINE = 'assets/usan-world/anchor.js'


def runs(rows):
    """프레임 번호가 이어지고 장면이 같은 토막들"""
    out = []
    for r in rows:
        if out and r['k'] == out[-1][-1]['k'] + 1 and r['sc'] == out[-1][-1]['sc']:
            out[-1].append(r)
        else:
            out.append([r])
    return out


def judge(rows):
    """rows: anchor_probe.js 가 프레임마다 적은 줄. {규격: [위반 글]} 과 가장 큰 값들을 돌려준다"""
    bad, top = {k: [] for k in IDS}, dict(jump=0, flip=0, anchor=0, still=0, scale=0, gone=0, land=0, frames=len(rows), ships=0, models=0, blink=0)
    say = collections.OrderedDict()

    def put(i, key, v, text):
        q = say.setdefault((i, key), [0, 0, ''])
        q[1] += 1
        if v >= q[0]:
            q[0], q[2] = v, text
    sides, idle = {}, None
    for a, r in zip([None] + rows, rows):
        at = '%d장면 %s' % (r['sc'] + 1, r.get('tag') or '')
        near = a is not None and r['k'] == a['k'] + 1
        same = near and r['sc'] == a['sc']
        # L01 · L02
        for l in r['L']:
            j = l.get('j') or 0
            top['jump'] = max(top['jump'], j)
            if j > JUMP:
                put('L01', (r['sc'], l['id']), j, '%s "%s" 한 프레임에 %.0fpx 튐' % (at, l['id'].split(':', 1)[-1], j))
            if l.get('s'):
                k = (r.get('run', 0), r['sc'], l['id'])
                if k in sides and sides[k] != l['s']:
                    top['flip'] += 1
                    put('L02', (r['sc'], l['id']), 1, '%s "%s" 이 %s으로 뒤집힘' % (at, l['id'].split(':', 1)[-1], '왼쪽 → 오른쪽' if l['s'] > 0 else '오른쪽 → 왼쪽'))
                sides[k] = l['s']
        # L03
        top['models'] += len(r['M'])
        for m in r['M']:
            if m.get('e') is not None:
                top['anchor'] = max(top['anchor'], m['e'])
                if m['e'] > ANCHOR:
                    put('L03', (r['sc'], m['id']), m['e'], '%s 모형 %s 가 제자리에서 %.1fpx 어긋남' % (at, m['id'][2:], m['e']))
        g = r.get('log') or {}
        if g:
            for key, who in (('e', 'who'), ('d', 'whoD')):
                top['anchor'] = max(top['anchor'], g.get(key) or 0)
                if (g.get(key) or 0) > ANCHOR:
                    put('L03', (key, g.get(who, '').split(':')[0]), g[key], '%s %s 가 %s %.1fpx 어긋남' % (at, g.get(who), '지금 카메라의 앵커와' if key == 'e' else '앵커에서', g[key]))
            if g.get('id') is None or not g.get('n') and (r['L'] or r['M'] or r['S']):
                put('L03', 'log', 1, '%s 지도의 기록(__ANCHORLOG)이 없음' % at)
            elif [f for f in g.get('f', []) if f != g['id']]:
                put('L03', 'frame', 1, '%s 프레임 번호가 섞임 %s (지금 %s)' % (at, g['f'], g['id']))
            if g.get('cams', 1) > 1:
                put('L03', 'cams', 1, '%s 한 프레임에 카메라가 둘 섞임' % at)
            if g.get('miss'):
                put('L03', 'miss', 1, '%s 기록이 빠짐: %s' % (at, ', '.join(g['miss'])))
        # L04
        idle = (idle or 0) + (r['t'] - a['t']) / 1000 if r.get('tag') == '멈춤' and same and a.get('tag') == '멈춤' else 0 if r.get('tag') == '멈춤' else None
        if idle is not None and idle > GRACE and same and r['c'] == a['c']:
            old = {m['id']: m for m in a['M']}
            for l in r['L']:
                v = l.get('raw') or 0
                top['still'] = max(top['still'], v)
                if v > STILL:
                    put('L04', (r['sc'], l['id']), v, '%s "%s" 가 %.1fpx 떨림' % (at, l['id'].split(':', 1)[-1], v))
            for m in r['M']:
                if m['id'] in old:
                    v = ((m['x'] - old[m['id']]['x']) ** 2 + (m['y'] - old[m['id']]['y']) ** 2) ** .5
                    top['still'] = max(top['still'], v)
                    if v > STILL:
                        put('L04', (r['sc'], m['id']), v, '%s 모형 %s 가 %.1fpx 떨림' % (at, m['id'][2:], v))
        # L05
        now, old = ({s['id']: s for s in q['S'] + [m for m in q['M'] if m.get('ship')] if s.get('a', 1) >= .05} if q else {} for q in (r, a))
        top['ships'] += len(now)
        for k, s in now.items():
            if s.get('land'):
                top['land'] += 1
                put('L05', ('land', r['sc'], k), 1, '%s 배 %s 가 뭍에 걸침' % (at, k.split(':', 1)[-1]))
            if same and k in old and min(s['s'], old[k]['s']) > 0:
                v = max(s['s'], old[k]['s']) / min(s['s'], old[k]['s']) - 1
                top['scale'] = max(top['scale'], v)
                if v > SCALE:
                    put('L05', ('scale', r['sc'], k), v, '%s 배 %s 의 크기가 한 프레임에 %d%% 바뀜(%.0f → %.0fpx)' % (at, k.split(':', 1)[-1], round(v * 100), old[k]['s'], s['s']))
    blind = sum(1 for r in rows if (r.get('log') or {}).get('live') is False)
    if blind > max(3, len(rows) * .05):
        put('L03', 'blind', blind, '카메라를 견주지 못한 프레임이 %d장(전체 %d장)' % (blind, len(rows)))
    for R in runs(rows):                                          # 잠깐 사라짐: 보이다가 없어진 뒤 2초 안에 다시 나타남
        last = {}
        for r in R:
            for s in r['S'] + [m for m in r['M'] if m.get('ship')]:
                if s.get('a', 1) < .05:
                    continue
                p, a4, o = last.get(s['id'], (None, 0, None))
                # 또렷하던(투명도 0.25 이상) 배가 다음 프레임에 뚝 끊겼다 돌아오는 것을 잡는다. 천천히 옅어지며 물러나는 것(한 바퀴를 마친 배, 배가 지날 수 없는 지협)은 사라짐이 아니다
                if p is not None and 1 < r['k'] - p <= CUT and a4 >= .25 and not (o or {}).get('out'):
                    top['gone'] += 1
                    put('L05', ('gone', r['sc'], s['id']), r['k'] - p, '%d장면 %s 배 %s 가 %d프레임 동안 사라졌다 나타남' % (r['sc'] + 1, r.get('tag') or '', s['id'].split(':', 1)[-1], r['k'] - p - 1))
                last[s['id']] = (r['k'], s.get('a', 1), s)
        seen = {}
        for r in R:                                               # 이름표 깜빡임은 막지 않고 적어만 둔다
            for l in r['L']:
                p = seen.get(l['id'])
                if p is not None and 1 < r['k'] - p <= 8:
                    top['blink'] += 1
                seen[l['id']] = r['k']
    for a, b in zip(rows, rows[1:]):                              # 장면이 넘어가는 순간: 바다 장면끼리 이어지면 배가 없는 프레임이 없어야 한다
        if b['k'] == a['k'] + 1 and b['sc'] != a['sc']:
            i = rows.index(b)
            W = rows[max(0, i - 10):i + CUT]
            has = [bool([s for s in q['S'] + [m for m in q['M'] if m.get('ship')] if s.get('a', 1) >= .05]) for q in W]
            n = min(10, i)
            if any(has[:n]) and any(has[n:]):
                first, hold = next(k for k in range(n, len(has)) if has[k]), max(k for k in range(n) if has[k])
                gap = sum(1 for k in range(hold + 1, first) if not W[k].get('xf'))
                if gap:
                    top['gone'] += 1
                    put('L05', ('cut', b['sc']), gap, '%d → %d장면으로 넘어가며 배가 %d프레임 동안 없음' % (a['sc'] + 1, b['sc'] + 1, gap))
    for (i, _), (v, n, text) in say.items():
        bad[i].append(text + (' · %d번' % n if n > 1 else ''))
    return bad, top


def enough(done, langs, scenes):
    """재지 못한 것을 통과로 적지 않는다. done: [(언어, 모드, 장면, 프레임 수, 초)]"""
    out = []
    for l in langs:
        D = [d for d in done if d[0] == l]
        if not D:
            out.append('%s 를 재지 못함' % l)
            continue
        short = sorted({d[2] + 1 for d in D if d[1] == '탐험' and d[3] < RUN} | {s + 1 for s in scenes if not any(d[1] == '탐험' and d[2] == s for d in D)})
        if short:
            out.append('%s: 이어진 %d프레임을 재지 못한 장면 %s' % (l, RUN, ', '.join(map(str, short))))
        for m in ('탐험', '감상'):
            if not any(d[1] == m and d[4] >= LONG - .2 for d in D):
                out.append('%s: %s 에서 %d초를 이어서 재지 못함' % (l, m, LONG))
    return out


async def open_page(pw, base, path, mode, lang, view, chrome=''):
    b = await pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'], executable_path=chrome or None)
    small = view[0] < 1000
    c = await b.new_context(viewport=dict(width=view[0], height=view[1]), locale='ko-KR', is_mobile=small, has_touch=small)
    await c.route(re.compile(r'^https?://(?!127\.0\.0\.1|localhost)'), lambda r: r.abort())
    await c.add_init_script(open(os.path.join(HERE, 'anchor_probe.js'), encoding='utf-8').read())
    await c.add_init_script("try{localStorage.setItem('usannote_map_tut_v1','1');localStorage.setItem('usan_lang','%s');localStorage.setItem('usannote_mv2_mode_v1','%s');localStorage.setItem('usannote_audio_on_v1','0')}catch(e){}" % (lang, mode))
    p = await c.new_page()
    p.set_default_timeout(600000)
    p.errs = []
    p.on('pageerror', lambda e: p.errs.append(str(e)[:200]))
    await p.goto(base.rstrip('/') + '/' + path, wait_until='load', timeout=180000)
    await p.wait_for_function("window.__qaStub || window.ROME && /(^| )mv-(sc-)?ready( |$)/.test(document.documentElement.className) && !document.documentElement.classList.contains('us-boot') && !document.getElementById('usLoader')", timeout=180000)
    return b, p


# 재생해 보기: 장면 i 를 seek% 부터 이어서 재생하며 n 프레임, 또는 다음 장면으로 넘어간 뒤 after 프레임까지
PLAY = """async ([i, seek, n, after, tag]) => { const dt = 1000 / 60; await __move.scene(i); await __vt.run(40, dt); await __vt.sleep(700); await __vt.run(20, dt); USAN_DGATE.seek(seek); USAN_DGATE.play(); await __vt.run(4, dt); await __vt.sleep(250); USAN_DGATE.seek(seek); USAN_DGATE.play(); __probe.k += 2;
  const k0 = __probe.rows.length, t0 = __vt.t; let cut = -1, f = 0; while (f < n) { await __vt.run(1, dt, null, () => __probe.look(tag)); f++; if (ROME.cur() !== i) { cut = f; break; } if (f % 240 === 0) await __vt.sleep(1); } const sec = (__vt.t - t0) / 1000; if (cut < 0 && after && i < ROME.N - 1) { await __move.scene(i + 1); cut = f; } if (cut >= 0) await __vt.run(after, dt, null, () => __probe.look('넘어간 뒤')); return [__probe.rows.length - k0, sec, cut]; }"""


async def page_scan(pw, base, path, chrome='', langs=None, scene=0, few=0, view=(390, 844), log=None, only=''):
    """돌려주는 값: ({규격: [위반]}, {언어: 가장 큰 값}, 본 프레임 수). few 면 첫 언어는 모든 장면, 나머지 언어는 few 장면만"""
    langs = langs or LANGS
    bad, tops, total = {k: [] for k in IDS}, {}, 0
    for li, lang in enumerate(langs):
        rows, done, N, errs, S, need = [], [], 0, [], [], []
        for mode in ('탐험', '감상', '학습'):
            if only and only != mode:
                continue
            b, p = await open_page(pw, base, path, dict(탐험='explore', 감상='watch', 학습='study')[mode], lang, view, chrome)
            try:
                if await p.evaluate('!!window.__qaStub'):
                    R = await p.evaluate('window.__anchorBad || null')
                    return (judge(R)[0] if R else {k: [] for k in IDS}), {}, len(R or [])
                N = await p.evaluate('ROME.N')
                if mode == '학습' and await p.evaluate("!!window.USN_ZEN || !document.documentElement.classList.contains('mv-sc') && document.documentElement.classList.contains('mv-watch')"):
                    continue                                     # 학습 화면이 따로 없는 편(S40)
                S = [scene - 1] if scene else list(range(N))
                if mode == '학습' and not scene and len(S) > 4:          # 학습은 같은 지구본에 이름 배치만 다르다: 언어마다 다른 네 장면
                    S = sorted({(li + round(k * (N - 1) / 3)) % N for k in range(4)})
                elif few and li and len(S) > few:
                    S = sorted({S[(li * 2 + round(k * (len(S) - 1) / few)) % len(S)] for k in range(few)})
                await p.evaluate('__probeStart()')
                await p.evaluate("() => { __vt.freeze(false); __probe.reset(); }")
                long_ = S[(li * 3) % len(S)]
                if mode == '탐험':
                    need = S
                for i in S:
                    n0 = await p.evaluate('__probe.rows.length')
                    if mode != '감상':
                        sec = LONG if i == long_ else 1.2
                        await p.evaluate("async ([i, n, tag]) => { await __move.scene(i); await __vt.run(40, 1000 / 60); await __vt.sleep(500); await __vt.run(60, 1000 / 60); await __move.still(); await __move.pan(n, n > 100 ? 130 : 60, 44, tag); }", [i, round(sec * 60), '끄는 중'])
                        done.append((lang, mode, i, await p.evaluate('__probe.rows.length') - n0, sec))
                    else:
                        if i == long_:
                            q = await p.evaluate(PLAY, [i, 0.5, LONG * 60, 0, '재생 중'])
                            done.append((lang, mode, i, q[0], q[1]))
                        if i < N - 1 or scene:
                            q = await p.evaluate(PLAY, [i, 97, 900, CUT * 2, '끝나 갈 때'])
                            done.append((lang, '전환', i, q[0], q[1]))
                            if q[2] < 0 and i < N - 1:
                                bad['L03'].append('%s %d장면이 저절로 넘어가지 않아 전환을 재지 못함' % (lang, i + 1))
                    part = await p.evaluate('n => __probe.rows.slice(n)', n0)
                    for r in part:
                        r['run'] = '%s%s%d' % (lang, mode, i)
                    rows += part
                errs += p.errs
            finally:
                await b.close()
        B, top = judge(rows)
        if not only:
            B['L03'] += enough(done, [lang], need)
        B['L03'] += ['스크립트 오류 ' + e for e in dict.fromkeys(errs)]
        for k in IDS:
            bad[k] += ['%s %s' % (lang, x) for x in B[k]]
        tops[lang] = top
        total += len(rows)
        if log:
            log('    %-6s %5d프레임 · 튐 %.1f · 반전 %d · 앵커 %.2f · 떨림 %.2f · 배 크기 %d%% · 사라짐 %d · 뭍 %d · 깜빡임 %d · 위반 %d' % (lang, len(rows), top['jump'], top['flip'], top['anchor'], top['still'], round(top['scale'] * 100), top['gone'], top['land'], top['blink'], sum(map(len, B.values()))))
    return bad, tops, total


MARK = re.compile(r'(/\* USAN_ANCHOR:START[^\n]*\n)(.*?)(/\* USAN_ANCHOR:END \*/)', re.S)


def sync(root):
    """assets/usan-world/anchor.js 를 core-v3.js 안의 사본에 옮긴다. 지도는 이 파일을 따로 부르지 않아도 된다"""
    f = os.path.join(root, 'assets/core-v3.js')
    s, e = open(f, encoding='utf-8').read(), open(os.path.join(root, ENGINE), encoding='utf-8').read().strip()
    n = MARK.sub(lambda m: m.group(1) + e + '\n' + m.group(3), s, 1)
    if n != s:
        open(f, 'w', encoding='utf-8').write(n)
    return n != s


def static_check(root):
    """파일로 보는 것. {파일: [위반]}"""
    def read(f):
        p = os.path.join(root, f)
        return open(p, encoding='utf-8').read() if os.path.exists(p) else None
    out, eng, core = collections.OrderedDict(), read(ENGINE), read('assets/core-v3.js')
    if core is None:
        return {}
    if eng is None:
        return {ENGINE: ['공용 엔진이 없음']}
    m = MARK.search(core)
    bad = []
    if not m:
        bad.append('core-v3.js 안에 공용 엔진 사본이 없음')
    elif m.group(2).strip() != eng.strip():
        bad.append('core-v3.js 안의 사본이 %s 와 다름' % ENGINE)
    for x in re.findall(r"(?:dot|el)\.style\.transform\s*=\s*'translate3d\('\+Math\.round[^;]{0,60}", core):
        bad.append('자리를 정수로 반올림함: ' + x[:70])
    for sel, rule in re.findall(r'([^{}\n]*\.(?:gpin-lbl|glab|galbl|gflbl|gsealab|gpin)\b[^{}\n]*)\{([^{}]*)\}', core):
        t = re.search(r'transition\s*:\s*([^;}]+)', rule)
        if t and re.search(r'\b(?:all|transform|left|top|translate)\b', t.group(1)):
            bad.append('이름표의 자리에 transition 을 걸었음: %s{%s}' % (sel.strip()[:50], t.group(0)[:50]))
    if bad:
        out['assets/core-v3.js'] = bad
    for f, need in (('assets/monuments/monuments.js', 'USAN_ANCHOR'), ('assets/korea-fx/korea-cine.js', 'USAN_ANCHOR')):
        s = read(f)
        if s is not None and need not in s:
            out[f] = ['공용 엔진(%s)을 쓰지 않음' % ENGINE]
    return out


# usan_qa.py --selftest 가 나쁜 지도에 심는 기록
def _row(k, **o):
    r = dict(k=k, sc=0, t=k * 33.3, c=[1, 1, 2], tag='끄는 중', run='a', L=[dict(id='pin:가', x=10, y=10, w=40, s=1, j=1, raw=1)], M=[dict(id='h:dolmen', x=5, y=5, s=20, e=.1)], S=[dict(id='ship:0/0', x=50, y=50, s=40, a=1, land=[])], log=dict(n=3, id=k, f=[k], e=0, d=0, miss=[]), xf=0)
    r.update(o)
    return r


def _bad():
    R = [_row(k) for k in range(40)]
    R[5]['L'] = [dict(id='pin:가', x=90, y=10, w=40, s=1, j=80, raw=80)]
    R[8]['L'] = [dict(id='pin:가', x=-60, y=10, w=40, s=-1, j=3, raw=3)]
    R[10]['M'] = [dict(id='h:dolmen', x=5, y=5, s=20, e=7.6)]
    R[12]['log'] = dict(n=3, id=12, f=[11, 12], e=0, d=0, miss=[])
    R[14]['S'] = [dict(id='ship:0/0', x=50, y=50, s=60, a=1, land=[])]
    R[18]['S'] = []
    R[20]['S'] = [dict(id='ship:0/0', x=50, y=50, s=40, a=1, land=[0])]
    for k in range(22, 40):
        R[k]['tag'] = '멈춤'
    R[36]['L'] = [dict(id='pin:가', x=11, y=10, w=40, s=1, j=1, raw=1.2)]
    R[36]['c'] = R[35]['c']
    return R


BAD = _bad()


def selftest():
    good = [_row(k) for k in range(40)]
    for r in good:
        r['L'][0]['raw'] = 0 if r['k'] > 20 else 4
        if r['k'] > 20:
            r['tag'] = '멈춤'
    fail = ['정상인데 %s' % v for v in judge(good)[0].values() if v]
    got = judge(BAD)[0]
    fail += ['%s 를 놓침' % i for i in IDS if not got[i]]
    for word, i in (('튐', 'L01'), ('뒤집힘', 'L02'), ('어긋남', 'L03'), ('프레임 번호가 섞임', 'L03'), ('떨림', 'L04'), ('크기가', 'L05'), ('사라졌다', 'L05'), ('뭍', 'L05')):
        if not any(word in x for x in got[i]):
            fail.append('%s "%s" 를 놓침' % (i, word))
    none = [_row(0, log=dict(n=0, id=None, f=[], e=0, d=0, miss=[]))]
    if not judge(none)[0]['L03']:
        fail.append('기록이 없는데 통과함')
    cut = [_row(k, sc=0 if k < 20 else 1, S=[] if 20 <= k < 30 else [dict(id='ship:%d/0' % (k > 19), x=1, y=1, s=40, a=1, land=[])]) for k in range(60)]
    if not any('넘어가며' in x for x in judge(cut)[0]['L05']):
        fail.append('장면이 바뀔 때 사라진 배를 놓침')
    if enough([('ko', '탐험', 0, 40, 10), ('ko', '감상', 0, 300, 10)], ['ko'], [0]):
        fail.append('다 쟀는데 모자란다고 함')
    for D, w in (([('ko', '탐험', 0, 12, 10), ('ko', '감상', 0, 300, 10)], '30프레임'), ([('ko', '탐험', 0, 40, 1), ('ko', '감상', 0, 300, 10)], '10초'), ([], '재지 못함')):
        if not any(w in x for x in enough(D, ['ko'], [0])):
            fail.append('모자란 측정(%s)을 놓침' % w)
    print('L01~L05 자가 점검 %s' % ('실패: ' + ' · '.join(fail) if fail else '통과'))
    return not fail


async def main():
    a = argparse.ArgumentParser()
    a.add_argument('--only', default='')
    a.add_argument('--root', default=os.path.join(HERE, '..'))
    a.add_argument('--langs', default='')
    a.add_argument('--scene', type=int, default=0, help='이 장면만')
    a.add_argument('--few', type=int, default=0, help='둘째 언어부터는 이만큼의 장면만')
    a.add_argument('--mode', default='', help='탐험 또는 감상만')
    a.add_argument('--view', default='390x844')
    a.add_argument('--json', default='')
    a.add_argument('--chrome', default=os.environ.get('USAN_QA_CHROME', ''))
    a.add_argument('--selftest', action='store_true')
    a.add_argument('--sync', action='store_true', help='공용 엔진을 core-v3.js 안의 사본에 옮긴다')
    a = a.parse_args()
    if a.sync:
        print('사본을 고침' if sync(a.root) else '사본이 이미 같음')
        return
    if a.selftest:
        sys.exit(0 if selftest() else 1)
    import functools, http.server, threading
    from playwright.async_api import async_playwright

    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *x):
            pass
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=a.root))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    base, res, red = 'http://127.0.0.1:%d' % s.server_address[1], {}, 0
    for f, L in static_check(a.root).items():
        red += len(L)
        print('🔴 %s\n    %s' % (f, '\n    '.join(L)))
    async with async_playwright() as pw:
        for path in sorted(os.path.basename(x) for x in glob.glob(os.path.join(a.root, '*-map.html'))):
            if a.only and a.only not in path:
                continue
            t = time.time()
            print('  ' + path, flush=True)
            bad, tops, n = await page_scan(pw, base, path, a.chrome, [x for x in a.langs.split(',') if x] or None, a.scene, a.few, tuple(map(int, a.view.split('x'))), lambda x: print(x, flush=True), a.mode)
            k = sum(map(len, bad.values()))
            red += k
            res[path] = dict(bad=bad, top=tops, frames=n)
            print('%s %s 위반 %d건 · %d프레임 · %d초' % ('🔴' if k else '🟢', path, k, n, time.time() - t))
            for i in IDS:
                for x in bad[i][:8]:
                    print('    %s %s' % (i, x))
            if a.json:
                json.dump(res, open(a.json, 'w', encoding='utf-8'), ensure_ascii=False)
    sys.exit(1 if red else 0)

if __name__ == '__main__':
    asyncio.run(main())
