#!/usr/bin/env python3
"""살아 있는 움직임 검사(규격 V03). 기준과 까닭은 docs/USAN_ALIVE.md
  python3 scripts/alive_qa.py                      등록된 쪽 모두
  python3 scripts/alive_qa.py --only mongol-steppe  한 쪽만
  python3 scripts/alive_qa.py --strip 폴더          사람이 볼 연속 장면 띠(한 쪽에 12컷)도 남긴다
  python3 scripts/alive_qa.py --selftest           일부러 얼린 사람을 잡아내는지
쪽이 window.USAN_ALIVE() 로 내주는 몸통·머리·손·무기 끝·발·표정의 자리를 시간을 굴리며 재어, 얼어붙음·공중부양·굳은 얼굴·똑같은 박자를 찾는다. 자리는 GPU 에 올라간 뼈에서 되읽은 것이라야 한다."""
import functools, http.server, io, math, os, sys, threading
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
# 쪽 → 여는 주소. 3D 인물이나 동물을 가까이 보여 주는 쪽을 새로 만들면 여기에 더한다
PAGES = {'mongol-steppe': ['mongol-steppe/?still=1&clean=1&gfx=eco&shot=2']}
# 인물 생성기가 아닌 옛 방식으로 사람·말을 움직이는 작품. 고칠 차례가 오면 USAN_ALIVE 를 붙이고 PAGES 로 옮긴다(차례는 docs/USAN_ALIVE.md 5절)
TODO = ['mongol-empire-map', 'alexander-map', 'crusades-map', 'bible-map', 'world-civ-map', 'specials/mountaineering-3d', '3D 영상 지도 9편(*-3d.html)']
SHOW = {'assets'}                    # 작품이 아닌 진열용 쪽이 있는 폴더
SEC, HZ = 8, 20
def unregistered(root=ROOT):
    """공용 인물 생성기를 쓰면서 PAGES 에 없는 쪽. 등록하지 않으면 움직임을 아무도 재지 않는다"""
    out = set()
    for d, sub, fs in os.walk(root):
        sub[:] = [x for x in sub if not x.startswith(('.', '_')) and x != 'node_modules']
        rel = os.path.relpath(d, root).replace(os.sep, '/')
        if rel.split('/')[0] in SHOW or rel.split('/')[0] in ('scripts', 'docs') or 'tools' in rel.split('/'): continue
        for f in fs:
            if f.endswith(('.js', '.html')) and 'characters-aaa/characters.js' in open(os.path.join(d, f), encoding='utf-8', errors='replace').read():
                n = rel.split('/')[0] if rel != '.' else f.rsplit('.', 1)[0]
                if not any(n in k or k in rel for k in PAGES): out.add((rel + '/' if rel != '.' else '') + f)
    return sorted(out)
# 최소 움직임(cm). 달리는 동안 한 사람이 8초 안에 적어도 이만큼은 움직여야 살아 보인다
NEED = {'rider': {'몸통 위아래': ('body', 1, 8), '말 머리 끄덕임': ('muzzle', 1, 16), '꼬리': ('tail', 1, 10), '머리 흔들림': ('head-chest', None, 4), '머리 위아래': ('head', 1, 5), '오른손': ('handR', None, 10), '왼손': ('handL', None, 6), '무기 끝': ('tip', None, 30)},
        'walker': {'몸통 위아래': ('body', 1, 1.5), '머리 흔들림': ('head-chest', None, .8), '오른손': ('handR', None, 5), '왼손': ('handL', None, 5)}}
LIFT, TOUCH, AIR = 15, 1.2, .5      # 발을 드는 높이(cm) 이상, 디딜 때 땅과의 틈(cm) 이하, 모든 발이 떠 있는 시간의 몫 이하
def spread(P):  # 자리들이 퍼진 가장 긴 쪽(cm)
    return 100 * max(max(p[i] for p in P) - min(p[i] for p in P) for i in range(3))
def judge(F):
    """F: 장면마다의 USAN_ALIVE() 목록 → (위반 목록, 잰 값)"""
    by, bad, out = {}, [], {}
    for f in F:
        for a in f: by.setdefault(a['id'], []).append(a)
    if not by: return ['인물이 한 명도 없다'], {}
    for k, L in by.items():
        if len(L) < len(F) * .5: continue
        if any(a.get('frozen') for a in L): bad.append(f'{k}번: 뼈를 되읽지 못함'); continue
        for name, (part, ax, need) in NEED[L[0]['kind']].items():
            if '-' in part: u, w = part.split('-'); P = [[a['parts'][u][i] - a['parts'][w][i] for i in range(3)] for a in L]
            elif part not in L[0]['parts']: continue
            else: P = [a['parts'][part] for a in L]
            v = 100 * (max(p[ax] for p in P) - min(p[ax] for p in P)) if ax is not None else spread(P); out.setdefault(name, []).append(v)
            if v < need: bad.append(f'{k}번 {name} {v:.1f}cm (최소 {need}cm)' + (' ← 얼어붙음' if v < .2 else ''))
        n = len(L[0]['feet'])
        for i in range(n):
            h = [100 * a['feet'][i][2] for a in L]; out.setdefault('발 드는 높이', []).append(max(h)); out.setdefault('디딘 발과 땅의 틈', []).append(min(h))
            if L[0]['kind'] == 'rider' and max(h) < LIFT: bad.append(f'{k}번 발{i} 을 {max(h):.1f}cm 밖에 들지 않음')
            if min(h) > TOUCH: bad.append(f'{k}번 발{i} 이 땅에 닿지 않음: {min(h):.1f}cm 떠 있음')
        air = sum(all(100 * q[2] > TOUCH for q in a['feet']) for a in L) / len(L); out.setdefault('모든 발이 뜬 시간(%)', []).append(100 * air)
        if air > AIR: bad.append(f'{k}번 공중부양: 모든 발이 떠 있는 시간 {100 * air:.0f}%')
        if L[0].get('face'):
            C = list(zip(*[a['face'] for a in L])); move = [max(c) - min(c) for c in C]; out.setdefault('표정 변화', []).append(max(move[:3])); blinks = sum(1 for a, b in zip(C[3], C[3][1:]) if a < .5 <= b) if len(C) > 3 else 1; out.setdefault('눈 깜박임(번)', []).append(blinks)
            if max(move[:3]) < .25: bad.append(f'{k}번 굳은 얼굴: 표정 변화 {max(move[:3]):.2f}')
            if not blinks: bad.append(f'{k}번 눈을 한 번도 깜박이지 않음')
    # 같은 박자: 이웃한 두 사람의 몸통 오르내림이 똑같으면 복사해 붙인 것처럼 보인다
    ids = [k for k in by if len(by[k]) == len(F) and not by[k][0].get('frozen')]; same = 0
    def norm(k): y = [a['parts']['body'][1] for a in by[k]]; m = sum(y) / len(y); s = math.sqrt(sum((v - m) ** 2 for v in y)) or 1; return [(v - m) / s for v in y]
    N = {k: norm(k) for k in ids}
    for i, a in enumerate(ids):
        for b in ids[i + 1:]: same += sum(x * y for x, y in zip(N[a], N[b])) > .995
    out['박자가 똑같은 짝'] = [same]
    if same: bad.append(f'박자가 똑같은 짝 {same}')
    return bad, out
def fake(frozen=False, float_=0, mask=False):  # 자가 점검용: 그럴듯한 기병 둘
    F = []
    for t in range(SEC * HZ):
        r = []
        for k in range(2):
            w = 0 if frozen and k == 0 else 2 * math.pi * (2.6 + .2 * k) * t / HZ + k; s, c = math.sin(w), math.cos(w); L = 2 * math.pi * .6 * (0 if frozen and k == 0 else t / HZ)
            r.append({'id': k, 'kind': 'rider', 'parts': {'body': [0, 1 + .06 * s, 0], 'muzzle': [0, 1.2 + .12 * c, 1.3], 'tail': [0, .8 + .1 * s, -1], 'chest': [0, 1.9 + .03 * s, 0], 'head': [.03 * c, 2.4 + .05 * c, .03 * s], 'handR': [.2 * math.sin(L), 2 + .1 * c, .2], 'handL': [0, 1.5 + .05 * s, .3 + .05 * c], 'tip': [.5 * math.sin(L), 2.5 + .3 * math.cos(L), .5]}, 'feet': [[0, 0, float_ + max(0, .3 * math.sin(w + i * 1.3))] for i in range(4)], 'face': [0, 0, 0, 0] if mask else [max(0, math.sin(L)), .5, 0, 1 if t % 60 < 4 else 0]})
        F.append(r)
    return F
def selftest():
    miss = []
    if judge(fake())[0]: miss.append('멀쩡한 기병을 잘못 잡음: %s' % judge(fake())[0][:2])
    if not any('얼어붙음' in b for b in judge(fake(frozen=True))[0]): miss.append('얼어붙은 사람')
    if not any('공중부양' in b for b in judge(fake(float_=.08))[0]): miss.append('공중부양')
    if not any('굳은 얼굴' in b for b in judge(fake(mask=True))[0]): miss.append('굳은 얼굴')
    return miss
def measure(strip=None, only=None):
    from playwright.sync_api import sync_playwright
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start(); R = []
    with sync_playwright() as p:
        x = os.environ.get('CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None); b = p.chromium.launch(**({'executable_path': x} if x else {}), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
        for name, urls in PAGES.items():
            if only and only not in name: continue
            for u in urls:
                g = b.new_page(viewport={'width': 720, 'height': 450} if strip else {'width': 320, 'height': 200}); err = []; g.on('pageerror', lambda e: err.append(str(e))); g.route(lambda q: '127.0.0.1' not in q, lambda r: r.fulfill(status=200, content_type='text/javascript', body='')); g.goto(f'http://127.0.0.1:{srv.server_port}/{u}')
                try: g.wait_for_function('window.USAN_ALIVE', timeout=300000); g.wait_for_function('USAN_ALIVE().length>=6||(USAN_ALIVE.step(.05),false)', timeout=300000)
                except Exception as e: R.append((name, ['window.USAN_ALIVE 가 인물을 내주지 않음: ' + str(e)[:80]] + err[:2], {})); g.close(); continue
                F, pics = [], []
                for t in range(SEC * HZ):
                    g.evaluate(f'USAN_ALIVE.step({1 / HZ},{1 / HZ})'); F.append(g.evaluate('USAN_ALIVE()'))
                    if strip and 40 <= t < 52: pics.append(g.screenshot(timeout=100000))
                bad, out = judge(F); R.append((name, [f'페이지 오류: {e}' for e in err[:3]] + bad, out)); g.close()
                if strip:
                    from PIL import Image
                    os.makedirs(strip, exist_ok=True); I = [Image.open(io.BytesIO(q)).convert('RGB') for q in pics]; W, H_ = 480, 300; o = Image.new('RGB', (W * 4, H_ * 3))
                    for i, q in enumerate(I[:12]): o.paste(q.resize((W, H_), Image.LANCZOS), (i % 4 * W, i // 4 * H_))
                    o.save(os.path.join(strip, name + '-strip.jpg'), quality=86)
        b.close()
    return R
if __name__ == '__main__':
    A = sys.argv
    if '--selftest' in A: m = selftest(); print('자가 점검 ' + ('실패: ' + ', '.join(m) if m else '통과: 멀쩡한 기병은 지나가고 얼어붙음·공중부양·굳은 얼굴을 잡는다')); sys.exit(1 if m else 0)
    R = measure(A[A.index('--strip') + 1] if '--strip' in A else None, A[A.index('--only') + 1] if '--only' in A else None); fail = 0
    for name, bad, out in R:
        print(f'\n■ {name}')
        for k, v in out.items(): print(f'  {k}: 가장 작은 사람 {min(v):.1f} · 가운데 {sorted(v)[len(v) // 2]:.1f} · 가장 큰 사람 {max(v):.1f}')
        for x in bad[:24]: print('  ✗ V03 ' + x)
        print(f'  {"✗ 위반 %d건" % len(bad) if bad else "✓ 통과"}'); fail += bool(bad)
    lost = unregistered()
    if lost: print('\n  ✗ V03 PAGES 에 없는 쪽: ' + ', '.join(lost)); fail += 1
    print('\n아직 재지 못하는 작품(옛 방식): ' + ', '.join(TODO))
    sys.exit(1 if fail else 0)
