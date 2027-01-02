#!/usr/bin/env python3
"""좌표 메타 검사. 저장소 맨 위에서: python3 one-earth/tools/check_items.py [--selftest]   어긋나면 1 로 끝난다
스키마(필수 여덟 칸), 겹친 id, 나라와 좌표가 맞는지, 5개국어 빈칸과 언어 섞임, 여는 작품과 3D 장면이 저장소에 있는지, 전투의 갈래, 원본과 같은지를 본다"""
import json, os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = os.path.join(ROOT, 'one-earth/data'); LANG = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
rd = lambda f: json.load(open(os.path.join(D, f), encoding='utf-8')); SC = rd('schema.json'); P = SC['properties']; KIND = {'string': str, 'number': (int, float), 'integer': int, 'array': list}
def one(i):
    bad = ['필수 칸 없음: ' + k for k in SC['required'] if k not in i] + ['모르는 칸: ' + k for k in i if k not in P]
    for k, v in i.items():
        r = P.get(k, {})
        if 'type' in r and (not isinstance(v, KIND[r['type']]) or isinstance(v, bool)): bad.append('%s 형식' % k); continue
        if 'enum' in r and v not in r['enum'] or 'const' in r and v != r['const'] or 'pattern' in r and not re.search(r['pattern'], v) or 'minimum' in r and v < r['minimum'] or 'maximum' in r and v > r['maximum'] or 'not' in r and v == r['not']['const']: bad.append('%s 값: %r' % (k, v))
    if i.get('fiction') and (i.get('category') != 'literature' or i.get('certainty') != 'inferred'): bad.append('fiction 은 문학이면서 inferred 인 항목에만 쓴다')
    if (i.get('category') == 'battle') != ('subCategory' in i): bad.append('subCategory 는 전투에 꼭 하나, 전투에만 쓴다')
    if 'd3' in i and i.get('category') != 'battle' or 'star' in i and 'd3' not in i: bad.append('d3 는 전투에만, star 는 d3 가 있는 전투에만 쓴다')
    return bad
def main(items, text):
    import importlib.util; argv, sys.argv = sys.argv, ['x', '--check']; bad = []; seen = set(); C = rd('countries.json')
    spec = importlib.util.spec_from_file_location('b', os.path.join(ROOT, 'one-earth/tools/build_items.py')); b = importlib.util.module_from_spec(spec)
    try: spec.loader.exec_module(b)
    except SystemExit as e:
        if e.code: bad.append('items.json 이 원본과 다름. build_items.py 를 다시 돌린다')
    sys.argv = argv
    for i in items:
        w = i.get('id', '?'); bad += ['%s: %s' % (w, x) for x in one(i)]
        if w in seen: bad.append(w + ': 겹친 id')
        seen.add(w)
        if {'lat', 'lon', 'country'} <= i.keys() and abs(i['lat']) <= 90:
            if i['country'] not in C and i['country'] not in (b.SEA, b.JER): bad.append('%s: 나라표에 없는 %s' % (w, i['country']))
            g = b.country(i['lon'], i['lat'], 60); ok = {i['country'], *i.get('also', [])}
            if g not in ok and not (b.SEA in ok or g == b.SEA and i['certainty'] != 'exact') and w not in ('ev-xs2a', 'ev-xs2b', 'art-sistine'): bad.append('%s: 좌표는 %s 인데 나라는 %s' % (w, g, i['country']))
        for k in ('h', 'd3'):
            if i.get(k) and not os.path.exists(os.path.join(ROOT, i[k].split('?')[0])): bad.append('%s: 없는 작품 %s' % (w, i[k]))
        # 제목이 바다나 하늘의 싸움인데 다른 갈래에 든 것. '대공습'이 함께 적힌 스탈린그라드는 도시의 싸움이다
        t = text['ko'].get(i.get('id'), [''])[0]; m = i.get('subCategory')
        if m and ('해전' in t and m != 'sea' or re.search('항공전|공습', t) and m != 'air' and w != 'ev-ts7a'): bad.append('%s: 제목과 갈래가 다름 %s %s' % (w, m, t))
    st = sorted(i['star'] for i in items if 'star' in i)
    if st != list(range(1, len(st) + 1)): bad.append('star 의 차례가 1부터 이어지지 않음')
    for l in LANG:
        T = text[l]
        for i in items:
            t = T.get(i['id'])
            if not t or not t[0] or not t[3] or not t[1] and not i.get('noyear'): bad.append('%s %s: 빈칸' % (i['id'], l)); continue
            s = ' '.join(t)
            if l != 'ko' and re.search('[가-힣]', s) or l == 'en' and re.search('[\u3040-\u30ff\u4e00-\u9fff]', s) or l in ('zh-TW', 'zh-CN') and re.search('[\u3041-\u3096\u30a1-\u30fa]', s): bad.append('%s %s: 다른 언어가 섞임: %s' % (i['id'], l, s[:60]))
            if l == 'zh-TW' and re.search('[这为国们对时东车长门马鸟龙]', s.replace('国', '国')) or l == 'zh-CN' and re.search('[這為國們對時東車長門馬鳥龍]', s): bad.append('%s %s: 번체·간체 섞임: %s' % (i['id'], l, s[:60]))
    return bad
if __name__ == '__main__':
    I = rd('items.json')['items']; T = {l: rd('text-%s.json' % l) for l in LANG}
    if '--selftest' in sys.argv:
        g = dict(I[0]); n = 0
        for f in (lambda d: d.pop('lat'), lambda d: d.pop('certainty'), lambda d: d.update(lat=91), lambda d: d.update(country='Korea'), lambda d: d.update(category='전투'), lambda d: d.update(year=0), lambda d: d.update(source='위키'), lambda d: d.update(certainty='maybe'), lambda d: d.update(lat=str(d['lat'])), lambda d: d.update(fiction=1), lambda d: d.update(category='battle', subCategory='space'), lambda d: d.update(category='battle') or d.pop('subCategory', 0), lambda d: d.update(star=1)):
            d = dict(g); f(d); n += bool(one(d))
        assert n == 13 and not one(g), n; print('자가 점검 통과: 일부러 어긴 13가지를 모두 찾음'); sys.exit(0)
    bad = main(I, T); print('\n'.join('🔴 ' + x for x in bad[:60])); print('%d점 · 위반 %d건' % (len(I), len(bad))); sys.exit(1 if bad else 0)
