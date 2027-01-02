#!/usr/bin/env python3
"""python3 assets/usan-master/test/guard.py — 점검표가 잘못된 것을 정말 막는지 일부러 어겨 본다(약 30초). 따로 편 사본에서만 하고, 커밋한 것을 기준으로 본다
막았을 때는 파일이 하나도 바뀌지 않아야 한다(승인 없는 값이 One Earth 에 먼저 적히지 않게)"""
import json, os, re, subprocess, sys, tempfile
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')); W = os.path.join(tempfile.mkdtemp(prefix='usan-guard-'), 'w'); bad = 0
run = lambda *a, d=W: subprocess.run(a, cwd=d, capture_output=True, text=True)
P = lambda p: os.path.join(W, p)
def sub(p, f): s = open(P(p), encoding='utf-8').read(); n = f(s); assert n != s, p; open(P(p), 'w', encoding='utf-8').write(n)
def edit(f, id='ev-rs2c'):
    def go():
        it = next(i for i in json.load(open(P('one-earth/data/items.json'), encoding='utf-8'))['items'] if i['id'] == 'ev-rs2c'); x = {'ok': '2027-01-02', 'why': '시험', 'was': {'lat': it['lat'], 'lon': it['lon']}, 'set': {'lat': round(it['lat'] + .1, 4), 'lon': it['lon']}}; f(x)
        sub('one-earth/data/edits.json', lambda s: json.dumps({**json.loads(s), 'edits': {id: x}}, ensure_ascii=False))
    return go
def late(s): m = re.search(r'<script defer src="assets/usan-master[^\n]*\n', s)[0]; return s.replace(m, '').replace('</body>', m + '</body>')
CASE = [('승인한 날이 없음', edit(lambda x: x.update(ok='')), '승인한 날'), ('근거가 없음', edit(lambda x: x.update(why=' ')), '근거'), ('60km 초과', edit(lambda x: x['set'].update(lat=x['was']['lat'] + 1)), '한도'),
        ('고치기 전 값이 다름', edit(lambda x: x['was'].update(lat=41.3)), '그사이 바뀌었습니다'), ('다섯 언어 빠짐', edit(lambda x: x.update(was={'t': ['가'] * 5}, set={'t': ['가', 'b']})), '다섯 언어'), ('없는 항목', edit(lambda x: None, 'nope'), '없는 항목'), ('위도만 적음', edit(lambda x: (x['was'].pop('lon'), x['set'].pop('lon'))), '함께 적는다'),
        ('모듈을 가지 밖에서 고침', lambda: sub('assets/commander-2d/parts.js', lambda s: s + '//x\n'), '잠근 커밋'), ('로딩 화면을 허브에 올림', lambda: sub('assets/usan-master/master.src.json', lambda s: s.replace('"assets/usan-audio/usan-audio.js"', '"assets/usannote-loader.js"')), 'H08'),
        ('전역 이름 겹침', lambda: sub('assets/usan-master/master.src.json', lambda s: s.replace('"global": ["USAN_AUDIO"]', '"global": ["C2D"]')), '전역 이름'), ('허브가 엔진보다 늦음', lambda: sub('exploration-map.html', late), '엔진보다 늦다'), ('허브 줄이 빠짐', lambda: sub('roman-empire-3d.html', lambda s: re.sub(r'<script src="assets/usan-master[^\n]*\n', '', s)), '허브 줄이 0개')]
r = run('git', 'worktree', 'add', '--detach', W, 'HEAD', d=ROOT); assert r.returncode == 0, r.stderr
try:
    r = run(sys.executable, 'scripts/build_master.py', '--check'); ok = r.returncode == 0; bad += not ok; print(('✓ ' if ok else '🔴 ') + '어기지 않으면 통과' + ('' if ok else '\n' + r.stdout))
    for name, f, want in CASE:
        f(); mine = run('git', 'diff').stdout; r = run(sys.executable, 'scripts/build_master.py', '--check'); red = [l for l in r.stdout.split('\n') if l.startswith('🔴')]; ok = r.returncode == 1 and any(want in l for l in red); wrote = ''
        if want in ('승인한 날', '근거', '한도', '그사이 바뀌었습니다', '다섯 언어', '없는 항목', '함께 적는다'): w = run(sys.executable, 'scripts/build_master.py'); wrote = '' if w.returncode == 1 and run('git', 'diff').stdout == mine else ' · 막지 못하고 파일을 썼다'
        bad += not ok or bool(wrote); print(('✓ ' if ok and not wrote else '🔴 ') + name + wrote + ('' if ok else ' · ' + ' / '.join(red)[:300])); run('git', 'checkout', '-q', '--', '.')
finally: run('git', 'worktree', 'remove', '--force', W, d=ROOT)
print('%d항목 · 🔴 %d' % (len(CASE) + 1, bad)); sys.exit(1 if bad else 0)
