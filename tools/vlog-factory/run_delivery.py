#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""집 PC 원클릭: Drive 원본 폴더 → 내 PC 로 복사 → edit.json 검사 → 렌더 → 완성본 검수 → Drive 검수대기 폴더 → 알림

  run_delivery.bat                       edit.json 이 들어 있는 원본 폴더를 골라 실행
  run_delivery.bat "원본 폴더"            그 폴더로 바로 실행(폴더를 bat 위에 끌어다 놓아도 된다)
  run_delivery.bat --check               준비 상태 확인(ffmpeg · 그래픽카드 · 글꼴 · LUT · Drive)
  run_delivery.bat --list "원본 폴더"     금강에게 줄 원본 목록을 만든다

  --edit 파일    다른 곳에 있는 edit.json 을 쓴다
  --no-upload    만들기만 하고 올리지 않는다
  --keep         내 PC 의 작업 파일을 지우지 않는다
  --yes          묻지 않고 가장 최근 폴더로 실행(예약 작업용)

Drive 의 원본은 읽기만 한다. 납품 폴더에는 새 폴더(이름_v1, _v2 …)를 만들 뿐 덮어쓰거나 지우지 않는다.
종료 코드: 0 납품함 · 1 edit.json 이나 원본에 고칠 곳이 있음 · 2 공장 쪽 문제"""
import argparse, json, os, shutil, string, subprocess, sys, time
from pathlib import Path

import build_vlog as bv

HERE = bv.HERE
CONF = Path(os.environ.get('VLOG_LOCAL', HERE / 'delivery.local.json'))
TAIL = ('04_샘플_검수함', '01_검수대기')
INBOX, LUTS = '00_원본투입함', '오즈모_포켓4P_LUT'


class Stop(Exception): pass


# ───────────────────────── 1. 설정과 Drive 찾기 ─────────────────────────
def conf(): return bv.local()
def save(c): CONF.write_text(json.dumps(c, ensure_ascii=False, indent=1) + '\n', 'utf8')


def roots():
    """Drive 데스크톱 앱이 붙여 둔 자리"""
    o = [Path(os.environ['VLOG_DRIVE'])] if os.environ.get('VLOG_DRIVE') else []
    if os.name == 'nt' and not o:
        for d in string.ascii_uppercase[2:]:
            for n in ('내 드라이브', 'My Drive', '.shortcut-targets-by-id'): o.append(Path(f'{d}:/') / n)
        o += [Path.home() / 'Google Drive', Path.home() / '내 드라이브', Path.home() / 'My Drive']
    return [p for p in o if p.is_dir()]


def locate(c):
    """납품 폴더 · 원본투입함 · LUT 폴더를 얕게(네 단계) 찾아 delivery.local.json 에 적어 둔다"""
    if c.get('deliverTo') and (is_rclone(c['deliverTo']) or Path(c['deliverTo']).is_dir()): return c
    found = {}
    def walk(d, k):
        try: L = [x for x in d.iterdir() if x.is_dir()]
        except OSError: return
        for x in L:
            if x.name == TAIL[0] and (x / TAIL[1]).is_dir(): found.setdefault('deliverTo', str(x / TAIL[1]))
            elif x.name == INBOX: found.setdefault('sourceRoot', str(x))
            elif x.name == LUTS: found.setdefault('lutDir', str(x))
            elif k: walk(x, k - 1)
    print('Drive 폴더를 찾는 중(처음 한 번)'); [walk(r, 3) for r in roots()]
    new = {**found, **{k: v for k, v in c.items() if v and not (k == 'deliverTo' and not Path(v).is_dir())}}
    if new != c: save(new)
    return new


def is_rclone(p): return str(p).startswith('rclone:')
def rc(*a):
    r = subprocess.run(['rclone', *a], stdout=subprocess.PIPE, stderr=subprocess.PIPE, stdin=subprocess.DEVNULL)
    if r.returncode: raise Stop('rclone 이 멈췄습니다: ' + r.stderr.decode('utf8', 'replace').strip()[-300:])
    return r.stdout.decode('utf8', 'replace')


def luts(c):
    """공식 LUT 를 지문까지 확인해 luts 폴더로 베껴 온다"""
    from engine import color
    d = Path(c.get('lutDir') or '/nonexistent'); n = 0
    for k, e in color.REG.items():
        if k == '_' or (HERE / 'luts' / e['file']).is_file(): continue
        p = d / e['file']
        if p.is_file() and color.sha(p) == e['sha256']: shutil.copyfile(p, HERE / 'luts' / e['file']); n += 1
    return n


# ───────────────────────── 2. 원본 고르고 내려받기 ─────────────────────────
def choose(c, yes):
    r = Path(c.get('sourceRoot') or '/nonexistent')
    L = sorted([p for p in r.iterdir() if (p / 'edit.json').is_file()], key=lambda p: -(p / 'edit.json').stat().st_mtime) if r.is_dir() else []
    if not L: raise Stop('edit.json 이 든 원본 폴더를 찾지 못했습니다. 원본 폴더를 run_delivery.bat 위에 끌어다 놓거나 delivery.local.json 의 "sourceRoot" 를 적으세요')
    if yes: return L[0]
    print('\n어느 폴더로 만들까요?'); [print(f'  {i}. {p.name}') for i, p in enumerate(L[:9], 1)]
    try: n = input('번호(그냥 Enter 는 1): ').strip() or '1'
    except EOFError: n = '1'
    if not n.isdigit() or not 1 <= int(n) <= min(9, len(L)): raise Stop('번호를 다시 고르세요')
    return L[int(n) - 1]


def wanted(D): return sorted({c['source'] for k in ('longform', 'shorts') if k in D for c in D[k]['clips']} | {D[k]['audio']['bgm'] for k in ('longform', 'shorts') if k in D} - {'none'})


def fetch(src, D, into):
    """edit.json 에 적힌 파일만 내 PC 로 가져온다. 크기가 같으면 다시 받지 않는다. 못 찾은 파일은 다음 검사가 줄 번호로 알린다"""
    from engine import render
    into.mkdir(parents=True, exist_ok=True); idx = render.index(src); L = []
    for n in wanted(D):
        p, same = render.find(n, idx); L += [p] if p else same
    need = sum(p.stat().st_size for p in L); sec = sum((c['out'] - c['in']) / c['speed'] for k in ('longform', 'shorts') if k in D for c in D[k]['clips']); room = shutil.disk_usage(into).free
    if room < need + sec * 14e6 + 2e9: raise Stop(f'디스크가 모자랍니다: {(need + sec * 14e6 + 2e9) / 1e9:.0f} GB 가 필요한데 {room / 1e9:.0f} GB 남았습니다')
    for p in L:
        q = into / p.relative_to(src); s = p.stat()
        if q.is_file() and q.stat().st_size == s.st_size and int(q.stat().st_mtime) == int(s.st_mtime): continue
        q.parent.mkdir(parents=True, exist_ok=True); t = q.with_name(q.name + '.part'); print(f'  받는 중  {p.name}  {s.st_size / 1e6:,.0f} MB')
        try: shutil.copyfile(p, t)
        except OSError as e: raise Stop(f'{p.name} 을(를) 받지 못했습니다. Drive 앱이 켜져 있고 인터넷이 되는지 확인하세요({e.strerror or e})')
        if t.stat().st_size != s.st_size: raise Stop(f'{p.name} 이(가) 다 받아지지 않았습니다. 다시 실행하세요')
        t.replace(q); os.utime(q, (s.st_mtime, s.st_mtime))
    return len(L), need


# ───────────────────────── 3. 올리기 ─────────────────────────
def upload(out, to):
    """합격 표시의 지문과 똑같은 파일만 올린다. 납품요약.md 는 맨 끝에 올려, 이 파일이 있으면 다 올라온 것이다"""
    M = json.loads((out / '합격.json').read_text('utf8')); files = sorted(M['files'], key=lambda n: n == '납품요약.md'); bad = [n for n in files if not (out / n).is_file() or bv.sha(out / n) != M['files'][n]]
    if bad: raise Stop('검수에 합격한 뒤 파일이 바뀌었습니다: ' + ', '.join(bad) + ' — 다시 실행하세요')
    if is_rclone(to):
        to = to[7:].rstrip('/'); have = {x.strip('/\n') for x in rc('lsf', '--dirs-only', to).splitlines()}; name = version(M['slug'], have)
        for n in files: rc('copyto', str(out / n), f'{to}/{name}/{n}')
        rc('check', str(out), f'{to}/{name}', '--one-way', '--exclude', '합격.json'); return name, True
    to = Path(to)
    if not to.is_dir(): raise Stop(f'납품 폴더가 없습니다: {to}')
    for _ in range(50):
        name = version(M['slug'], {p.name for p in to.iterdir()})
        try: (to / name).mkdir(); break
        except FileExistsError: continue
    for n in files:
        t = to / name / n
        try: shutil.copyfile(out / n, t); same = bv.sha(t) == M['files'][n]
        except OSError as e: raise Stop(f'올리다 멈췄습니다({e.strerror or e}). 납품 폴더의 {name} 은 덜 올라간 것이니 쓰지 마세요')
        if not same: raise Stop(f'올린 {n} 이(가) 원본과 다릅니다. 납품 폴더의 {name} 은 쓰지 마세요')
    return name, False


def version(slug, have): n = 1; return next(f'{slug}_v{i}' for i in range(n, 10000) if f'{slug}_v{i}' not in have)


def notify(title, text):
    print(f'\a\n[{title}] {text}')
    if os.name != 'nt' or os.environ.get('VLOG_QUIET'): return
    ps = "Add-Type -AssemblyName System.Windows.Forms,System.Drawing;$n=New-Object System.Windows.Forms.NotifyIcon;$n.Icon=[System.Drawing.SystemIcons]::Information;$n.Visible=$true;$n.ShowBalloonTip(10000,$env:VLOG_T,$env:VLOG_M,'Info');Start-Sleep 8;$n.Dispose()"
    try: subprocess.Popen(['powershell', '-NoProfile', '-WindowStyle', 'Hidden', '-Command', ps], env={**os.environ, 'VLOG_T': title, 'VLOG_M': text}, creationflags=0x08000000)
    except OSError: pass


# ───────────────────────── 4. 준비 상태 ─────────────────────────
def doctor(c):
    from engine import color, draw, faces, media
    bad = 0
    def row(ok, name, v, fix='', hard=True):
        nonlocal bad
        print(f'  {"✔" if ok else "✖" if hard else "⚠"} {name}: {v}' + (f'\n      → {fix}' if not ok and fix else '')); bad += not ok and hard
    row(sys.version_info >= (3, 9), '파이썬', sys.version.split()[0], '3.9 이상을 설치하세요')
    try: row(True, 'ffmpeg', media.run([media.tool('ffmpeg'), '-version']).out.split('\n')[0][:60]); media.tool('ffprobe')
    except media.Factory as e: row(False, 'ffmpeg', str(e))
    else: ok = media.nvenc(); row(ok, '그래픽카드 인코더', 'h264_nvenc 로 굽습니다' if ok else f'못 씀 — {media.encoder()[1]}', 'CPU 로 구우니 납품에는 지장이 없고 느릴 뿐입니다. README.md 의 "그래픽카드" 를 보세요', False)
    for l in ('ko', 'zh-CN'):
        try: row(True, f'화면 글꼴({l})', draw.font_file(l)[0].name)
        except media.Factory as e: row(False, f'화면 글꼴({l})', str(e))
    try: faces.Finder(640, 360); row(True, '얼굴 찾기', '준비됨')
    except Exception as e: row(False, '얼굴 찾기', str(e)[:200])
    n = luts(c)
    for k in ('dlog2', 'dlog'):
        try: row(True, f'공식 LUT({k})', color.find_lut(k).name)
        except media.Factory as e: row(False, f'공식 LUT({k})', str(e), hard=k == 'dlog2')
    to = c.get('deliverTo', ''); row(bool(to) and (is_rclone(to) or Path(to).is_dir()), '납품 폴더', to or '못 찾음', 'Google Drive 데스크톱 앱을 켜고 로그인한 뒤 다시 하거나, delivery.local.json 에 "deliverTo" 를 적으세요'); row(Path(c.get('sourceRoot') or '/nonexistent').is_dir(), '원본투입함', c.get('sourceRoot') or '못 찾음', '폴더를 끌어다 놓는 방식은 이 항목 없이도 됩니다', False)
    f = shutil.disk_usage(HERE).free / 1e9; row(f > 20, '남은 디스크', f'{f:.0f} GB', '20 GB 넘게 비우세요', False); print('\n준비 끝' if not bad else f'\n고칠 것 {bad}가지'); return 2 if bad else 0


def main(argv=None):
    bv.utf8(); P = argparse.ArgumentParser(formatter_class=argparse.RawDescriptionHelpFormatter, description=__doc__); P.add_argument('folder', nargs='?'); P.add_argument('--edit'); P.add_argument('--check', action='store_true'); P.add_argument('--list', action='store_true'); P.add_argument('--no-upload', action='store_true'); P.add_argument('--keep', action='store_true'); P.add_argument('--yes', action='store_true'); a = P.parse_args(argv)
    try: from engine.media import Factory
    except ImportError as e: print(f'✖ 공장 쪽 문제: 파이썬 꾸러미가 없습니다({e.name}) — run_delivery.bat 으로 실행하세요'); return 2
    lock, t0, fail = None, time.time(), HERE / 'out' / '불합격_고치기.txt'
    try:
        c = locate(conf())
        if a.check: return doctor(c)
        src = Path(a.folder.strip('"')) if a.folder else choose(c, a.yes)
        if not src.is_dir(): raise Stop(f'폴더가 없습니다: {src}')
        if a.list: t = bv.inventory(src); print(t); p = HERE / 'out' / f'원본목록_{src.name}.md'; p.parent.mkdir(exist_ok=True); p.write_text(t, 'utf8'); print(f'저장: {p}'); return 0
        edit = Path(a.edit) if a.edit else src / 'edit.json'
        if not a.no_upload and not c.get('deliverTo'): raise Stop('납품 폴더를 찾지 못했습니다. Google Drive 앱을 켜거나 delivery.local.json 에 "deliverTo" 를 적으세요. 올리지 않고 만들기만 하려면 --no-upload')
        W = Path(os.environ.get('VLOG_WORK', HERE / 'work')); W.mkdir(parents=True, exist_ok=True); lk = W / '.lock'
        if lk.is_file() and time.time() - lk.stat().st_mtime > 12 * 3600: lk.unlink()
        try: os.close(os.open(lk, os.O_CREAT | os.O_EXCL)); lock = lk
        except FileExistsError: raise Stop('다른 납품이 돌고 있습니다. 끝난 뒤 다시 하세요(돌고 있지 않다면 work/.lock 파일을 지우세요)')
        fail.unlink(missing_ok=True); print(f'\n1/5 글과 시간 검사  {edit.name}'); D, R, T = bv.load(edit)
        if R.errors: raise bv.Rejected(bv.show(edit.name, R))                       # 몇 GB 를 받기 전에 먼저 거른다
        job = W / D['slug']; print('2/5 원본 가져오기'); n, size = fetch(src, D, job / 'src'); shutil.copyfile(edit, job / 'src/edit.json'); luts(c); print(f'  {n}개 · {size / 1e6:,.0f} MB'); print('3/5 검사하고 굽기 · 4/5 완성본 실측'); out, R, done = bv.render(job / 'src/edit.json', job / 'src'); print(bv.notes(R), end='')
        if a.no_upload: notify('완성', f'{out.name} 을(를) 만들었습니다(올리지 않음): {out}'); return 0
        print('5/5 납품 폴더에 올리기'); name, sure = upload(out, c['deliverTo'])
        if not a.keep: shutil.rmtree(job, ignore_errors=True)
        notify('납품 완료', f'{name} · {(time.time() - t0) / 60:.0f}분 걸림 · 알림 {len(R.notes)}건' + ('' if sure else '. Drive 앱이 동기화를 마칠 때까지 PC 를 끄지 마세요')); return 0
    except bv.Rejected as e:
        fail.parent.mkdir(exist_ok=True); fail.write_text(bv.REDO + str(e) + '\n', 'utf8'); print('\n' + str(e)); notify('불합격', f'납품하지 않았습니다. {fail.name} 의 글을 그대로 복사해 금강에게 주세요'); return 1
    except (Stop, Factory) as e: s = str(e); print('\n' + (s if s.startswith('✖') else '✖ ' + s)); notify('멈춤', '납품하지 않았습니다. 창에 나온 까닭을 보세요'); return 2
    except OSError as e: print(f'\n✖ 파일을 읽거나 쓰지 못했습니다. 결과 영상이 재생 중이면 닫고, Drive 앱이 켜져 있는지 보고 다시 하세요({e})'); notify('멈춤', '납품하지 않았습니다. 창에 나온 까닭을 보세요'); return 2
    finally:
        if lock: lock.unlink(missing_ok=True)


if __name__ == '__main__': sys.exit(main())
