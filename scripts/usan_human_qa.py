#!/usr/bin/env python3
"""사람과 말의 움직임 검사 B01~B07 (규격은 CLAUDE.md 8장).

  python3 scripts/usan_human_qa.py --files                B05 라이선스 · B06 뼈대만, 브라우저 없이 1초
  python3 scripts/usan_human_qa.py                        대표 세 장면(상륙 · 마상 결투 · 행군)까지
  python3 scripts/usan_human_qa.py --scene landing        한 장면만
  python3 scripts/usan_human_qa.py --perf --hw-gpu        B07 100 · 300 · 500명. 실제 그래픽카드에서만 합격과 불합격을 가린다
  python3 scripts/usan_human_qa.py --selftest             일부러 어긴 예를 잡는지

화면을 그리지 않고 1/60초 간격으로 자세를 풀어 실제 뼈 행렬에서 잰다. 씨앗과 간격이 고정이라 몇 번을 돌려도 같은 수가 나온다.
재는 코드는 assets/usan-human/src/qa.js 와 ride-qa.js 에 있고, 기준값은 아래 LIMITS 와 같아야 한다.
"""
import argparse, fnmatch, functools, http.server, json, math, os, re, struct, subprocess, sys, threading

LIMITS = dict(slipCm=1.5, sinkCm=2.5, floatCm=3.0, jumpM=.06, jitter=0, handCm=2.0, seatCm=4.0, tpose=0, repeat=0, sameStep=.10)
RIDE = dict(seatUpCm=4, seatSideCm=4, handCm=2, hoofSlipCm=3, hoofFloatCm=4, hoofSinkCm=4, jitter=0)
FPS_FLOOR = 30 * .95                                             # B07. F01 과 같은 셈(모바일 30의 95%). 실제 그래픽카드에서만
EXT = ('.glb', '.gltf', '.fbx', '.bvh', '.vrm')
RED, YEL, GRN, OFF = 'red', 'yel', 'grn', 'off'
ICON = {RED: '🔴', YEL: '🟡', GRN: '🟢', OFF: '⚪'}
PARTS = dict(B01=('slipCm', 'sinkCm', 'floatCm'), B02=('jumpM', 'jitter', 'repeat'), B03=('handCm',), B04=('tpose', 'nan', 'sameStep'))
NAME = dict(slipCm='디딘 발 미끄러짐 %s cm', sinkCm='땅 파고듦 %s cm', floatCm='발 뜸 %s cm', jumpM='급점프 %s m', jitter='관절 떨림 %s번', repeat='같은 시각에 다른 자세 %s번', handCm='손과 무기 %s cm', tpose='T-pose %s장', nan='숫자가 아닌 자세 %s', sameStep='같은 위상 %s',
            seatUpCm='골반과 안장 위아래 %s cm', seatSideCm='골반과 안장 옆 %s cm', hoofSlipCm='발굽 미끄러짐 %s cm', hoofFloatCm='발굽 뜸 %s cm', hoofSinkCm='발굽 파고듦 %s cm')


def glb_json(path):
    if not os.path.isfile(path):
        return None
    with open(path, 'rb') as f:
        h = f.read(20)
        if len(h) < 20 or h[:4] != b'glTF':
            return None
        try:
            return json.loads(f.read(struct.unpack('<I', h[12:16])[0]))
        except ValueError:
            return None


def models(root):
    out = subprocess.run(['git', '-C', root, 'ls-files', '-co', '--exclude-standard', 'assets', 'museum', 'specials', 'episodes', 'px'], capture_output=True, text=True).stdout.split('\n')
    return [p for p in out if p.lower().endswith(EXT) and not p.startswith('_backup/')]


def license_of(root, p, book, cache):
    """(라이선스, 까닭). 장부 → 파일 옆 manifest.json 차례로 찾는다"""
    for e in book.get('files', []):
        if fnmatch.fnmatch(p, e['glob']):
            return e.get('license') or '', e.get('source') or ''
    d = os.path.dirname(p)
    if d not in cache:
        try:
            cache[d] = json.load(open(os.path.join(root, d, 'manifest.json'), encoding='utf-8'))
        except (OSError, ValueError):
            cache[d] = {}
    m, n = cache[d], os.path.basename(p)
    for group in ('characters', 'mounts'):
        for e in (m.get(group) or {}).values():
            if isinstance(e, dict) and (e.get('file') == n or n in (e.get('clipFiles') or {}).values()):
                return (e.get('license') or '') if e.get('redistributable') is not False else '', e.get('source') or ''
    return '', ''


def licenses(root, paths=None, book=None):
    """B05. 라이선스를 모르는 3D 파일 목록"""
    if book is None:
        book = json.load(open(os.path.join(root, 'scripts/qa_rules/glb_licenses.json'), encoding='utf-8'))
    bad, ok, cache = [], 0, {}
    for p in models(root) if paths is None else paths:
        j = glb_json(os.path.join(root, p)) if p.lower().endswith('.glb') else None
        if j and ((j.get('asset') or {}).get('extras') or {}).get('usanPlaceholder'):
            continue                                             # 빈 자리 표시(156바이트). 그림도 동작도 없다
        lic, src = license_of(root, p, book, cache)
        words = re.split(r'[^a-z0-9]+', lic.lower())
        if not lic:
            bad.append('%s: 라이선스가 적혀 있지 않음' % p)
        elif any(w in words for w in book.get('deny', [])):
            bad.append('%s: 공개 저장소에 둘 수 없는 라이선스 "%s"' % (p, lic))
        elif not src:
            bad.append('%s: 라이선스의 근거(source)가 없음' % p)
        else:
            ok += 1
    return bad, ok


def skeletons(root):
    """B06. 뼈대 규격 시험과 저장소의 사람 GLB"""
    r = subprocess.run(['node', os.path.join(root, 'assets/usan-human/test/skeleton.mjs')], capture_output=True, text=True)
    bad = [x[2:].strip() for x in r.stdout.split('\n') if x.startswith('🔴')]
    return bad or ([] if r.returncode == 0 else [(r.stderr or '검사기가 멈춤')[-300:]]), r.stdout.count('🟢')


def same_limits(root):
    """검사기와 작품 코드의 기준값이 같은지"""
    bad = []
    for f, name, want in (('qa.js', 'LIMITS', LIMITS), ('ride-qa.js', 'RIDE_LIMITS', RIDE)):
        m = re.search(r'export const %s = \{([^}]*)\}' % name, open(os.path.join(root, 'assets/usan-human/src', f), encoding='utf-8').read())
        have = {k: float(v) for k, v in re.findall(r'(\w+): ([\d.]+)', m.group(1))} if m else {}
        bad += ['%s 의 %s: %s ≠ %s' % (f, k, have.get(k), v) for k, v in want.items() if have.get(k) != float(v)] + ['%s 에만 있는 기준 %s' % (f, k) for k in have if k not in want]
    return bad


def judge(r, limits=LIMITS, parts=PARTS):
    """잰 값 → {번호: [어긴 것]}"""
    out = {}
    for no, keys in parts.items():
        out[no] = []
        for k in keys:
            v = r.get(k)
            if v is None:
                out[no].append(NAME[k] % '재지 못함')
            elif not (isinstance(v, (int, float)) and math.isfinite(v)) or v > limits.get(k, 0):
                at = r.get(k.replace('Cm', 'At').replace('jumpM', 'jumpAt').replace('jitter', 'jitterAt')) or (r.get('at') or {}).get(k)
                out[no].append(NAME[k] % v + (' (%s)' % json.dumps(at, ensure_ascii=False).strip('{}') if at else ''))
    return out


JS_OPEN = '''async([base,sc,tier,webgl])=>{const c=document.createElement('canvas');document.body.append(c);const m=await import(base+'usan-engine-gpt/usan-engine-gpt.js');const E=window.E=await m.create(c,{base,tier,film:true,webgl,w:320,h:180,worker:base+'usan-engine-gpt/deps/characters-aaa/src/worker.js'});await E.open((await import(base+sc)).default);return {name:E.name}}'''
JS_MEN = '''([from,to,max])=>{const H=E.stage.C.humans,r=H.qa.run({from,to,max}),g=H.qa.lodGap((from+to)/2);return Object.assign(r,{lod:g,bodies:H.log.bodies.map(b=>[b.file,b.ok])})}'''
JS_RIDE = '''async([base,from,to])=>{const U=await import(base+'usan-human/usan-human.js'),a=E.stage.act,K=a.kit,B=a.battle;return U.rideQA(E.stage.C.T3,a,{from,to,ground:K.gh,stance:(id,n,t)=>{const f=a.mounts[id].foot(n,t+K.T0);return {down:f.down,q:f.q,key:f.key}},impact:(id,t)=>(B.byId[id]||[]).some(e=>t+K.T0>e.t-.12&&t+K.T0<e.t+.45)})}'''
JS_BACK = '''async([base])=>{const U=await import(base+'usan-human/usan-human.js'),L=new U.GLTFLoader(),o=[];for(const [n,u] of [['뼈대 없는 모형','usan-engine-gpt/deps/three-kingdoms-heroes/v2/models/soldier_spear.glb'],['없는 파일','usan-human/models/none.glb'],['GLB 가 아닌 파일','usan-human/models/manifest.json']]){const r=await U.loadBody(L,base+u);if(r.ok)o.push(n+' 를 사람으로 받아들임')}const H=E.stage.C.humans,p=H.people[0],s=H.socket(p,'Hand_R',1);if(!s||!s.p.every(Number.isFinite))o.push('소켓 Hand_R 를 찾지 못함');return o}'''
JS_PERF = '''async([base,n,hw])=>{const m=await import(base+'usan-human/demo/legion.js');await E.open(m.scene({men:n}));const H=E.stage.C.humans;await E.still(3);const a=[];for(let i=0;i<40;i++){const t=performance.now();E.render(3+i/30,1/30);await new Promise(r=>requestAnimationFrame(r));a.push(performance.now()-t)}a.sort((x,y)=>x-y);return {men:n,ms:a[20],p95:a[37],stats:H.stats,info:E.info()}}'''
SCENES = dict(landing=('상륙', 'usan-human/demo/landing.js', 'men', 12), legion=('행군', 'usan-human/demo/legion.js', 'men', 12), duel=('마상 결투', 'usan-human/demo/duel.js', 'ride', 14.9))


def serve(root):
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=root))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, 'http://127.0.0.1:%d/' % s.server_address[1]


def browse(root, only='', perf=False, hw=False, chrome='', quick=False):
    """[(번호, 등급, 쪽, 제목, 목록)]. 화면 검사"""
    from playwright.sync_api import sync_playwright
    srv, site = serve(root)
    base, out = site + 'assets/', []
    try:
        with sync_playwright() as pw:
            flags = ['--enable-unsafe-webgpu'] if hw else ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
            b = pw.chromium.launch(args=flags, headless=not hw, **(dict(executable_path=chrome) if chrome else {}))
            for key, (ko, path, kind, to) in SCENES.items():
                if (only and key != only) or (perf and key != 'legion'):
                    continue
                pg, err = b.new_page(viewport=dict(width=390, height=300)), []
                pg.on('pageerror', lambda e: err.append(str(e)[:160]))
                pg.goto(site + 'robots.txt')
                pg.set_content('<body></body>')
                tag = '사람 움직임 · ' + ko
                try:
                    pg.evaluate(JS_OPEN, [base, path, 'medium' if perf else 'low', not hw])
                    if perf:
                        for n in (100, 300, 500):
                            r = pg.evaluate(JS_PERF, [base, n, hw])
                            fps = 1000 / max(.01, r['ms'])
                            ok = fps >= FPS_FLOOR
                            out.append(('B07', (GRN if ok else RED) if hw else OFF, tag, 'B07 %d명: 한 장 %.1f ms(%.0f fps), 95%% %.1f ms%s' % (n, r['ms'], fps, r['p95'], '' if hw else ' — 그래픽카드가 없는 서버의 참고값이며 합격으로 세지 않음'), []))
                    elif kind == 'men':
                        r = pg.evaluate(JS_MEN, [0, 6 if quick else to, 12 if quick else 40])
                        for no, bad in judge(r).items():
                            nm = ' · '.join(NAME[k] % r.get(k) for k in PARTS[no])
                            out.append((no, RED if bad else GRN, tag, '%s %s' % (no, '위반: ' + ' · '.join(bad) if bad else '정상: ' + nm), []))
                        lost = [f for f, ok in r['bodies'] if not ok] + (pg.evaluate(JS_BACK, [base]) if key == 'landing' else [])
                        out.append(('B06', RED if lost else GRN, tag, 'B06 %s' % ('몸 파일과 되돌아가기 위반 %d건' % len(lost) if lost else '몸 파일 %d개를 모두 읽고, 규격에 맞지 않는 파일은 절차 모형으로 되돌아감' % len(r['bodies'])), lost))
                    else:
                        r = pg.evaluate(JS_RIDE, [base, .1, 5 if quick else to])
                        bad = judge(r, RIDE, dict(B03=tuple(RIDE)))['B03']
                        out.append(('B03', RED if bad else GRN, tag, 'B03 %s' % ('위반: ' + ' · '.join(bad) if bad else '정상: ' + ' · '.join(NAME[k] % r[k] for k in RIDE)), []))
                except Exception as e:                            # 열지 못한 것은 통과가 아니다
                    out.append(('B04', RED, tag, 'B04 장면을 재지 못함', [str(e).split('\n')[0][:300]]))
                if err:
                    out.append(('B04', RED, tag, 'B04 오류 %d건' % len(err), err[:5]))
                pg.close()
            b.close()
    finally:
        srv.shutdown()
    return out


def files(root):
    if not os.path.isdir(os.path.join(root, 'assets/usan-human')):
        return []
    bad, ok = licenses(root)
    sk, n = skeletons(root)
    sk += same_limits(root)
    return [('B05', RED if bad else GRN, '사이트 전체', 'B05 라이선스를 모르는 3D 파일 %d개 — 배포를 막음' % len(bad) if bad else 'B05 3D 파일 %d개 모두 라이선스와 근거가 있음' % ok, bad),
            ('B06', RED if sk else GRN, '사이트 전체', 'B06 뼈대 규격 위반 %d건' % len(sk) if sk else 'B06 뼈대 규격 시험 %d개 통과' % n, sk)]


def selftest():
    """일부러 어긴 예를 하나씩 잡는지. 정상은 지나친다"""
    good = dict(slipCm=.9, sinkCm=2, floatCm=1, jumpM=.001, jitter=0, repeat=0, handCm=.1, tpose=0, nan=0, sameStep=.01)
    if any(judge(good).values()):
        return False
    for no, k, v in (('B01', 'slipCm', 4), ('B01', 'sinkCm', 9), ('B01', 'floatCm', 5), ('B02', 'jumpM', .4), ('B02', 'jitter', 3), ('B02', 'repeat', 1), ('B03', 'handCm', 6), ('B04', 'tpose', 2), ('B04', 'nan', 1), ('B04', 'sameStep', .6), ('B01', 'slipCm', None)):
        if not judge(dict(good, **{k: v}))[no]:
            return False
    ride = dict(seatUpCm=2, seatSideCm=2, handCm=.1, hoofSlipCm=0, hoofFloatCm=0, hoofSinkCm=0, jitter=0)
    if judge(ride, RIDE, dict(B03=tuple(RIDE)))['B03'] or not judge(dict(ride, seatUpCm=7), RIDE, dict(B03=tuple(RIDE)))['B03'] or not judge(dict(ride, hoofSlipCm=40), RIDE, dict(B03=tuple(RIDE)))['B03']:
        return False
    book = dict(deny=['mixamo', 'nc'], files=[dict(glob='a/ok.glb', license='CC0-1.0', source='x'), dict(glob='a/nc.glb', license='CC-BY-NC-4.0', source='x'), dict(glob='a/nosrc.glb', license='original')])
    bad, ok = licenses('/nonexistent', ['a/ok.glb', 'a/nc.glb', 'a/nosrc.glb', 'a/none.fbx'], book)
    return len(bad) == 3 and ok == 1


def main():
    a = argparse.ArgumentParser()
    a.add_argument('--root', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    a.add_argument('--files', action='store_true')
    a.add_argument('--scene', default='', choices=[''] + list(SCENES))
    a.add_argument('--perf', action='store_true')
    a.add_argument('--hw-gpu', action='store_true')
    a.add_argument('--chrome', default=os.environ.get('USAN_QA_CHROME', ''))
    a.add_argument('--selftest', action='store_true')
    args = a.parse_args()
    if args.selftest:
        ok = selftest()
        print('자가 점검 통과' if ok else '자가 점검 실패')
        sys.exit(not ok)
    root = os.path.abspath(args.root)
    rows = [] if args.perf else files(root)
    if not args.files:
        rows += browse(root, args.scene, args.perf, args.hw_gpu, args.chrome)
    for no, sev, page, title, items in rows:
        print('%s %s · %s%s' % (ICON[sev], title, page, ''.join('\n      ' + i for i in items)))
    sys.exit(any(r[1] == RED for r in rows))


if __name__ == '__main__':
    main()
