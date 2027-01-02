#!/usr/bin/env python3
"""다음 지도 11~15번의 데이터 스펙(assets/data/maps-next-11-15/*.json) 검사와 팩트 리포트 생성.

형식, 좌표, 해안선, 경로 과밀, 근거, 연도(N01~N06)는 앞의 10편과 같은 코드(scripts/check_maps_next_10.py)를 그대로 쓴다.
여기서 더 보는 것
  N07  기존 21편(라이브 11편 + 다음 지도 10편)과 겹침: 같은 자리(15 km 안)와 같은 해의 핀은 SHARED 에 까닭을 적은 것만 둔다.
       같은 이름의 지점은 앞의 10편과 좌표가 5 km 안으로 같다. 편의 id 와 번호가 겹치지 않는다
  N08  소리와 영상 0건: JSON 에 audio·video 값이나 mp3·mp4 이름이 없고, 이 폴더에 JSON 말고 다른 파일이 없다

  pip install shapely
  python3 scripts/check_maps_next_11_15.py                 # 5편 모두
  python3 scripts/check_maps_next_11_15.py --only huns
  python3 scripts/check_maps_next_11_15.py --report        # docs/HISTORY_11_15_FACT_CHECK.md 를 다시 만든다
  python3 scripts/check_maps_next_11_15.py --selftest
"""
import argparse, glob, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import check_maps_next_10 as C

ROOT = C.ROOT
OLD, LIVE = C.DIR, os.path.join(ROOT, 'episodes')
DIR = os.path.join(ROOT, 'assets', 'data', 'maps-next-11-15')
DOC = os.path.join(ROOT, 'docs', 'HISTORY_11_15_FACT_CHECK.md')
C.UNITS.update(crates=['상자', ' crates', '箱', '箱', '箱'], books=['권', '', '冊', '冊', '册'])
SAME_KM, NAME_KM = 15, 5
# 다른 편에도 나오는 사건. 날짜와 좌표는 그 편과 같게 두고, 까닭을 적는다
SHARED = {
    ('huns-migration', 'catalaun', 451): '로마 제국 지도 9장면과 같은 날짜·좌표. 여기서는 메스와 오를레앙을 거친 행군의 끝점으로만 나온다',
}


def years(s):
    """라이브 핀의 연도 글 → 해의 모음. '기원전 490년', 'AD 493·533~554', '1202' 를 읽는다"""
    s = str(s); n = [int(x) for x in re.findall(r'(?<![\d.])\d{1,4}(?!\d)', s)]
    return {-x for x in n} if re.search(r'BC|기원전', s) else set(n)


def old_pins():
    """(편, 이름, 좌표, 해의 모음)"""
    out = []
    for f in sorted(glob.glob(LIVE + '/*/episode.json')):
        d = json.load(open(f, encoding='utf-8'))
        for s in d['scenes']:
            for p in s.get('pins') or []:
                if isinstance(p.get('ll'), list):
                    out.append(('라이브 %s %s장면' % (d['slug'], s['no']), p.get('name', ''), p['ll'], years(re.split(r'[.·]', str(p.get('year', '')))[0] if re.match(r'\d{4}\.', str(p.get('year', ''))) else p.get('year', ''))))
    for f in sorted(glob.glob(OLD + '/*.json')):
        d = json.load(open(f, encoding='utf-8'))
        for s in d['scenes']:
            for p in s['pins']:
                q = d['places'][p['place']]
                out.append(('다음 지도 %d번 %s %d장면' % (d['no'], d['id'], s['no']), q['name']['ko'], q['ll'], {p['date']['y']}))
    return out


def old_specs():
    return [json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob(OLD + '/*.json'))]


def extra(raw, pins, olds, files=()):
    d, bad = json.loads(raw), []
    for s in d['scenes']:
        for p in s['pins']:
            q, y = d['places'][p['place']], p['date']['y']
            for who, name, ll, ys in pins:
                if y in ys and C.km(q['ll'], ll) <= SAME_KM and (d['id'], p['place'], y) not in SHARED:
                    bad.append('N07 장면 %d: %s %d 가 %s "%s" 와 겹침' % (s['no'], q['name']['ko'], y, who, name))
    for o in olds:
        if d['id'] == o['id'] or d['no'] == o['no']:
            bad.append('N07 편 번호나 id 가 %s 와 겹침' % o['id'])
        for k, q in d['places'].items():
            for w in o['places'].values():
                if q['name']['ko'] == w['name']['ko'] and C.km(q['ll'], w['ll']) > NAME_KM:
                    bad.append('N07 %s: %s 편과 좌표가 %.0f km 다름' % (q['name']['ko'], o['id'], C.km(q['ll'], w['ll'])))
                if q['name']['ko'] == w['name']['ko'] and q['name'] != w['name']:
                    bad.append('N07 %s: %s 편과 외국어 표기가 다름' % (q['name']['ko'], o['id']))
    for m in re.findall(r'(?i)[\w/.-]*\.(?:mp3|mp4|wav|m4a|webm|ogg)\b|"(?:audio|video|narration|bgm)"\s*:', raw):
        bad.append('N08 소리·영상 값 %s' % m)
    return bad + ['N08 JSON 이 아닌 파일 %s' % f for f in files if not f.endswith('.json')]


def report(ds):
    t = C.report(ds)
    for a, b in (('# 다음 지도 10편 팩트 검증 리포트', '# 다음 지도 11~15번 팩트 검증 리포트'), ('assets/data/maps-next-10/', 'assets/data/maps-next-11-15/'), ('scripts/check_maps_next_10.py --report', 'scripts/check_maps_next_11_15.py --report'),
                 ('호수(`lake`, 지금은 사라진 텍스코코호 포함)', '호수(`lake`)')):
        assert a in t, a
        t = t.replace(a, b)
    o = ['', '## 기존 21편과 함께 나오는 사건 · Events shared with the existing maps', '', '핀의 자리와 해가 모두 겹치는 것은 아래뿐입니다. 나머지 겹침은 0건입니다.', '', '| 편 | 지점 | 해 | 처리 |', '|---|---|---:|---|']
    by = {d['id']: d for d in ds}
    o += ['| %s | %s | %d | %s |' % (by[i]['title']['ko'], by[i]['places'][k]['name']['ko'], y, why) for (i, k, y), why in SHARED.items()]
    i = t.index('\n## %d. ' % ds[0]['no'])
    return t[:i].rstrip('\n') + '\n' + '\n'.join(o) + '\n' + t[i:]


def selftest():
    L = lambda s: dict(zip(C.LANGS, [s, 'a', 'あ', '中', '中']))
    mk = lambda ll, y, name='가', **k: dict(id='t', no=99, places={'a': dict(ll=ll, name=L(name))}, scenes=[dict(no=1, pins=[dict(place='a', date=dict(y=y))])], **k)
    pins = [('라이브 x', '나', [10.001, 50.001], {1500})]; old = [dict(id='o', no=1, places={'a': dict(ll=[10.0, 50.0], name=L('나'))})]
    has = lambda d, c, f=(): any(b.startswith(c) for b in extra(json.dumps(d, ensure_ascii=False), pins, old, f))
    T = [('겹침 없음', not extra(json.dumps(mk([20.0, 50.0], 1500)), pins, old)), ('같은 자리 다른 해', not has(mk([10.0, 50.0], 1501), 'N07')), ('같은 자리 같은 해', has(mk([10.0, 50.0], 1500), 'N07')),
         ('같은 이름 다른 좌표', has(mk([11.0, 50.0], 1400, '나'), 'N07')), ('음성 파일 이름', has(mk([20.0, 50.0], 1, note='a/b.mp3'), 'N08')), ('음성 값', has(mk([20.0, 50.0], 1, audio={}), 'N08')), ('영상 파일', has(mk([20.0, 50.0], 1), 'N08', ['x.mp4'])),
         ('연도 읽기', years('AD 493·533~554') == {493, 533, 554} and years('기원전 490년') == {-490} and years('1187') == {1187})]
    for n, ok in T:
        print('🟢' if ok else '🔴', n)
    return all(ok for _, ok in T)


def main():
    a = argparse.ArgumentParser()
    a.add_argument('--only', default=''); a.add_argument('--report', action='store_true'); a.add_argument('--selftest', action='store_true')
    a = a.parse_args()
    if a.selftest:
        sys.exit(not (selftest() and C.selftest()))
    pins, olds, files = old_pins(), old_specs(), sorted(os.listdir(DIR))
    live = len(glob.glob(LIVE + '/*/episode.json')); red = live != 11 or len(olds) != 10
    print('%s 견준 편: 라이브 %d편 + 다음 지도 %d편, 핀 %d개' % ('🔴' if red else '🟢', live, len(olds), len(pins)))
    ds = []
    for f in sorted(glob.glob(DIR + '/*.json'), key=lambda f: json.load(open(f, encoding='utf-8'))['no']):
        raw = open(f, encoding='utf-8').read(); d = json.loads(raw); ds.append(d)
        if a.only and a.only not in d['id']:
            continue
        bad, s = C.check(raw) + extra(raw, pins, olds, files), C.stats(d); red += len(bad)
        print('%s %2d %-18s 장면 %d · 경로 %d(강·운하·좁은 해협 %d) · 동시 최대 %d · 추정 %d · 수정 %d · 지점 %d · %.1f KB' % ('🔴' if bad else '🟢', d['no'], d['id'], s['scenes'], s['routes'], s['free'], s['active'], s['estimated'], s['fixes'], s['places'], len(raw.encode()) / 1024))
        for b in bad:
            print('   ', b)
    if a.report:
        open(DOC, 'w', encoding='utf-8').write(report(ds)); print('리포트', os.path.relpath(DOC, ROOT))
    sys.exit(bool(red))


if __name__ == '__main__':
    main()
