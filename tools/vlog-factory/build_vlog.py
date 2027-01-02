#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""vlog-factory — edit.json 한 장으로 브이로그 롱폼과 쇼츠를 만든다

  python build_vlog.py --validate edit.json --src 원본폴더     검사만. 틀린 줄과 고치는 법을 한국어로 알려 준다
  python build_vlog.py --render   edit.json --src 원본폴더     검사 → 자동 보정 → 렌더 → 완성본 실측 검수 → out/<이름>/
  python build_vlog.py --inventory 원본폴더                    금강에게 줄 원본 목록(파일 이름, 길이, 방향)
  python build_vlog.py --check-mosaic 결과.mp4 --original 원본.mp4    다른 프로그램으로 한 모자이크도 검수(놓침, 엉뚱한 자리, 못 따라감)
  python build_vlog.py --self-test                             일부러 틀린 것이 막히는지, 정상 롱폼과 쇼츠가 실제로 구워지는지

  --src 폴더    원본이 있는 곳(기본: edit.json 이 있는 폴더)
  --out 폴더    결과를 넣을 곳(기본: 이 폴더의 out/<이름>)
  --no-media    원본 없이 글과 시간만 검사

종료 코드: 0 통과 · 1 edit.json 이나 원본에 고칠 곳이 있음 · 2 공장 쪽 문제(ffmpeg · LUT · 글꼴 없음, 완성본 검수 불합격)"""
import argparse, hashlib, json, os, re, shutil, sys, time
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from engine.jsonline import FILM, Bad, Report, check_schema, parse, where_ko          # noqa: E402

MAX = 3_000_000
REDO = '''네가 쓴 edit.json 이 검사에서 떨어졌다. 아래에 적힌 곳만 고치고 나머지는 그대로 두어 JSON 전체를 다시 답한다. 첫 글자는 { , 마지막 글자는 } 이고 설명은 쓰지 않는다.
[검사 결과]
'''


def utf8():
    for s in (sys.stdout, sys.stderr):
        try: s.reconfigure(encoding='utf-8', errors='replace')
        except Exception: pass


def local():
    p = Path(os.environ.get('VLOG_LOCAL', HERE / 'delivery.local.json')); return json.loads(p.read_text('utf-8-sig')) if p.is_file() else {}


def load(path):
    """글로만 하는 검사. 반환: (내용, Report, {갈래: 편집선})"""
    from engine import rules
    p, R = Path(path), Report({}); stop = lambda what, fix, line=0: (R.errors.append(dict(line=line, path=(), what=what, fix=fix, code='json')), (None, R, {}))[1]
    if not p.is_file(): return stop(f'파일이 없습니다: {p.name}', '파일 이름과 폴더를 확인하세요')
    raw = p.read_bytes()
    if len(raw) > MAX: return stop(f'파일이 너무 큽니다({len(raw):,} 바이트)', 'edit.json 이 맞는지 확인하세요')
    try: t = raw.decode('utf-8-sig')
    except UnicodeDecodeError: return stop('글자 형식이 UTF-8 이 아닙니다', '메모장의 다른 이름으로 저장에서 인코딩을 UTF-8 로 고르세요')
    if not t.strip(): return stop('파일이 비어 있습니다', 'edit.json 내용을 넣으세요', 1)
    try: D, where = parse(t)
    except Bad as e: return stop(e.what, e.fix, e.line)
    S = json.loads((HERE / 'edit.schema.json').read_text('utf8')); R.where = where; check_schema(D, S, S, (), R); T = {}
    if not any(k in D for k in FILM): R.add((), 'longform 과 shorts 가 모두 없습니다', '둘 가운데 하나는 채우세요', 'missing')
    hard = ('unknown', 'missing', 'type', 'items', 'range', 'enum')
    for k in FILM:
        f = D.get(k)
        if not isinstance(f, dict): continue
        rules.check_texts(k, f, R)                                     # 다른 칸이 틀려도 글은 한 번에 함께 본다
        if not any(e['path'][:1] == (k,) and e['code'] in hard for e in R.errors): T[k] = rules.check_film(k, f, R); rules.check_time(k, f, T[k], R)
    return D, R, T


def check(path, src=None, media=True):
    D, R, T = load(path); M = {}
    if media and D and isinstance(D, dict):
        from engine import render
        L = local()
        for k in FILM:
            if T.get(k): M[k] = render.check_media(k, D[k], Path(src or Path(path).parent), R, L)
    return D, R, T, M


def show(name, R, head='불합격'):
    E = sorted(R.errors, key=lambda e: (e['line'], str(e['path']))); o = [f'✖ {head}: {name} — 고칠 곳 {len(E)}군데', '']
    for k, e in enumerate(E, 1): o += [f'{k}. {e["line"]}번째 줄 · {where_ko(e["path"])}' if e['line'] else f'{k}. {where_ko(e["path"])}', f'   문제: {e["what"]}', f'   고치기: {e["fix"]}', '']
    return '\n'.join(o + ['모두 고치기 전에는 렌더하지도 납품하지도 않습니다.'])


def notes(R): return ''.join(f'  ⚠ {n["line"]}번째 줄 · {n["what"]}' + (f' → {n["fix"]}' if n['fix'] else '') + '\n' for n in sorted(R.notes, key=lambda n: n['line']))


def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()


class Rejected(Exception): pass


def render(path, src=None, out=None, say=print):
    """합격하면 결과 폴더를 돌려준다. 불합격이면 Rejected, 공장 문제면 Factory. 어느 쪽이든 결과 폴더는 비어 있다"""
    from engine import media, outputs, qc, render as rn
    src = Path(src or Path(path).parent).resolve(); D, R, T, M = check(path, src)
    name = D['slug'] if isinstance(D, dict) and isinstance(D.get('slug'), str) and re.fullmatch(r'[\w가-힣-]+', D['slug']) else 'edit'; out = Path(out) if out else HERE / 'out' / name
    if out.exists():                                                   # 지난 결과가 이번 것으로 보이지 않게 먼저 비운다
        if any(out.iterdir()) and not (out / '합격.json').is_file() and not (out / '.vlog').is_file(): raise media.Factory(f'결과 폴더에 다른 파일이 있어 지우지 않았습니다: {out.name} — --out 으로 빈 폴더를 고르세요')
        shutil.rmtree(out)
    if R.errors: raise Rejected(show(Path(path).name, R))
    work = Path(os.environ.get('VLOG_WORK', HERE / 'work')) / name / 'seg'; work.mkdir(parents=True, exist_ok=True); L = local(); enc, why = media.encoder(); say(f'  인코더  {enc}' + (f' — {why}' if why else ''))
    done = {}
    for k in M:
        f, G = D[k], []
        for i, it in enumerate(M[k]):
            t = time.time(); I = rn.segment(k, i, f, it, src, work, L); G.append(I); say(f'  {FILM[k]} {i + 1}/{len(M[k])}  {f["clips"][i]["source"]}  {I["frames"] / 30:.1f}초 → {time.time() - t:.0f}초 걸림' + (f' · 자동 보정 {I["fixed"]}' if I['fixed'] else '') + (f' · 얼굴 {I["faces"]}장 가림' if I['faces'] else ''))
        rn.check_segments(k, f, G, R, work); done[k] = dict(G=G)
    if R.errors:
        bad = HERE / 'out' / '불합격_모자이크검수.jpg'; bad.unlink(missing_ok=True)
        if any(e['code'] in ('face', 'stray', 'skip') for e in R.errors): bad.parent.mkdir(exist_ok=True); outputs.write_sheet(D, done, {k: work for k in done}, bad.parent); (bad.parent / '모자이크검수.jpg').replace(bad) if (bad.parent / '모자이크검수.jpg').is_file() else None
        raise Rejected(show(Path(path).name, R, '원본 검사 불합격'))
    tmp = work.parent / 'new'; shutil.rmtree(tmp, ignore_errors=True); tmp.mkdir(); bad = []
    for k, x in done.items():
        f, t = D[k], time.time(); mix, x['gain'] = rn.sound(k, f, T[k], x['G'], src, work); rn.master(mix, work, 'a.m4a'); P = rn.picture(k, f, T[k], x['G'], work, 'v.mp4'); mp4 = tmp / f'{FILM[k]}.mp4'; rn.mux(work, 'v.mp4', 'a.m4a', mp4.resolve())
        srt = outputs.write_srt(k, f, tmp); x['Q'] = qc.inspect(k, f, T[k], x['G'], P, mp4, srt, work, mix, R); bad += [(FILM[k], r) for r in x['Q'].bad]; say(f'  {FILM[k]} 완성본  {T[k]["final"] / 30:.1f}초 → {time.time() - t:.0f}초 걸림 · 실측 {len(x["Q"].rows) - len(x["Q"].bad)}/{len(x["Q"].rows)} 통과')
    for n in ('v.mp4', 'a.m4a', 'pipe.log', 'list.txt', 'badge.png'): (work / n).unlink(missing_ok=True)
    if bad:
        s = '✖ 완성본 검수 불합격 — 납품하지 않습니다\n\n' + '\n'.join(f'- {n} · {r["item"]}: {r["value"]} (기준 {r["rule"]})' + (f'\n  고치기: {r["fix"]}' if r['fix'] else '') for n, r in bad)
        if R.errors: raise Rejected(show(Path(path).name, R, '완성본 검수 불합격') + '\n\n' + s)
        raise media.Factory(s)
    outputs.write_copy(D, tmp); outputs.write_sheet(D, done, {k: work for k in done}, tmp); files = [p.name for p in sorted(tmp.iterdir())] + ['납품요약.md']; outputs.write_summary(D, done, sorted(R.notes, key=lambda n: n['line']), enc, tmp, files)
    (tmp / '합격.json').write_text(json.dumps(dict(slug=D['slug'], edit=sha(path), files={n: sha(tmp / n) for n in files}), ensure_ascii=False, indent=1), 'utf8'); out.parent.mkdir(parents=True, exist_ok=True); shutil.move(str(tmp), str(out)); return out, R, done


def inventory(src):
    from engine import media, outputs, rules
    src, rows = Path(src), []
    for p in sorted(src.rglob('*')):
        if p.suffix.lower() not in rules.PHOTO + rules.VIDEO or any(x.startswith('.') for x in p.relative_to(src).parts): continue
        m = media.probe(p); n = p.relative_to(src).as_posix()
        if not m: rows.append([n, '-', '-', '-', '-', '-', '-', '못 씀(끊긴 파일)']); continue
        tall = m['h'] > m['w']; rows.append([n, '사진' if m['photo'] else f'{m["dur"]:.2f}', '세로' if tall else '가로', f'{m["w"]}×{m["h"]}', '-' if m['photo'] else f'{m["fps"]:.0f}', m['bits'], '있음' if m['audio'] else '없음', '롱폼' if m['photo'] else '쇼츠' if tall else '롱폼'])
    return outputs.inventory(rows)


def check_mosaic(result, original, say=print):
    """다른 프로그램으로 모자이크한 영상도 검수한다. 두 영상은 같은 편집에 모자이크만 다르고 장 수가 같아야 한다"""
    from engine import faces, media, render as rn
    a, b = Path(original).resolve(), Path(result).resolve(); m = {p: media.probe(p) for p in (a, b)}
    for p in (a, b):
        if not m[p] or m[p]['photo']: raise media.Factory(f'영상을 읽을 수 없습니다: {p.name}')
    w, h = rn.small(m[a]['w'], m[a]['h']); fps = m[b]['fps'] or 30
    if abs(m[a]['w'] / m[a]['h'] - m[b]['w'] / m[b]['h']) > .01 or abs(m[a]['dur'] - m[b]['dur']) > 2 / fps or abs(m[a]['fps'] - m[b]['fps']) > .05: raise media.Factory('두 영상의 길이·비율·장 수가 달라 견줄 수 없습니다. 모자이크만 다른 같은 편집본을 넣으세요')
    A = faces.audit(zip(rn.raw_frames(a, w, h), rn.raw_frames(b, w, h)), w, h, cover=.7); when = lambda L: ', '.join(f'{x / fps:.1f}~{(y + 1) / fps:.1f}초' for x, y in L[:12]); ok = not A['miss'] and not A['stray']
    say(('✔ 모자이크 합격' if ok else '✖ 모자이크 불합격') + f': {b.name} — 얼굴 안쪽 덮음 {A["cover"] * 100:.0f}% · 얼굴 밖 {A["spill"] * 100:.0f}%')
    if A['miss']: say(f'   가리지 못한 얼굴: {when(A["miss"])}')
    if A['stray']: say(f'   얼굴이 아닌 자리를 가렸거나 얼굴을 따라가지 못함: {when(A["stray"])}')
    return ok, A


def main(argv=None):
    utf8(); P = argparse.ArgumentParser(description='edit.json 한 장으로 브이로그를 만드는 공장', formatter_class=argparse.RawDescriptionHelpFormatter, epilog=__doc__); g = P.add_mutually_exclusive_group(required=True)
    g.add_argument('--validate', metavar='edit.json'); g.add_argument('--render', metavar='edit.json'); g.add_argument('--inventory', metavar='원본폴더'); g.add_argument('--check-mosaic', metavar='모자이크한영상'); g.add_argument('--self-test', action='store_true'); P.add_argument('--original', help='--check-mosaic 과 견줄, 모자이크 전 영상'); P.add_argument('--src'); P.add_argument('--out'); P.add_argument('--no-media', action='store_true'); P.add_argument('--keep', help='--self-test 의 결과를 남길 폴더'); a = P.parse_args(argv)
    try:
        from engine.media import Factory
    except ImportError as e: print(f'✖ 공장 쪽 문제: 파이썬 꾸러미가 없습니다({e.name}) — pip install -r requirements.txt'); return 2
    try:
        if a.self_test: sys.path.insert(0, str(HERE / 'tests')); import selftest; return selftest.main(a.keep)
        if a.check_mosaic:
            if not a.original: print('✖ --original 에 모자이크 전 영상을 적으세요'); return 2
            return 0 if check_mosaic(a.check_mosaic, a.original)[0] else 1
        if a.inventory: print(inventory(a.inventory)); return 0
        if a.validate:
            D, R, T, M = check(a.validate, a.src, not a.no_media)
            if R.errors: print(show(Path(a.validate).name, R)); print(notes(R), end=''); return 1
            print(f'✔ 합격: {Path(a.validate).name} — ' + ' · '.join(f'{FILM[k]} {T[k]["final"] / 30:.1f}초 · 클립 {len(D[k]["clips"])}개 · 자막 {len(D[k]["captions"])}개 × 5개국어' for k in T) + (' (원본은 확인하지 않음)' if a.no_media else '')); print(notes(R), end=''); return 0
        out, R, done = render(a.render, a.src, a.out); print(f'✔ 합격: {out}'); print(notes(R), end=''); return 0
    except Rejected as e: print(e); return 1
    except Factory as e: print(str(e) if str(e).startswith('✖') else '✖ 공장 쪽 문제: ' + str(e)); return 2
    except ImportError as e: print(f'✖ 공장 쪽 문제: 파이썬 꾸러미가 없습니다({e.name}) — pip install -r requirements.txt'); return 2
    except OSError as e: print(f'✖ 공장 쪽 문제: 파일을 읽거나 쓰지 못했습니다. 결과 폴더의 영상이 재생 중이면 닫고 다시 하세요({e})'); return 2


if __name__ == '__main__': sys.exit(main())
