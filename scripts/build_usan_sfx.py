#!/usr/bin/env python3
"""장면 태그 → CC0 실녹음 자동 연결(assets/usan-sfx/)의 자료를 만든다.

  python3 scripts/build_usan_sfx.py --scenes              장면 자료(episode.json)를 읽어 scenes/<작품>.json 을 다시 만든다
  python3 scripts/build_usan_sfx.py --import 폴더          받은 원본을 찾아 잘라 넣고 음량을 재어 manifest.json 을 채운다(ffmpeg, numpy 필요)
  python3 scripts/build_usan_sfx.py --table               매핑 결과표
  python3 scripts/build_usan_sfx.py --check               고치지 않고 보기만 한다. 어긋나면 종료 코드 1
  python3 scripts/build_usan_sfx.py --selftest            일부러 어긴 예가 걸리는지 본다

태그는 사람이 적은 것(장면·지점의 "sfxTags", overrides.json)이 먼저이고, 없으면 지점 이름 → 장소·설명 차례로 낱말을 찾아 정한다.
맞는 녹음이 없는 태그는 소리를 비워 두고 까닭을 적는다. 다른 태그의 소리로 메우지 않는다.
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
HOME = 'assets/usan-sfx'
WORKS = {'roman-empire-map': 'roman-empire', 'exploration-map': 'exploration'}   # 시범 2편. 넓힐 때는 여기에 한 줄만 더한다
TAGS = ('naval', 'siege', 'battle', 'sea', 'mountain', 'snow', 'desert', 'temple', 'city', 'night')
LICENSE = 'CC0-1.0'
HOSTS = ('https://bigsoundbank.com/', 'https://archive.org/')
AI = re.compile(r'elevenlabs|ai_generated|suno|text[-_ ]to[-_ ]sound|synthes', re.I)
SYNTH = re.compile(r'createOscillator|createPeriodicWave|OscillatorNode|createBuffer\s*\(|new AudioBuffer\b')
LOOP_SEC, LITE_SEC, SHOT_SEC = 24, 12, 7

# 이름에서 찾는 낱말. 위에서부터 보고 처음 맞은 것이 그 지점의 소리를 정한다
NAME = (
    ('naval', r'해전'),
    ('siege', r'포위|공성|함락|약탈|점령'),
    ('battle', r'전투|결전|대패|격파|격퇴|승리|전멸|전사|내전|정복|제\d차 \S+ 전쟁'),
    ('mountain', r'알프스|안데스|산맥|히말라야'),
    ('snow', r'눈보라|설원|동장군'),
    ('desert', r'사막|페트라'),
    ('temple', r'공의회|신앙|종교|바티칸|칙서|신전|성당|사원'),
    ('sea', r'출항|귀환|항로|항해|곶|희망봉|해협|상륙|제도|페르시아만|태평양|대서양|아조레스|카보베르데|갈레온|항구'),
    ('city', r'수도|조약|시장|창구|황제|즉위|원수정|공화정|독재관|칙령|사두정치|사망|리스본|제권'),
    ('night', r'한밤|야습'),
)
# 이름에 없을 때 장소와 설명에서 찾는 낱말. 뜻이 분명한 것만 둔다
BODY = (
    ('naval', r'해전 승리'),
    ('siege', r'공성 끝에|포위 끝에|함락하고|을 함락|를 함락|을 점령|를 점령'),
    ('battle', r'전투에서|를 꺾|을 꺾|격파|포로로 잡|정벌|전쟁 끝에'),
    ('desert', r'사막'),
    ('sea', r'출항|입항|함대|해안에 |섬에 닿'),
)


def read(*p):
    with open(os.path.join(ROOT, *p), encoding='utf-8') as f:
        return json.load(f)


def write(data, *p):
    with open(os.path.join(ROOT, *p), 'w', encoding='utf-8') as f:
        f.write(json.dumps(data, ensure_ascii=False, indent=1) + '\n')


def sha(path):
    with open(path, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


def year(text):
    """'BC 264 · 241' → -264, 'AD 284·293' → 284, '16세기' → 1501, '5세기 말' → 401"""
    text = str(text or '')
    m = re.search(r'(\d+)\s*(?:~\s*\d+)?\s*세기', text)
    if m:
        return (int(m.group(1)) - 1) * 100 + 1
    m = re.search(r'(BC|기원전)?\s*(\d{1,4})', text)
    return (-1 if m.group(1) else 1) * int(m.group(2)) if m else None


def guess(pin):
    for src, rules in ((pin.get('name', ''), NAME), (pin.get('place', '') + ' ' + pin.get('exam', ''), BODY)):
        for tag, rx in rules:
            m = re.search(rx, src)
            if m:
                return [tag], m.group(0)
    return [], ''


def scenes(work):
    ep, over = read('episodes', WORKS[work], 'episode.json'), read(HOME, 'scenes', 'overrides.json').get(work, {})
    out = []
    for s in ep['scenes']:
        stops = []
        for p in s['pins']:
            tags, by = guess(p)
            if s.get('sfxTags'):
                tags, by = s['sfxTags'], '장면의 sfxTags'
            if p.get('sfxTags'):
                tags, by = p['sfxTags'], '지점의 sfxTags'
            if p['id'] in over:
                tags, by = over[p['id']]['tags'], '사람이 정함: ' + over[p['id']]['why']
            stops.append({'id': p['id'], 'tags': tags, 'year': year(p.get('year')), 'by': by})
        out.append(stops)
    return {'_': 'scripts/build_usan_sfx.py --scenes 가 만든다. 손으로 고치지 않는다. 바꿀 것은 overrides.json 에', 'work': work, 'scenes': out}


def plan(m, tags, y):
    """assets/usan-sfx/sfx-map.js 의 plan() 과 같은 규칙. test/verify.py 가 두 결과를 견준다"""
    out, why = [], ''
    for t in tags:
        r = m['tags'].get(t)
        if not r:
            continue
        if r.get('silent'):
            why = why or r['silent']
            continue
        v = next((v for v in r['play'] if (v.get('from') is None or (y is not None and y >= v['from'])) and (v.get('to') is None or (y is not None and y <= v['to']))), None)
        if v:
            out += [x for x in v['use'] if x['id'] not in [o['id'] for o in out]]
        else:
            why = why or 'no_period'
    return out, '' if out else (why or 'no_tag')


# ───────── 원본 넣기 ─────────
def ff(*a):
    return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *a], capture_output=True)


def loud(path, hz=45):
    hp = ','.join('highpass=f=%s:width_type=q:w=%s' % (hz, q) for q in (.5412, 1.3066))
    e = ff('-i', path, '-af', hp + ',ebur128', '-f', 'null', '-').stderr.decode(errors='ignore')
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1])


def pick(path, sec):
    """가장 고른 구간의 시작(초). 사람 목소리나 차 소리처럼 튀는 곳을 비켜 간다"""
    import numpy as np
    raw = ff('-v', 'error', '-i', path, '-ac', '1', '-ar', '8000', '-f', 'f32le', '-').stdout
    x = np.frombuffer(raw, np.float32)
    n = len(x) // 2000
    if n * .25 <= sec + 2:
        return 0.0
    db = 20 * np.log10(np.sqrt((x[:n * 2000].reshape(n, 2000) ** 2).mean(1)) + 1e-7)
    w = int(sec * 4)
    best = min(range(4, n - w - 4), key=lambda i: db[i:i + w].std() + .5 * max(0, db[i:i + w].max() - np.median(db[i:i + w]) - 6))
    return best / 4


def take(folder, only=None):
    m, done, miss = read(HOME, 'manifest.json'), [], []
    names = [os.path.join(d, f) for d, _, fs in os.walk(folder) for f in fs if re.search(r'\.(mp3|wav|flac|ogg|m4a|aif+)$', f, re.I)]
    for k, s in m['sounds'].items():
        hit = [n for n in names if re.search(s['source']['match'], os.path.basename(n), re.I)]
        if not hit or (only and k not in only):
            if not s.get('file'):
                miss.append(k)
            continue
        src = sorted(hit, key=lambda n: (-('.wav' in n.lower() or '.flac' in n.lower()), n))[0]
        with tempfile.TemporaryDirectory() as t:
            for key, sec, args in (('file', LOOP_SEC, ['-ac', '2', '-ar', '44100', '-b:a', '96k']), ('lite', LITE_SEC, ['-ac', '1', '-ar', '32000', '-b:a', '40k'])):
                if s['loop']:
                    cut = ['-ss', '%.2f' % pick(src, sec), '-t', str(sec)]
                    af = 'anull'
                else:
                    cut, af = [], 'silenceremove=start_periods=1:start_threshold=-45dB,atrim=0:%d,afade=t=out:st=%d:d=1' % (SHOT_SEC, SHOT_SEC - 1)
                name = k + ('.lite' if key == 'lite' else '') + '.mp3'
                tmp = os.path.join(t, name)
                r = ff('-y', *cut, '-i', src, '-vn', '-map_metadata', '-1', '-af', af, *args, '-c:a', 'libmp3lame', tmp)
                if r.returncode:
                    sys.exit('%s: 바꾸지 못함\n%s' % (k, r.stderr.decode(errors='ignore')[-400:]))
                if key == 'file':
                    full = loud(tmp, s['highpassHz'])
                    s['trimDb'] = round(m['trimTargetLufs'] - full, 1)
                    s['source'].update(cutFromSec=float(cut[1]) if cut else 0, originalSha256=sha(src))
                else:   # 한 채널은 양쪽 스피커로 나가며 3 dB 커진다. 큰 사본과 같은 크기로 들리게 맞춘다
                    gain = full - loud(tmp, s['highpassHz']) - 3.01
                    ff('-y', *cut, '-i', src, '-vn', '-map_metadata', '-1', '-af', af + ',volume=%.2fdB' % gain, *args, '-c:a', 'libmp3lame', tmp)
                with open(tmp, 'rb') as a, open(os.path.join(ROOT, HOME, 'masters', name), 'wb') as b:
                    b.write(a.read())
                s[key] = {'name': name, 'bytes': os.path.getsize(tmp), 'sha256': sha(tmp)}
        s['status'] = 'ready'
        done.append(k)
    write(m, HOME, 'manifest.json')
    return done, miss


# ───────── 검사 ─────────
def problems(m, maps, fresh=None, js=None):
    bad = []
    for k, s in m['sounds'].items():
        src = s.get('source') or {}
        if src.get('license') != LICENSE:
            bad.append('%s: 라이선스가 %s 가 아님' % (k, LICENSE))
        if not str(src.get('url', '')).startswith(HOSTS):
            bad.append('%s: 확인한 출처의 주소가 아님' % k)
        if src.get('recording') is not True:
            bad.append('%s: 실제 녹음이라는 표시(recording)가 없음' % k)
        if AI.search(json.dumps(s, ensure_ascii=False)):
            bad.append('%s: 만든 소리(AI·합성)로 보이는 기록' % k)
        for key in ('file', 'lite'):
            f = s.get(key)
            if f:
                p = os.path.join(ROOT, HOME, 'masters', f['name'])
                if not os.path.isfile(p) or sha(p) != f['sha256']:
                    bad.append('%s: %s 가 목록과 다름' % (k, f['name']))
        if bool(s.get('file')) != (s.get('status') == 'ready'):
            bad.append('%s: status 와 파일이 맞지 않음' % k)
    d = os.path.join(ROOT, HOME, 'masters')
    known = {f['name'] for s in m['sounds'].values() for f in (s.get('file'), s.get('lite')) if f}
    bad += ['masters/%s: 목록에 없는 파일' % n for n in sorted(os.listdir(d)) if not n.endswith('.md') and n not in known]
    for t in TAGS:
        r = m['tags'].get(t)
        if not r or bool(r.get('silent')) == bool(r.get('play')):
            bad.append('태그 %s: play 나 silent 가운데 하나만 있어야 함' % t)
            continue
        bad += ['태그 %s: 목록에 없는 소리 %s' % (t, u['id']) for v in r.get('play', []) for u in v['use'] if u['id'] not in m['sounds']]
    lo, hi = m['targetLufs']
    if (lo, hi) != (-36, -30):
        bad.append('targetLufs 가 -36~-30 이 아님')
    for w, data in maps.items():
        bad += ['%s %s: 모르는 태그 %s' % (w, p['id'], t) for s in data['scenes'] for p in s for t in p['tags'] if t not in TAGS]
        if fresh and fresh[w] != data:
            bad.append('%s: 장면 자료가 바뀜. --scenes 를 돌리세요' % w)
    for n, text in (js or {}).items():
        bad += ['%s: 소리를 만들어 내는 코드 %s' % (n, x) for x in sorted(set(SYNTH.findall(text)))]
    return bad


def everything():
    js = {}
    for p in ('assets/usan-audio/usan-audio.js', HOME + '/sfx-map.js'):
        with open(os.path.join(ROOT, p), encoding='utf-8') as f:
            js[p] = f.read()
    return read(HOME, 'manifest.json'), {w: read(HOME, 'scenes', w + '.json') for w in WORKS}, {w: scenes(w) for w in WORKS}, js


def selftest():
    import copy
    m, maps, fresh, js = everything()
    first = next(iter(m['sounds']))

    def broken(f):
        a, b, j = copy.deepcopy(m), copy.deepcopy(maps), dict(js)
        f(a, b, j)
        return len(problems(a, b, fresh, j)) > len(problems(m, maps, fresh, js))
    cases = {
        'CC0 아님': lambda a, b, j: a['sounds'][first]['source'].update(license='CC-BY-4.0'),
        'AI 생성음': lambda a, b, j: a['sounds'][first].update(note='ElevenLabs'),
        '모르는 출처': lambda a, b, j: a['sounds'][first]['source'].update(url='https://example.com/a.mp3'),
        '없는 소리를 부르는 태그': lambda a, b, j: a['tags']['sea']['play'][0]['use'].append({'id': 'nope'}),
        '무음 표시와 소리가 함께': lambda a, b, j: a['tags']['snow'].update(play=[]) or a['tags']['snow'].update(play=[{'use': [{'id': first}]}]),
        '모르는 태그': lambda a, b, j: b['exploration-map']['scenes'][0][0].update(tags=['lake']),
        '합성 코드': lambda a, b, j: j.update(x='ctx.createOscillator()'),
        '음량 기준 변경': lambda a, b, j: a.update(targetLufs=[-36, -20]),
    }
    fails = [k for k, f in cases.items() if not broken(f)]
    for t, want in (('BC 264 · 241', -264), ('AD 284·293', 284), ('16세기', 1501), ('1453', 1453), ('', None)):
        if year(t) != want:
            fails.append('연도 ' + t)
    tank = [x['id'] for x in plan(m, ['battle'], -216)[0]]
    if 'tank_m4' in tank or 'musket_volley' in tank:
        fails.append('로마 전투에 총포나 전차')
    print('자가 점검 %d건 중 실패 %d건 %s' % (len(cases) + 6, len(fails), fails or ''))
    return not fails


def table():
    m, maps, _, _ = everything()
    for w, data in maps.items():
        ep = read('episodes', WORKS[w], 'episode.json')
        print('\n### %s\n\n| 장면 | 지점 | 연도 | 태그 | 연결한 소리 | 태그를 정한 근거 |\n|---|---|---|---|---|---|' % w)
        for s, stops in zip(ep['scenes'], data['scenes']):
            for p, q in zip(s['pins'], stops):
                use, why = plan(m, q['tags'], q['year'])
                snd = ' + '.join(m['sounds'][u['id']]['name']['ko'] + ('' if m['sounds'][u['id']]['file'] else '(음원 대기)') for u in use) or '무음(%s)' % m['silent'][why]['ko']
                print('| %s | %s | %s | %s | %s | %s |' % (s['no'], p['name'], p['year'], ', '.join(q['tags']) or '없음', snd, q['by'] or '-'))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    for x in ('scenes', 'table', 'check', 'selftest'):
        ap.add_argument('--' + x, action='store_true')
    ap.add_argument('--import', dest='folder')
    ap.add_argument('--only', help='이 소리만 다시 넣는다(쉼표)')
    a = ap.parse_args()
    if a.folder:
        done, miss = take(a.folder, a.only and a.only.split(','))
        print('넣음 %s / 아직 없음 %s' % (done, miss))
    if a.scenes:
        for w in WORKS:
            write(scenes(w), HOME, 'scenes', w + '.json')
    if a.table:
        table()
    ok = selftest() if a.selftest else True
    if a.check or a.scenes or a.folder:
        m, maps, fresh, js = everything()
        bad = problems(m, maps, fresh, js)
        for x in bad:
            print('🔴', x)
        have = sum(bool(s['file']) for s in m['sounds'].values())
        print('원본 %d / %d · 위반 %d건' % (have, len(m['sounds']), len(bad)))
        ok = ok and not bad
    sys.exit(not ok)
