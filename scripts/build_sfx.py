#!/usr/bin/env python3
"""효과음·배경 음악 원본(assets/sfx/)을 읽어 assets/usan-audio/manifest.json 의 file 칸을 채운다. 규격 A07.

  python3 scripts/build_sfx.py            원본을 넣거나 바꾸거나 지운 뒤 한 번 돌리고 함께 커밋한다
  python3 scripts/build_sfx.py --trim     위에 더해 파일마다 음량을 재어 trimDb 를 다시 정한다(ffmpeg 필요). 원본은 고치지 않는다
  python3 scripts/build_sfx.py --check    고치지 않고 보기만 한다. 어긋나면 종료 코드 1

원본 이름은 <ID>.flac 또는 <ID>.wav. 파일이 없는 칸은 null 이고, 엔진은 그 칸에 요청을 보내지 않는다.
손실 형식(mp3, m4a, ogg, opus)도 읽지만 lossless: false 로 적고 알린다.
"""
import glob
import hashlib
import json
import os
import re
import struct
import subprocess
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
MANIFEST, MASTERS = 'assets/usan-audio/manifest.json', 'assets/sfx'
LOSSLESS, LOSSY = ('.flac', '.wav'), ('.mp3', '.m4a', '.ogg', '.opus', '.aac')

# 사람이 확정한 값(2027-01-02). 바꾸려면 사람의 승인이 먼저다
GAIN, GAIN_BGM = 0.2, 0.013
LOOP = {'war_horse_gallop', 'war_army_march', 'war_distant_battle', 'city_construction', 'sea_wooden_hull', 'sea_shore_wave', 'ww2_tracked_vehicle'}
CONFIRMED = LOOP | {'war_armor_foley', 'siege_trebuchet', 'wall_collapse_stone', 'sea_sail_rope', 'ww2_distant_artillery', 'ww2_aircraft_pass',
                    'science_mechanical_motion', 'literature_page_turn', 'ui_scene_transition', 'ui_map_pin'}
CC0 = {'sea_ocean_swell', 'desert_open_air', 'science_deep_resonance', 'literature_fireplace'}
BGM = {'bgm_history', 'bgm_civilization', 'bgm_exploration', 'bgm_economy', 'bgm_science', 'bgm_literature'}
DUCK = {'db': -10, 'downSec': 0.4, 'upSec': 3, 'eq': {'lowHz': 2000, 'highHz': 4000, 'minDb': -3, 'maxDb': -6}}
SYNTH = re.compile(r'createOscillator|createPeriodicWave|OscillatorNode|createBuffer\s*\(|new AudioBuffer\b|Math\.random')
LANGS = ('ko', 'en', 'ja', 'zh-TW', 'zh-CN')


def probe(path):
    """WAV·FLAC 머리에서 길이와 형식을 읽는다. 읽을 수 없으면 None"""
    with open(path, 'rb') as f:
        b = f.read(1 << 16)
    if b[:4] == b'fLaC' and len(b) >= 42:
        v = int.from_bytes(b[18:26], 'big')
        sr, ch, n = v >> 44, (v >> 41 & 7) + 1, v & (1 << 36) - 1
        return dict(seconds=round(n / sr, 3), sampleRate=sr, channels=ch, bits=(v >> 36 & 31) + 1) if sr else None
    if b[:4] == b'RIFF' and b[8:12] == b'WAVE':
        i, fmt = 12, None
        while i + 8 <= len(b):
            k, n = b[i:i + 4], struct.unpack('<I', b[i + 4:i + 8])[0]
            if k == b'fmt ':
                fmt = struct.unpack('<HHIIHH', b[i + 8:i + 24])
            if k == b'data' and fmt and fmt[3]:
                n = min(n, os.path.getsize(path) - i - 8)
                return dict(seconds=round(n / fmt[3], 3), sampleRate=fmt[2], channels=fmt[1], bits=fmt[5])
            i += 8 + n + (n & 1)
    return None


def sha(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for c in iter(lambda: f.read(1 << 20), b''):
            h.update(c)
    return h.hexdigest()


def masters(root):
    """{ID: [파일 이름]}"""
    out = {}
    for p in sorted(glob.glob(os.path.join(root, MASTERS, '**', '*'), recursive=True)):
        n = os.path.relpath(p, os.path.join(root, MASTERS)).replace(os.sep, '/')
        if os.path.isfile(p) and os.path.splitext(n)[1].lower() in LOSSLESS + LOSSY:
            out.setdefault(os.path.splitext(os.path.basename(n))[0], []).append(n)
    return out


def facts(root, name):
    p = os.path.join(root, MASTERS, name)
    d = dict(name=name, bytes=os.path.getsize(p), sha256=sha(p), lossless=name.lower().endswith(LOSSLESS))
    d.update(probe(p) or {})
    return d


def load(root):
    with open(os.path.join(root, MANIFEST), encoding='utf-8') as f:
        return json.load(f)


def problems(root=ROOT):
    """(막는 것, 알리는 것)"""
    bad, warn = [], []
    try:
        m = load(root)
        S = m['sounds']
    except (OSError, ValueError, KeyError) as e:
        return ['%s 를 읽을 수 없음: %s' % (MANIFEST, type(e).__name__)], []
    if m.get('defaultGain') != GAIN:
        bad.append('defaultGain %s ≠ 확정값 %s' % (m.get('defaultGain'), GAIN))
    if m.get('defaultGainBgm') != GAIN_BGM:
        bad.append('defaultGainBgm %s ≠ 확정값 %s' % (m.get('defaultGainBgm'), GAIN_BGM))
    if m.get('duck') != DUCK:
        bad.append('duck 값이 확정값과 다름')
    if m.get('highpassRangeHz') != [20, 45]:
        bad.append('highpassRangeHz ≠ [20, 45]')
    for want, kind, status in ((CONFIRMED, 'sfx', 'confirmed'), (CC0, 'sfx', 'awaiting_cc0'), (BGM, 'bgm', 'planned')):
        for k in sorted(want):
            e = S.get(k)
            if not e:
                bad.append('%s: 목록에 없음' % k)
            elif e.get('kind') != kind:
                bad.append('%s: kind %s ≠ %s' % (k, e.get('kind'), kind))
            elif k in CONFIRMED and bool(e.get('loop')) != (k in LOOP):
                bad.append('%s: loop 값이 확정과 다름' % k)
            elif k in CC0 and e.get('synthesis') != 'forbidden':
                bad.append('%s: 합성 금지 표시가 없음' % k)
    if S.get('science_deep_resonance', {}).get('designed_audio') is not True:
        bad.append('science_deep_resonance: designed_audio 가 true 가 아님')
    have = masters(root)
    for k, e in S.items():
        if any(not (e.get('name') or {}).get(l) for l in LANGS):
            bad.append('%s: 5개국어 이름 빈칸' % k)
        if not 20 <= e.get('highpassHz', 0) <= 45:
            bad.append('%s: highpassHz 가 20~45 밖' % k)
        f, names, z = e.get('file'), have.get(k, []), e.get('loopRangeSec')
        if z is not None and not (e.get('loop') and len(z) == 2 and 0 <= z[0] < z[1]):
            bad.append('%s: loopRangeSec 는 루프에만 [시작, 끝](초)으로 적는다' % k)
        if len(names) > 1:
            bad.append('%s: 원본이 %d개 (%s)' % (k, len(names), ', '.join(names)))
        elif (f or {}) != (facts(root, names[0]) if names else {}):
            bad.append('%s: 목록과 원본 파일이 다름. python3 scripts/build_sfx.py 를 돌리세요' % k)
        if names:
            src = e.get('source') or {}
            if k in CC0 and (src.get('license') != 'CC0-1.0' or not src.get('url')):
                bad.append('%s: CC0 녹음의 출처가 없음(source.license = "CC0-1.0", source.url)' % k)
            elif not (src.get('origin') or src.get('license')):
                warn.append('%s: 만든 방법이나 출처를 모름(source.origin)' % k)
            if not names[0].lower().endswith(LOSSLESS):
                warn.append('%s: 손실 형식(%s). 무손실 원본으로 바꾸세요' % (k, names[0]))
    for k in sorted(set(have) - set(S)):
        bad.append('%s: 목록에 없는 ID의 파일' % ', '.join(have[k]))
    for js in glob.glob(os.path.join(root, 'assets/usan-audio/*.js')):
        for x in sorted(set(SYNTH.findall(open(js, encoding='utf-8').read()))):
            bad.append('%s: 소리를 만들어 내는 코드 %s' % (os.path.basename(js), x.strip()))
    # 복제 금지: 원본과 같은 ID 나 같은 내용의 소리 파일, 파일 주소를 직접 적은 곳
    size = {(e.get('file') or {}).get('bytes'): k for k, e in S.items() if e.get('file')}
    for d, dirs, files in os.walk(root):
        rel = os.path.relpath(d, root).replace(os.sep, '/')
        dirs[:] = [x for x in sorted(dirs) if x not in ('.git', '_backup', 'node_modules', 'qa_out')]
        if (rel + '/').startswith((MASTERS + '/', 'assets/usan-audio/')):
            continue
        for n in sorted(files):
            p, (stem, ext) = os.path.join(d, n), os.path.splitext(n)
            if ext.lower() in LOSSLESS + LOSSY:
                k = size.get(os.path.getsize(p))
                if stem in S or (k and sha(p) == S[k]['file']['sha256']):
                    bad.append('%s/%s: 원본의 사본. ID 로만 부르세요' % (rel, n))
            elif ext in ('.html', '.js'):
                with open(p, encoding='utf-8', errors='ignore') as f:
                    if re.search(r'assets/sfx/[\w-]+\.\w+', f.read()):
                        bad.append('%s/%s: 원본 주소를 직접 적음. ID 로만 부르세요' % (rel, n))
    return bad, warn


def loudness(root, e):
    """들리는 상태 그대로 잰 평균 음량(LUFS): 엔진과 같은 하이패스를 지나고, 루프는 되풀이하는 구간만"""
    hz, z = e['highpassHz'], e.get('loopRangeSec')
    f = ('atrim=%s:%s,' % tuple(z) if z else '') + ','.join('highpass=f=%s:width_type=q:w=%s' % (hz, q) for q in (.5412, 1.3066)) + ',ebur128'
    p = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', os.path.join(root, MASTERS, e['file']['name']), '-af', f, '-f', 'null', '-'], capture_output=True, text=True)
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', p.stderr)[-1])


def build(root=ROOT, trim=False):
    m, have = load(root), masters(root)
    for k, e in m['sounds'].items():
        e['file'] = facts(root, have[k][0]) if len(have.get(k, [])) == 1 else None
        if trim and e['file'] and e['kind'] == 'sfx':
            e['trimDb'] = round(m['trimTargetLufs'] - loudness(root, e), 1)
    with open(os.path.join(root, MANIFEST), 'w', encoding='utf-8') as f:
        f.write(json.dumps(m, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    if '--check' not in sys.argv:
        build(trim='--trim' in sys.argv)
    bad, warn = problems()
    S = load(ROOT)['sounds']
    print('원본 %d / %d칸' % (sum(bool(e['file']) for e in S.values()), len(S)))
    for x in bad:
        print('🔴', x)
    for x in warn:
        print('🟡', x)
    sys.exit(bool(bad))
