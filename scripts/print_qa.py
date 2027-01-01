#!/usr/bin/env python3
"""인쇄물 PDF 검사(R01~R06). 규칙 자료는 scripts/qa_rules/timeline_checks.json 의 print 한 곳이다.

쓰는 법  python3 scripts/print_qa.py 파일.pdf [파일.pdf ...]
         python3 scripts/print_qa.py --selftest
파일 이름에 print 나 bleed, 426x303 이 들어 있으면 인쇄판으로 보고 도련(R04)까지 본다. 필요한 것: pymupdf, numpy
"""
import json, os, re, sys

RULE = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'qa_rules', 'timeline_checks.json'), encoding='utf-8'))['print']
NUM = re.compile(r'(?<![\d,.])(\d{3,4})(?![\d,]|\.\d)')
COUNT = r'\s?(?:척|리그|leagues\b|부(?![터근])|여 ?명|명|개|점|년 (?:이어진|동안|가까이)|men\b|Japanese|Buddhist|warships)'


def bare_years(text):
    """BC/AD 가 붙지 않은 연도. 사람·배·권 수와 '몇 년 동안'은 뺀다"""
    out = []
    for m in NUM.finditer(text):
        a, b = text[:m.start()], text[m.end():]
        if re.search(r'(?:AD|BC)\s*(?:\d+\s?[~–-]\s?)?$', a) or re.match(r'(?:[–-]\d+)?\s*BC', b) or re.search(r'©\s*$', a):
            continue
        if re.match(COUNT, b) or (int(m[1]) < 1000 and re.search(r'(?:about|with|off)\s*$', a)):
            continue
        out.append(m[1])
    return out


def check(path):
    import numpy as np, pymupdf
    pg, bad, pt, name = pymupdf.open(path)[0], [], 72 / 25.4, os.path.basename(path)
    lines = [l['spans'] for b in pg.get_text('dict')['blocks'] for l in b.get('lines', [])]
    texts = [''.join(s['text'] for s in l).replace('\xa0', ' ') for l in lines]; full = re.sub(r'\s+', ' ', ' '.join(texts))
    years = [(y, t.strip()[:30]) for t in texts for y in bare_years(t)]
    # 줄 끝의 AD 와 다음 줄의 연도가 갈라진 것은 따로 알린다
    if years: bad.append('R01 BC/AD 없는 연도 %d건: %s' % (len(years), ', '.join(t for _, t in years[:5])))
    for key, words in RULE['spoiler']['words'].items():
        hit = [w for w in words if key in name and w in full]
        if hit: bad.append('R02 후대 이름·결말: ' + ', '.join(hit))
    ab = re.findall(r'\d\s?[KkMB]\b', full)
    if ab: bad.append('R03 숫자 축약: ' + ', '.join(ab))
    small = min((s['size'] for l in lines for s in l if s['text'].strip()), default=99)
    if small < RULE['min_pt']['value'] - .05: bad.append('R05 가장 작은 글자 %.1fpt' % small)
    if any(f[2] == 'Type3' for f in pg.get_fonts()): bad.append('R06 Type 3 글꼴')
    r = RULE['bleed']; tol = r['tolerance_mm'] * pt
    if re.search(r'print|bleed|426x303|crop', name, re.I):
        T, B = pg.trimbox, pg.bleedbox
        if abs(T.width - r['trim_mm'][0] * pt) > tol or abs(T.height - r['trim_mm'][1] * pt) > tol: bad.append('R04 재단 크기 %.1f×%.1fmm' % (T.width / pt, T.height / pt))
        if min(T.x0 - B.x0, T.y0 - B.y0, B.x1 - T.x1, B.y1 - T.y1) < r['bleed_mm'] * pt - tol: bad.append('R04 도련 %dmm 부족' % r['bleed_mm'])
        elif 'crop' not in name:
            p = pg.get_pixmap(dpi=200); a = np.frombuffer(p.samples, np.uint8).reshape(p.h, p.w, p.n)[:, :, :3].min(axis=2); n = int(r['bleed_mm'] / 25.4 * 200)
            w = sum(int((e > 200).sum()) for e in (a[:n], a[-n:], a[:, :n], a[:, -n:]))
            if w: bad.append('R04 도련 안 흰 화소 %d' % w)
    return bad


def main(argv):
    if '--selftest' in argv:
        e = RULE['era']; miss = [t for t in e['bad'] if not bare_years(t)] + [t for t in e['ok'] if bare_years(t)]
        print('🔴 예가 맞지 않음: %s' % miss if miss else '🟢 R01 예 %d개 통과' % (len(e['bad']) + len(e['ok']))); return bool(miss)
    fail = 0
    for f in argv:
        b = check(f); fail += bool(b); print(('🔴 ' if b else '🟢 ') + os.path.basename(f)); [print('      ' + x) for x in b]
    print('인쇄물 검사: %d개 중 %d개 불합격' % (len(argv), fail)); return bool(fail)


if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    sys.exit(main(sys.argv[1:]))
