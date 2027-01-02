# -*- coding: utf-8 -*-
"""공장 자가 점검(python build_vlog.py --self-test). 합성 클립만 쓴다.
1 막혀야 하는 글 · 2 마구잡이 입력 · 3 막혀야 하는 원본 · 4 그림과 소리 맞춤(번쩍+삐) · 5 정상 롱폼과 쇼츠 렌더 · 6 일부러 망가뜨린 완성본 · 7 납품"""
import copy, json, os, random, re, shutil, subprocess, sys, tempfile, time
from pathlib import Path

import numpy as np

import build_vlog as bv
import clips as K
from engine import color, media, outputs, qc, render as rn, rules
from engine.jsonline import Report, where_ko

F = bv.HERE
BAD, COUNT = [], dict(block=0)


def ok(c, s):
    print(('  ✔ ' if c else '  ✖ ') + s, flush=True)
    if not c: BAD.append(s)


def put(d, D, name='edit.json'): p = d / name; p.write_text(json.dumps(D, ensure_ascii=False, indent=1), 'utf8'); return p
def ex(n): return json.loads((F / f'examples/{n}.json').read_text('utf8'))
def blocked(no, why, errs, code):
    hit = [e for e in errs if e['code'] in code]; good = bool(hit) and all(e['what'] and e['fix'] and e['line'] >= 1 for e in errs); COUNT['block'] += good
    ok(good, f'{no:02d} {why} → ' + (f'{hit[0]["line"]}번째 줄 · {hit[0]["what"][:70]}' if hit else f'안 막힘({[e["code"] for e in errs]})'))


# ───────────────────────── 1. 글 ─────────────────────────
def texts(d):
    print('1. 막혀야 하는 edit.json(원본 없이)'); L, S = ex('longform-hike-food'), ex('shorts-loop')
    def t(no, why, base, f, code): D = copy.deepcopy(base); f(D); p = put(d, D); R = bv.load(p)[1]; r = subprocess.run([sys.executable, str(F / 'build_vlog.py'), '--validate', str(p), '--no-media'], capture_output=True, text=True, encoding='utf8', env={**os.environ, 'PYTHONUTF8': '1'}); blocked(no, why, R.errors, code); (r.returncode == 1 and '고치기' in r.stdout) or ok(False, f'{no:02d} 명령의 종료 코드 {r.returncode}')
    cap = lambda D, i, k='shorts': D[k]['captions'][i]
    t(1, '자막 시각 겹침과 역전', S, lambda D: (cap(D, 1).update(start=1.5), cap(D, 3).update(start=9.9, end=9.4)), ['srt'])
    t(2, '일본어 누락', S, lambda D: (cap(D, 0)['text'].pop('ja'), cap(D, 2)['text'].update(ja='')), ['missing'])
    t(3, '번체·간체 섞임', S, lambda D: cap(D, 1)['text'].update({'zh-TW': '马铃薯現磨'}), ['zhmix'])
    t(4, '상투 문구와 숫자 축약', L, lambda D: (cap(D, 3, 'longform')['text'].update(ko='잊지 못할 추억입니다'), D['longform']['meta']['title'].update(en='Hidden Gem Hike with 20K Steps')), ['cliche', 'number'])
    t(5, '색·글꼴·효과 직접 입력', S, lambda D: D['shorts'].update(fontColor='#FF0000', filters='eq=contrast=2'), ['unknown'])
    t(6, 'D-Log 2 인데 LUT 없음', L, lambda D: D['longform']['clips'][0].update(lut='none'), ['lut'])
    t(7, '훅 없이 시작 / 쇼츠 훅 3초 넘음', S, lambda D: D['shorts']['clips'][0].update(out=6.9), ['hook'])
    t(8, '쇼츠에 워터마크', S, lambda D: D['shorts']['clips'][1].update(photoMark='diagonal'), ['unknown', 'watermark'])
    t(9, '루프 이음매를 만들 수 없는 구간', S, lambda D: D['shorts']['loop'].update({'in': .1, 'out': 25}), ['loop'])
    t(10, '언어마다 다른 수', L, lambda D: cap(D, 0, 'longform')['text'].update(en='The wind on Daecheongbong, 1,780 m up.'), ['number'])
    raw = (F / 'examples/shorts-loop.json').read_text('utf8'); p = d / 'edit.json'; p.write_text('```json\n' + raw + '```', 'utf8'); blocked(11, '코드 상자 표시', bv.load(p)[1].errors, ['json']); p.write_text(raw.replace('"speed": 1,', '"speed": 1, // 보통', 1), 'utf8'); blocked(12, '주석', bv.load(p)[1].errors, ['json'])
    for n in ('longform-hike-food', 'shorts-loop'): R = bv.load(F / f'examples/{n}.json')[1]; ok(not R.errors, f'정상 예시 통과: {n}' + (f' {R.errors[:1]}' if R.errors else ''))
    for n in ('MUSE_VLOG_PROMPT.md',):
        M = (F / n).read_text('utf8')
        for k, e in enumerate(('longform-hike-food', 'shorts-loop'), 1): m = M.split(f'[모범 답 {k}]')[1]; ok(json.JSONDecoder().raw_decode(m[m.index('{'):])[0] == ex(e), f'{n} 의 모범 답 {k} = examples/{e}.json')
    try:
        import jsonschema; V = jsonschema.Draft202012Validator(json.loads((F / 'edit.schema.json').read_text('utf8'))); V.check_schema(V.schema); ok(all(V.is_valid(ex(n)) for n in ('longform-hike-food', 'shorts-loop')), '표준 검사기(jsonschema)로도 정상 예시 통과')
    except ImportError: print('  · jsonschema 가 없어 표준 검사기 비교는 건너뜀')


def fuzz(d, n=800):
    r = random.Random(7); base = [ex('longform-hike-food'), ex('shorts-loop')]; junk = [None, True, '', 'x', -1, 0, 1e9, 3.5, [], {}, [1], {'a': 1}, '가나다', 'auto', [[0]]]; crash = 0
    def paths(v, p=()): yield p; yield from (q for k, x in (v.items() if isinstance(v, dict) else enumerate(v) if isinstance(v, list) else ()) for q in paths(x, p + (k,)))
    for i in range(n):
        D = copy.deepcopy(r.choice(base))
        for _ in range(r.randint(1, 3)):
            p = r.choice([q for q in paths(D) if q]); o = D
            for k in p[:-1]: o = o[k]
            if r.random() < .25 and isinstance(o, dict): del o[p[-1]]
            else: o[p[-1]] = copy.deepcopy(r.choice(junk))
        x = json.dumps(D, ensure_ascii=False); q = d / 'fuzz.json'; q.write_text(x if r.random() < .8 else x[:r.randint(0, len(x))], 'utf8')
        try: R = bv.load(q)[1]; bv.show('x', R); bv.notes(R)
        except Exception as e: crash += 1; print('   멈춤:', type(e).__name__, str(e)[:120])
    print('2. 마구잡이 입력'); ok(not crash, f'{n}건에서 검사기 멈춤 {crash}건')


# ───────────────────────── 3. 원본 ─────────────────────────
def material(S, lut):
    print('3-0. 합성 클립 만들기'); t = time.time(); W, H = 1920, 1080; import cv2
    for a in (('정상능선', 18, 1), ('들머리', 13, 3), ('하산길', 7, 8)): K.make(S / f'{a[0]}.mp4', a[1], W, H, a[2], log=lut)
    K.make(S / '감자전.mp4', 16, W, H, 2, food=True); K.make(S / '계곡.mp4', 22, W, H, 4, fps=60, log=lut, audio=K.stream(22, 4)); K.make(S / '능선길.mp4', 14, W, H, 5, log=lut, people=3); K.make(S / '정상에서.mp4', 11, W, H, 6, log=lut, audio=K.voice(11, 6, level=-34, rumble=.06)); K.make(S / '식당.mp4', 17, W, H, 7, food=True, people=2)
    cv2.imencode('.jpg', K.scene(3000, 4000, 9)[:, :3000])[1].tofile(str(S / '정상석.jpg')); K.music(S / '잔잔한기타.mp3'); K.music(S / '경쾌한우쿨렐레.mp3', 12, 8)
    for i, (n, s) in enumerate((('감자전', 6.5), ('감자갈기', 7), ('팬에붓기', 5), ('뒤집기', 6.5), ('간장찍기', 5.5), ('한입', 5.5))): K.make(S / f'{n}_세로.mp4', s, H, W, 21 + i, food=True, people=2 if n == '뒤집기' else 0, audio=K.stream(s, 23) if n == '팬에붓기' else None)
    print(f'  {time.time() - t:.0f}초')


def sources(S, d):
    print('3. 막혀야 하는 원본'); B = ex('shorts-loop'); W, H = 1080, 1920
    def swap(**k): D = copy.deepcopy(B); D['shorts']['clips'][1].update(k); return D
    def look(no, why, D, code):
        p = put(S, D, 'bad.json')
        try: bv.render(p, S, d / 'badout', say=lambda s: None); E = []
        except bv.Rejected as e: E = [dict(code=code[0], line=int(m[1]), what=m[2], fix=m[3]) for m in re.finditer(r'\d+\. (\d+)번째 줄.*\n   문제: (.*)\n   고치기: (.*)', str(e)) if any(w in m[2] for w in code[1:])]
        blocked(no, why, E, code[:1]); ok(not (d / 'badout').exists(), f'   {no:02d} 결과물 0개') if (d / 'badout').exists() else None
    full = (S / '감자갈기_세로.mp4').read_bytes(); (S / '끊긴_세로.mp4').write_bytes(full[:len(full) * 2 // 3]); look(13, '내려받다 끊긴 클립', swap(source='끊긴_세로.mp4'), ['broken', '끊겼'])
    look(14, '쇼츠에 가로 원본', swap(source='감자전.mp4'), ['orient', '가로 영상']); look(15, '원본보다 긴 구간', swap(**{'in': 5, 'out': 9}), ['range', '원본은'])
    x = K.voice(6.5, 31) * 14; K.make(S / '찢어진_세로.mp4', 6.5, W, H, 31, food=True, audio=np.clip(x, -1, 1)); look(16, '찢어진 소리(클리핑)', swap(source='찢어진_세로.mp4'), ['clipping', '찢어졌'])
    K.make(S / '검은_세로.mp4', 6.5, W, H, 32, food=True, black=(4, 4.3)); look(17, '검은 프레임 9장', swap(source='검은_세로.mp4'), ['black', '검은 화면'])
    D = copy.deepcopy(B); D['shorts']['audio']['bgm'] = 'none'; D['shorts']['clips'][2]['sound'] = 'mute'; look(18, '4초 무음', D, ['silence', '소리가 없습니다'])
    lo = ex('longform-hike-food'); os.environ['VLOG_LUT_DIR_'] = os.environ['VLOG_LUT_DIR']; e = d / 'emptylut'; e.mkdir(exist_ok=True); (e / color.REG['dlog2']['file']).write_text('LUT_3D_SIZE 2\n' + '0 0 0\n' * 8); keep = os.environ.pop('VLOG_TEST_LUT', None); os.environ['VLOG_LUT_DIR'] = str(e); hide = color.lut_dirs; color.lut_dirs = lambda src=None: [e]
    try: bv.check(put(S, lo, 'bad.json'), S); got = ''
    except media.Factory as x_: got = str(x_)
    color.lut_dirs = hide; os.environ['VLOG_LUT_DIR'] = os.environ.pop('VLOG_LUT_DIR_'); COUNT['block'] += '지문' in got
    if keep: os.environ['VLOG_TEST_LUT'] = keep
    ok('지문' in got, f'19 공식이 아닌 LUT 파일 → {got[:60]}')


def correct():
    x = np.clip(np.linspace(.2, .97, 200 * 100).reshape(200, 100, 1) * np.ones(3), 0, 1).astype(np.float32); c = dict(isDLog2=False, lut='none'); A = dict(exposure=1.0, contrast=20, temperature=0, saturation=0, tint=0); B, m, a = color.auto(x, c, A, None); ok(B['exposure'] < 1 and m['high'] < a['high'], f'자동 보정: 날린 화면 {a["high"]:.0f}% → 노출 {A["exposure"]:g}에서 {B["exposure"]:g}로 낮춰 {m["high"]:.0f}%')


# ───────────────────────── 4. 번쩍 + 삐 ─────────────────────────
def flash(S, work):
    print('4. 그림과 소리 맞춤 실측(1초마다 번쩍이면서 삐)'); work.mkdir(exist_ok=True); film = ex('longform-hike-food')['longform']
    for name, k in (('30장/초', {}), ('59.94장/초', dict(fps=60000 / 1001)), ('프레임 간격이 들쭉날쭉(VFR)', dict(vfr=True))):
        p = K.make(S / f'flash{len(name)}.mp4', 7, 1920, 1080, 40, flash=True, **k)
        for sp, snd in ((1, 'voice'), (1.25, 'voice'), (.8, 'ambience')):
            film['clips'] = [dict(source=p.name, **{'in': .5, 'out': 6.5}, speed=sp, isDLog2=False, lut='none', type='body', blurFaces=False, sound=snd)]; I = rn.segment('longform', 0, film, (p, media.probe(p)), S, work, {}); g = np.load(work / f's_{I["key"]}.npy').reshape(I['got'], -1).mean(1); x = np.abs(rn.load(work / f's_{I["key"]}.cln')).max(1); on = [i for i in range(1, len(g)) if g[i] > 150 > g[i - 1]]; D = []
            for i in on: a = int((i / 30 - .12) * 48000); w = x[max(0, a):a + 12000]; D.append((max(0, a) + int(np.argmax(w > .25 * w.max()))) / 48 - i / 30 * 1000)
            ok(len(on) >= 4 and max(map(abs, D)) <= 34, f'{name} · 빠르기 {sp:g}: 번쩍 {len(on)}번, 소리와 차이 최대 {max(map(abs, D), default=999):.0f} ms(한 장 33 ms 이하)')


# ───────────────────────── 5. 정상 렌더 ─────────────────────────
def good(S, d):
    print('5. 정상 롱폼과 쇼츠 렌더'); R = {}
    for n in ('longform-hike-food', 'shorts-loop'):
        D = ex(n); k = 'longform' if 'longform' in D else 'shorts'
        if k == 'longform': D[k]['clips'][5]['photoMark'] = 'diagonal'; D[k]['meta']['relatedVideos'] = [dict(url='https://youtu.be/abcdefghijk', label=dict(ko='지난 산행', en='Last hike', ja='前回の登山', **{'zh-TW': '上次登山', 'zh-CN': '上次登山'}))]
        t = time.time(); p = put(S, D, n + '.json')
        try: out, _, done = bv.render(p, S, d / n, say=lambda s: None)
        except (bv.Rejected, media.Factory) as e: ok(False, f'{n}: {e}'); continue
        Q = {r['item']: r for r in done[k]['Q'].rows}; R[k] = (D, out, done[k]); ok(not done[k]['Q'].bad, f'{n}: 실측 {len(Q)}항목 통과({time.time() - t:.0f}초)')
        for i in ('영상·소리 길이', '클립 경계 그림 밀림', '클립 경계 소리 밀림', '누적 드리프트', 'SRT 타임코드 밀림', '음량', '최대 피크', *(['루프 이음매 그림'] if k == 'shorts' else [])): print(f'      {i}: {Q[i]["value"]}')
        ok({x.name for x in out.iterdir()} == {f'{rules.FILM[k]}.mp4', *(f'{rules.FILM[k]}.{l}.srt' for l in rules.LANGS), '업로드문구.txt', '납품요약.md', '합격.json'}, '   납품 파일이 모두 있음')
        v = media.ff(['-i', out / f'{rules.FILM[k]}.mp4', '-vf', 'blackdetect=d=0.03:pix_th=0.06', '-af', 'silencedetect=n=-50dB:d=1.5', '-f', 'null', '-']).err; ok('black_start' not in v and 'silence_start' not in v, '   FFmpeg 의 blackdetect·silencedetect 로 다시 봐도 0건')
        for i, c in enumerate(D[k]['clips']):
            if c['blurFaces']: I = done[k]['G'][i]; ok(I['faces'] >= I['frames'] * .95 and not I['left'], f'   얼굴 모자이크: {c["source"]} {I["frames"]}장 가운데 {I["faces"]}장 가림, 다시 찾은 얼굴 0')
    return R


# ───────────────────────── 6. 망가뜨린 완성본 ─────────────────────────
def broken(S, d, R):
    print('6. 일부러 망가뜨린 완성본(납품 전 실측이 잡아야 함)')
    if 'shorts' not in R: return
    D, out, x = R['shorts']; k, film, G = 'shorts', D['shorts'], x['G']; T = rules.timeline(k, film); work = Path(os.environ['VLOG_WORK']) / D['slug'] / 'seg'; mp4 = out / '쇼츠.mp4'; ref, _ = rn.sound(k, film, T, G, S, work); P = rn.draw.plan(k, film); srt = {l: out / f'쇼츠.{l}.srt' for l in rules.LANGS}; no = [20]
    X = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p', '-video_track_timescale', '30000']; C = ['-c:v', 'copy']; A = ['-c:a', 'aac', '-b:a', '256k']
    def t(why, args, item, files=None):
        f = mp4
        if args: f = d / 'tamper.mp4'; media.must(media.ff(['-v', 'error', '-i', mp4, *args, f]), why)
        Q = qc.inspect(k, film, T, G, P, f, files or srt, work, ref, None); hit = [r for r in Q.bad if r['item'] in item]; COUNT['block'] += bool(hit); ok(bool(hit), f'{no[0]:02d} {why} → ' + (f'{hit[0]["item"]}: {hit[0]["value"][:70]}' if hit else f'안 잡힘 {[r["item"] for r in Q.bad]}')); no[0] += 1
    t('소리가 40 ms 늦음', [*C, '-af', f'adelay=40:all=1,atrim=end_sample={T["final"] * 1600}', *A], ['클립 경계 소리 밀림'])
    t('소리가 0.3초 짧음', [*C, '-af', f'atrim=end={T["final"] / 30 - .3}', *A], ['영상·소리 길이'])
    t('소리가 조금씩 느려짐(0.3%)', [*C, '-af', f'asetrate=47856,aresample=48000,atrim=end_sample={T["final"] * 1600}', *A], ['누적 드리프트'])
    t('중간에 두 장 빠짐', ['-vf', "select='not(between(n,200,201))',setpts=N/30/TB,tpad=stop_mode=clone:stop=2", '-r', '30', *X, '-c:a', 'copy'], ['클립 경계 그림 밀림'])
    t('모서리에 워터마크', ['-vf', 'drawbox=x=760:y=1700:w=240:h=70:color=white@0.6:t=fill', *X, '-c:a', 'copy'], ['워터마크'])
    t('이음매가 튐', ['-vf', "negate=enable='gte(n,595)'", *X, '-c:a', 'copy'], ['루프 이음매 그림'])
    t('소리가 4 LU 큼', [*C, '-af', 'volume=4dB', *A], ['음량', '최대 피크'])
    b = dict(srt, en=d / 'late.srt'); b['en'].write_text(srt['en'].read_text('utf8').replace('00:00:09,300', '00:00:09,420'), 'utf8'); t('영어 SRT 한 줄이 120 ms 밀림', None, ['SRT 타임코드 밀림'], b)


# ───────────────────────── 7. 납품 ─────────────────────────
def deliver(S, d):
    print('7. 납품 흐름(가짜 Drive)'); import run_delivery as rd
    V = d / 'drive/공유'; to = V / '04_샘플_검수함/01_검수대기'; src = V / '채널/00_원본투입함/2026-10-17_설악산_감자전'; to.mkdir(parents=True); src.mkdir(parents=True); D = ex('shorts-loop'); C = lambda s, a, b, t: dict(source=s, **{'in': a, 'out': b}, speed=1, isDLog2=True, lut='auto', type=t, blurFaces=False); L0 = ex('longform-hike-food')['longform']; D['longform'] = dict(L0, clips=[C('하산길.mp4', 0, 4, 'hook'), C('들머리.mp4', 2, 7, 'outro')], captions=[L0['captions'][0]]); put(src, D); os.environ.update(VLOG_DRIVE=str(d / 'drive'), VLOG_LOCAL=str(d / 'auto.json')); rd.CONF = d / 'auto.json'
    for n in rd.wanted(D): shutil.copy2(S / n, src); before = {p.name: p.stat().st_size for p in src.iterdir()}; mute = open(os.devnull, 'w', encoding='utf8'); real = sys.stdout
    def go(*a):
        sys.stdout = mute
        try: return rd.main([*a])
        finally: sys.stdout = real
    shutil.rmtree(F / 'out' / D['slug'], ignore_errors=True); r1 = go(str(src), '--keep'); L = sorted(p.name for p in to.iterdir()); ok(r1 == 0 and L == ['2026-10-17_설악산_감자전_v1'] and {p.name for p in (to / L[0]).iterdir()} == {'롱폼.mp4', '쇼츠.mp4', '업로드문구.txt', '납품요약.md', *(f'{k}.{l}.srt' for k in ('롱폼', '쇼츠') for l in rules.LANGS)}, f'한 장으로 롱폼과 쇼츠를 함께: {L} 에 14개 파일 납품'); ok({p.name: p.stat().st_size for p in src.iterdir()} == before, 'Drive 원본은 그대로')
    r2 = go(str(src), '--keep'); ok(r2 == 0 and len(list(to.iterdir())) == 2, '다시 납품하면 _v2 로 새로 만들고 덮어쓰지 않음')
    D['shorts']['captions'][0]['text']['ko'] = '잊지 못할 추억'; put(src, D); r3 = go(str(src)); t = (F / 'out/불합격_고치기.txt').read_text('utf8'); ok(r3 == 1 and len(list(to.iterdir())) == 2 and '번째 줄' in t and t.startswith('네가 쓴'), '불합격이면 납품 0건, 고치기 글 저장'); (F / 'out/불합격_고치기.txt').unlink()
    o = F / 'out' / D['slug']; (o / '쇼츠.ko.srt').write_text('x')
    try: rd.upload(o, str(to)); ok(False, '합격 뒤 바뀐 파일을 올림')
    except rd.Stop: ok(len(list(to.iterdir())) == 2, '합격 뒤에 손댄 파일은 올리지 않음')
    shutil.rmtree(o); mute.close()


def main(keep=None):
    t0 = time.time(); tmp = Path(tempfile.mkdtemp(prefix='vlog-selftest-')); S = tmp / 'src'; S.mkdir(); lut = tmp / 'lut'; lut.mkdir(); off = F / 'luts' / color.REG['dlog2']['file']
    if off.is_file(): os.environ['VLOG_LUT_DIR'] = str(off.parent); cube = off; print('변환 LUT: DJI 공식 파일')
    else: cube = lut / off.name; K.test_cube(cube); os.environ.update(VLOG_LUT_DIR=str(lut), VLOG_TEST_LUT='1'); print('변환 LUT: 공식 파일이 없어 시험용 표를 쓴다')
    os.environ.update(VLOG_WORK=str(tmp / 'work'), VLOG_LOCAL=str(tmp / 'local.json'), VLOG_QUIET='1'); (tmp / 'local.json').write_text('{"photoMarkText": "SELF TEST"}'); print('인코더: ' + media.encoder()[0])
    try:
        texts(tmp); fuzz(tmp); material(S, cube); sources(S, tmp); correct(); flash(S, tmp / 'flash'); R = good(S, tmp); broken(S, tmp, R); deliver(S, tmp)
        if keep:
            k = Path(keep); k.mkdir(parents=True, exist_ok=True)
            for _, o, _ in R.values(): shutil.copytree(o, k / o.name, dirs_exist_ok=True)
    finally: shutil.rmtree(tmp, ignore_errors=True)
    print(f'\n{"통과" if not BAD else f"실패 {len(BAD)}건"} · 막아야 할 것 {COUNT["block"]}/27 차단 · {(time.time() - t0) / 60:.0f}분'); [print('  ✖', b) for b in BAD]; return 2 if BAD or COUNT['block'] != 27 else 0
