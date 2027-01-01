#!/usr/bin/env python3
"""저장소에 든 three.js 사본과 버전을 센다. 목표는 assets/usan-world/vendor/three-r188/ 한 벌(docs/USAN_WORLD_SPEC.md 3장)
  python3 scripts/three_census.py           표로 보기
  python3 scripts/three_census.py --check   r188 이 아닌 사본이 늘었거나 코어의 three 가 r188 이 아니면 종료 코드 1"""
import os, re, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CORE, WANT = 'assets/usan-world/vendor/three-r188/', '188'
# 2027-01-01 에 남아 있던 옛 사본의 수. 한 편을 코어로 옮길 때마다 줄인다. 늘리지 않는다
OLD_MAX = 15


def revision(s):
    """압축본은 REVISION 을 짧은 변수로 바꾸므로 그 변수의 값을 찾아간다"""
    m = re.search(r'revision:\s*([A-Za-z_$][\w$]*|["`\']\d+\w*["`\'])', s)
    if not m: return None
    t = m.group(1)
    if t[0] in '"`\'': return t.strip('"`\'')
    q = re.search(r'(?<![\w$])' + re.escape(t) + r'\s*=\s*["`\'](\d+\w*)["`\']', s)
    return q.group(1) if q else None


def scan():
    out = []
    for d, ds, fs in os.walk(ROOT):
        ds[:] = [x for x in ds if x not in ('.git', '_backup', 'node_modules', 'qa_out')]
        for f in fs:
            if not f.endswith(('.js', '.mjs', '.html')): continue
            p = os.path.join(d, f)
            if os.path.getsize(p) < 200000: continue
            s = open(p, encoding='utf-8', errors='ignore').read()
            r = '__THREE__' in s and revision(s)
            if r: out.append((os.path.relpath(p, ROOT).replace(os.sep, '/'), r, len(s)))
    return sorted(out, key=lambda x: (x[1], x[0]))


def main():
    L = scan(); core = [x for x in L if x[0].startswith(CORE)]; rest = [x for x in L if not x[0].startswith(CORE)]
    old = [x for x in rest if x[1] != WANT]
    for p, r, n in L: print('r%-4s %6.1f MB  %s%s' % (r, n / 1e6, p, '   ← 코어 공용' if p.startswith(CORE) else ''))
    print('코어 공용 %s · 파일 안 사본 %d개(r188 %d · 옛 버전 %d)' % ('r' + core[0][1] if core else '없음', len(rest), len(rest) - len(old), len(old)))
    bad = []
    if not core or any(x[1] != WANT for x in core): bad.append('코어의 three.js 가 r188 이 아님')
    if len(old) > OLD_MAX: bad.append('옛 버전 사본이 %d개로 늘어남(%d개 이하여야 함)' % (len(old), OLD_MAX))
    for b in bad: print('위반: ' + b)
    sys.exit(1 if bad and '--check' in sys.argv else 0)


if __name__ == '__main__': main()
