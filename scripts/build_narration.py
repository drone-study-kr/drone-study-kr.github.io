#!/usr/bin/env python3
"""우산노트 낭독 제작기. 자막(.srt)을 5개국어 음성으로 만들고, 같은 규격으로 마스터링하고, 검사까지 한 번에 한다.

  python scripts/build_narration.py --work stardust --lang ko,en,ja,zh-TW,zh-CN                만들기 → 검사 → 통과한 언어만 덮어쓰기
  python scripts/build_narration.py --work stardust --lang ko,en,ja,zh-TW,zh-CN --check-only   이미 있는 MP3·자막만 검사(아무것도 고치지 않음)
  python scripts/build_narration.py --selftest                                                 인터넷 없이 끝까지 돌려 보고, 일부러 망친 파일을 잡는지 확인

준비: Python 3.9 이상 · ffmpeg · pip install "edge-tts>=7.2" numpy   (API 키 없음)

입력  specials/<work>/<lang>.srt   없으면 <lang>.json 또는 script.json
      [{"start":2.4,"end":5.3,"text":"…","say":"다르게 읽을 때만"}]   text 는 {"ko":"…","en":"…"} 도 된다
      specials/<work>/say.json (없어도 됨) 화면 글은 그대로 두고 읽는 말만 바꾼다. {"en":[["2,700 °C","2,700 degrees"]]}
출력  specials/<work>/audio/<lang 소문자>/narration.mp3   PASS 일 때만 덮어쓴다. BLOCK 이면 원래 파일을 그대로 둔다
      specials/<work>/<lang>.srt   말이 자리보다 긴 문장이 있을 때만 시각을 말에 맞춰 옮긴다(글과 사건이 시작하는
                                   시각은 그대로). 이것도 PASS 일 때만 쓴다
      specials/<work>/media.json 의 audioOffset, 그 값을 읽는 player.js 의 ?v=
      narration_out/<work>/report.md · report.json (자막 한 줄마다 오차), BLOCK 된 MP3, 음성 캐시 (깃에 올라가지 않음)
끝 번호  0 통과 · 1 BLOCK · 2 아직 MP3 없음(--check-only) · 3 입력·설치·접속 문제

시간축: MP3 의 0초 = 자막의 0초. 그래서 audioOffset 은 chapters.json 의 srtOffset 과 같고, 첫 문장 앞에 그만큼 여유가 있어 훅이 잘리지 않는다.
성우·속도·다른 엔진: scripts/voices.json"""
import argparse, asyncio, hashlib, json, math, os, re, shutil, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path
try:
    import numpy as np
except ImportError:
    sys.exit('numpy 가 없습니다: pip install "edge-tts>=7.2" numpy')
for _s in (sys.stdout, sys.stderr):
    if hasattr(_s, 'reconfigure'):
        _s.reconfigure(encoding='utf-8', errors='replace')

# ───────────── 고정 규격 (실행 옵션으로 바꿀 수 없다. CLAUDE.md 8장 A02 와 한 쌍) ─────────────
ENGINE = 'edge-tts'                           # 기본 엔진. 키 0개
SR, CH, KBPS = 48000, 1, 128                  # 48 kHz · 모노 · 128 kbps CBR MP3
LUFS, LUFS_TOL = -14.0, 0.5
TP_MAX = -1.5                                 # dBTP. 넘으면 BLOCK
SYNC_TOL = 0.100                              # 자막 시작 ↔ 목소리 시작, 자막 끝을 넘긴 목소리 (초)
SPEED_MAX = 1.25                              # 성우 본래 속도의 배수. 넘게 빨라야 들어가는 문장은 BLOCK
SPEED_NOTE = 1.12                             # 이보다 빨라진 문장은 보고서에 적는다
HOOK_SEC = 3.0                                # 훅 구간: 첫 자막부터 3초
SIL_DB, SIL_SEC = -50, 1.5                    # 무음으로 보는 기준. scripts/usan_qa.py 와 같다
TAIL_MIN = 0.3                                # 마지막 말 뒤 최소 여운
CHAIN = 'highpass=f=70,acompressor=threshold=-22dB:ratio=3:attack=6:release=120:knee=6'
# ───────────── 안쪽 값 ─────────────
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
JOIN = 0.1          # 자막 사이가 이보다 짧으면 한 문장이 둘로 나뉜 것. 이어서 읽는다
SLACK = 0.06        # 시간이 모자란 문장만 앞뒤로 이만큼 더 쓴다(오차 한도 0.1초 안쪽)
BLOCK_GAP = 0.3     # 자막 사이가 이보다 짧으면 같은 사건. 그 안에서만 경계를 옮길 수 있다
GAP = 0.06          # 문장 사이 최소 쉼
PAD = 0.03          # 첫 소리 앞 여유
HOP = SR // 200     # 5 ms


class Stop(Exception):
    """사람이 고칠 수 있는 문제"""


def say(*a):
    print(*a, flush=True)


def ff(args, data=None):
    p = subprocess.run(['ffmpeg', '-hide_banner', '-nostdin' if data is None else '-y', '-y', *map(str, args)], input=data, capture_output=True)
    if p.returncode:
        raise Stop('ffmpeg 실패: ' + p.stderr.decode('utf8', 'replace')[-400:])
    return p


def decode(f):
    return np.frombuffer(ff(['-v', 'error', '-i', f, '-f', 'f32le', '-ac', 1, '-ar', SR, '-']).stdout, '<f4').copy()


def write_atomic(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    t = path.with_name(path.name + '.tmp')
    t.write_bytes(data if isinstance(data, bytes) else data.encode('utf-8'))
    os.replace(t, path)


# ───────────── 자막 ─────────────
def clock(x):
    n = int(round(x * 1000))
    return '%02d:%02d:%02d,%03d' % (n // 3600000, n // 60000 % 60, n // 1000 % 60, n % 1000)


def parse_srt(s):
    out = []
    for k, b in enumerate(re.split(r'\n[ \t]*\n', s.lstrip('\ufeff').replace('\r', '').strip())):
        m = re.search(r'(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)[^\n]*\n?(.*)', b, re.S)
        if not m:
            raise Stop('자막 %d번째 묶음의 시각을 읽을 수 없음: %s' % (k + 1, b[:40].replace('\n', ' ')))
        v = list(map(int, m.groups()[:8]))
        out.append(dict(a=v[0] * 3600 + v[1] * 60 + v[2] + v[3] / 1000, b=v[4] * 3600 + v[5] * 60 + v[6] + v[7] / 1000, t=m.group(9).strip()))
    return out


def load_cues(d, lang):
    f = d / (lang + '.srt')
    if f.exists():
        return parse_srt(f.read_text('utf-8')), f
    for f in (d / (lang + '.json'), d / 'script.json'):
        if not f.exists():
            continue
        J = json.loads(f.read_text('utf-8-sig'))
        J = J if isinstance(J, list) else J.get('cues') or []
        pick = lambda v: v.get(lang) if isinstance(v, dict) else v
        out = [dict(a=float(c['start']), b=c.get('end'), t=pick(c.get('text')) or '', say=pick(c.get('say'))) for c in J]
        for i, c in enumerate(out):
            nxt = out[i + 1]['a'] - .12 if i + 1 < len(out) else c['a'] + 6
            c['b'] = float(c['b']) if c['b'] is not None else nxt
        return out, f
    raise Stop('%s 대본이 없음: %s.srt 또는 %s.json' % (lang, d / lang, lang))


def check_cues(C, off, dur):
    bad = []
    if not C:
        bad.append('자막이 비어 있음')
    for i, c in enumerate(C):
        n = '%d번 자막' % (i + 1)
        if not c['t']:
            bad.append(n + ': 글이 없음')
        if c['b'] <= c['a']:
            bad.append(n + ': 끝이 시작보다 빠름')
        if i and c['a'] < C[i - 1]['b'] - .001:
            bad.append('%s: 앞 자막과 %.2f초 겹침' % (n, C[i - 1]['b'] - c['a']))
    if C and C[0]['a'] < off - .001:
        bad.append('첫 자막 %.2f초가 본편 시작 %.2f초보다 빨라 훅이 잘림' % (C[0]['a'], off))
    if C and dur and C[-1]['b'] > dur + off + .001:
        bad.append('마지막 자막 %.2f초가 작품 끝 %.2f초를 넘어 엔딩이 잘림' % (C[-1]['b'], dur + off))
    return bad


def groups(C):
    """이어 읽을 자막 묶음 [[0],[1],[8,9],…]"""
    G = []
    for i, c in enumerate(C):
        if i and c['a'] - C[i - 1]['b'] < JOIN:
            G[-1].append(i)
        else:
            G.append([i])
    return G


def spoken(c, lang, title, swap=()):
    """자막 글 → 읽을 글. 화면의 자막은 바꾸지 않는다"""
    if c.get('say'):
        return c['say'].strip()
    if swap:
        t = re.sub(r'\s*\n\s*', '' if lang in ('ja', 'zh-TW', 'zh-CN') else ' ', c['t'])
        for a, b in swap:
            if a in t:
                c = dict(c, t=t.replace(a, b)); t = c['t']
    L = [x.strip() for x in c['t'].split('\n') if x.strip()]
    cjk = lang in ('ja', 'zh-TW', 'zh-CN')
    if len(L) > 1 and title and L[0] == title:           # 제목 카드: 제목 뒤에서 한 번 쉰다
        L[0] += '。' if cjk else '.'
        s = ('' if cjk else ' ').join(L)
    else:
        s = ('' if cjk else ' ').join(L)
    return re.sub('−(?=\\d)', {'ko': '영하 ', 'en': 'minus ', 'ja': 'マイナス', 'zh-TW': '零下', 'zh-CN': '零下'}[lang] if re.search('−[\\d,.]+\\s*(?:°|도|度)', s)
                  else {'ko': '마이너스 ', 'en': 'minus ', 'ja': 'マイナス', 'zh-TW': '負', 'zh-CN': '负'}[lang], s)


# ───────────── 엔진: 글 → (소리 파일, 낱말 시각 또는 None) ─────────────
def edge_say(cfg, v, text, out):
    try:
        import edge_tts
    except ImportError:
        raise Stop('edge-tts 가 없습니다: pip install "edge-tts>=7.2"')

    async def go():
        kw = dict(rate=v.get('rate', '+0%'), pitch=v.get('pitch', '+0Hz'), boundary='WordBoundary', proxy=os.environ.get('HTTPS_PROXY') or None)
        snd, W = b'', []
        async for x in edge_tts.Communicate(text, v['voice'], **kw).stream():
            if x['type'] == 'audio':
                snd += x['data']
            elif x['type'] == 'WordBoundary':
                W.append([x['offset'] / 1e7, x['text']])
        return snd, W
    try:
        snd, W = asyncio.run(asyncio.wait_for(go(), 60))
    except TypeError as e:
        raise Stop('edge-tts 가 오래됐습니다: pip install -U "edge-tts>=7.2" (%s)' % e)
    if len(snd) < 500:
        raise IOError('빈 음성')
    out.write_bytes(snd)
    return W


def http_say(cfg, v, text, out):
    key = os.environ.get(cfg['key_env'], '') if cfg.get('key_env') else ''
    if cfg.get('key_env') and not key:
        raise Stop('환경 변수 %s 가 없습니다. 기본 엔진은 키가 필요 없습니다(--engine 을 빼고 실행).' % cfg['key_env'])
    M = dict({k: str(x) for k, x in v.items()}, text=text, key=key)

    def fill(o):
        if isinstance(o, dict):
            return {k: fill(x) for k, x in o.items()}
        if isinstance(o, list):
            return [fill(x) for x in o]
        return re.sub(r'\{(\w+)\}', lambda m: M.get(m.group(1), m.group(0)), o) if isinstance(o, str) else o
    rq = urllib.request.Request(fill(cfg['url']), json.dumps(fill(cfg.get('body', {}))).encode(), dict({'Content-Type': 'application/json'}, **fill(cfg.get('headers', {}))))
    try:
        with urllib.request.urlopen(rq, timeout=120) as r:
            out.write_bytes(r.read())
    except urllib.error.HTTPError as e:
        if e.code in (400, 401, 402, 403, 404, 422):
            raise Stop('%s 서버가 거절함(HTTP %d): 키·성우·모델 이름을 확인하세요.' % (v['voice'], e.code))
        raise
    return None


def cmd_say(cfg, v, text, out):
    t = out.with_suffix('.txt')
    t.write_text(text, 'utf-8')
    M = dict({k: str(x) for k, x in v.items()}, text=text, text_file=str(t), out=str(out))
    try:
        p = subprocess.run([re.sub(r'\{(\w+)\}', lambda m: M.get(m.group(1), m.group(0)), x) for x in cfg['cmd']], capture_output=True)
    except FileNotFoundError:
        raise Stop('명령이 없음: ' + cfg['cmd'][0])
    finally:
        t.unlink()
    if p.returncode or not out.exists():
        raise Stop('%s 실패: %s' % (cfg['cmd'][0], p.stderr.decode('utf8', 'replace')[-300:]))
    return None


def tone_say(cfg, v, text, out):
    """--selftest 전용 가짜 목소리. 글자마다 음절 하나"""
    x, W, g = [np.zeros(int(.1 * SR), 'f4')], [], np.random.default_rng(len(text))
    n = x[0].size
    for w in re.findall(r'\S+', text):
        W.append([n / SR, w])
        for _ in w:
            m = int(.055 * SR)
            t = np.arange(m) / SR
            f = 120 + 60 * g.random()
            y = sum(np.sin(2 * np.pi * f * k * t + k * k) / k ** .8 for k in range(1, 14)) * np.sin(np.pi * np.minimum(1, t / t[-1] * .8 + .12)) * (.04 + .05 * g.random())
            x.append(y.astype('f4')); n += m
        x.append(np.zeros(int(.03 * SR), 'f4')); n += x[-1].size
    x.append(np.zeros(int(.5 * SR), 'f4'))
    out.write_bytes(ff(['-v', 'error', '-f', 'f32le', '-ar', SR, '-ac', 1, '-i', '-', '-f', 'wav', '-'], np.concatenate(x).tobytes()).stdout)
    return W


KINDS = {'edge': edge_say, 'http': http_say, 'command': cmd_say, 'tone': tone_say}


class Voice:
    def __init__(s, name, lang, cache, table):
        if name not in table:
            raise Stop('voices.json 에 엔진 "%s" 이 없음. 있는 것: %s' % (name, ', '.join(table)))
        s.cfg, s.name, s.lang, s.cache = table[name], name, lang, cache
        s.v = s.cfg['voices'].get(lang) or s.cfg['voices'].get('*')
        if not s.v:
            raise Stop('엔진 "%s" 에 %s 성우가 없음 (scripts/voices.json)' % (name, lang))
        if s.cfg.get('type') not in KINDS:
            raise Stop('엔진 "%s" 의 type 은 %s 가운데 하나여야 함' % (name, ' | '.join(k for k in KINDS if k != 'tone')))
        m = re.fullmatch(r'([+-]\d+)%', str(s.v.get('rate', '')))
        s.speed = 1 + int(m.group(1)) / 100 if m else 1.0    # 성우 본래 속도의 몇 배로 읽는지
        s.words, s.new, s.hit = s.cfg['type'] in ('edge', 'tone'), 0, 0

    def get(s, text):
        """같은 글·성우·속도는 다시 만들지 않는다 → 다시 돌려도 같은 결과"""
        k = hashlib.sha256(json.dumps([s.name, {a: b for a, b in s.cfg.items() if a != 'voices'}, s.v, text], sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:20]
        f, j = s.cache / (k + '.snd'), s.cache / (k + '.json')
        if f.exists() and j.exists():
            s.hit += 1
            return decode(f), json.loads(j.read_text('utf-8'))
        s.cache.mkdir(parents=True, exist_ok=True)
        t = s.cache / (k + '.part')
        for n in range(4):
            try:
                W = KINDS[s.cfg['type']](s.cfg, s.v, text, t)
                break
            except Stop:
                raise
            except Exception as e:                            # 접속 끊김·일시 제한
                if n == 3:
                    raise Stop('%s 음성 서버에 연결하지 못함: %s: %s' % (s.name, type(e).__name__, str(e)[:160]))
                time.sleep(2 ** n)
        x = decode(t)
        os.replace(t, f)
        write_atomic(j, json.dumps(W, ensure_ascii=False))
        s.new += 1
        return x, W


# ───────────── 소리 다루기 ─────────────
def env(x):
    """5 ms 마다 10 ms 구간의 크기(dBFS)"""
    n = max(0, (x.size - 2 * HOP) // HOP + 1)
    c = np.concatenate([[0.], np.cumsum(x.astype('f8') ** 2)])
    i = np.arange(n) * HOP
    return 10 * np.log10((c[i + 2 * HOP] - c[i]) / (2 * HOP) + 1e-12)


def bounds(x):
    """말이 시작하고 끝나는 표본 위치. 가장 큰 소리보다 42 dB 작은 곳까지 말로 본다"""
    e = env(x)
    on = np.flatnonzero(e > max(-62, e.max() - 42)) if e.size else []
    if not len(on) or e.max() < -50:
        raise Stop('엔진이 소리 없는 음성을 돌려줌')
    return on[0] * HOP, min(x.size, (on[-1] + 2) * HOP)


def tighten(x, keep=.16):
    """시간이 모자랄 때만: 문장 안의 긴 쉼을 0.16초로 줄인다. 말소리는 건드리지 않는다"""
    e, k = env(x), int(keep * SR)
    q = np.concatenate([[0], (e < max(-60, e.max() - 45)).astype(int), [0]])
    S = [(a * HOP + 2 * HOP, b * HOP) for a, b in zip(np.flatnonzero(np.diff(q) == 1), np.flatnonzero(np.diff(q) == -1)) if a and b < e.size]
    out, p, f = [], 0, 240
    for a, b in S:
        if b - a > k + 2 * f:
            u, w = x[p:a + k // 2].copy(), b - k // 2
            u[-f:] *= np.linspace(1, 0, f)
            out.append(u)
            x = x.copy(); x[w:w + f] *= np.linspace(0, 1, f)
            p = w
    return np.concatenate(out + [x[p:]])


def tempo(x, r):
    if abs(r - 1) < .003:
        return x
    return np.frombuffer(ff(['-v', 'error', '-f', 'f32le', '-ar', SR, '-ac', 1, '-i', '-', '-af', 'atempo=%.5f' % r, '-f', 'f32le', '-'], x.astype('<f4').tobytes()).stdout, '<f4').copy()


def cut_points(x, W, parts, lang):
    """이어 읽은 소리에서 둘째 자막부터의 첫 낱말 위치(표본)"""
    flat = lambda s: re.sub(r'[\W_]', '', s).lower()
    a0 = bounds(x)[0] / SR
    shift = min(.2, max(-.1, a0 - W[0][0]))                   # 압축 음원의 앞 지연 보정
    out, need = [], 0
    for p in parts[:-1]:
        need += len(flat(p))
        n = 0
        for t, w in W:
            if n >= need:
                break
            n += len(flat(w))
        else:
            return None
        if n != need:                                         # 낱말이 자막 경계에 걸침
            return None
        c = int((t + shift) * SR)
        lo = max(0, c - int(.05 * SR))
        e = env(x[lo:c + int(.03 * SR)])
        out.append(lo + int(np.argmin(e)) * HOP + HOP)
    return out


def speak(C, lang, V, title, swap):
    """자막마다 [소리, 앞 여유 표본, 앞 자막과 이어 읽은 것인지]"""
    out = [None] * len(C)
    sep = '' if lang in ('ja', 'zh-TW', 'zh-CN') else ' '
    end = lambda s: s + ('.' if sep else '。') if re.search(r'[\w%)）]$', s) else s
    pad = int(PAD * SR)
    for g in groups(C):
        parts = [spoken(C[i], lang, title, swap) for i in g]
        if len(g) > 1 and V.words:                            # 한 문장이 자막 여럿으로 나뉜 것: 통째로 읽고 낱말 경계에서 나눈다
            x, W = V.get(end(sep.join(parts)))
            q = cut_points(x, W, parts, lang) if W else None
            if q:
                a, b = bounds(x)
                q = [a] + q + [b]
                for k, i in enumerate(g):
                    h = min(a, pad) if k == 0 else 0
                    out[i] = [x[q[k] - h:q[k + 1]], h, k > 0]
                continue
        for k, i in enumerate(g):
            x, _ = V.get(end(parts[k]) if k == len(g) - 1 else parts[k])
            a, b = bounds(x)
            h = min(a, pad)
            out[i] = [x[a - h:b], h, False]
    return out


def retime(C, S, total, beats=()):
    """1.12배로 읽어도 자리가 모자란 자막이 있을 때만 시각을 옮긴다. 먼저 붙어 있는 자막(같은 사건)끼리 남는 시간을 나누고,
    그래도 모자라면 사건 끝을 다음 사건 앞 빈 시간 안에서 늘린다. 사건(chapters.json 의 beats)이
    시작하는 시각은 옮기지도 넘지도 않는다"""
    N, i = [dict(c) for c in C], 0
    size = lambda k: (S[k][0].size - S[k][1]) / SR / SPEED_NOTE
    while i < len(C):
        j = i
        while j + 1 < len(C) and C[j + 1]['a'] - C[j]['b'] < BLOCK_GAP and not any(C[j]['a'] < b <= C[j + 1]['a'] + .02 for b in beats):
            j += 1
        K, D = range(i, j + 1), [C[k]['b'] - C[k]['a'] for k in range(i, j + 1)]
        for k in K:                                           # 먼저 문장 안의 긴 쉼부터 줄인다
            if size(k) > D[k - i]:
                S[k][0] = tighten(S[k][0])
        L = [size(k) for k in K]
        if any(n > d + SLACK for n, d in zip(L, D)):
            room = (C[j + 1]['a'] - .12 if j + 1 < len(C) else total - TAIL_MIN) - C[j]['b']
            more = min(max(0, room), max(0, sum(L) - sum(D)))
            X = [min(SLACK, (C[k + 1]['a'] - C[k]['b'] if k < j else 1) - GAP) for k in K]   # 자막이 끝난 뒤 더 써도 되는 시간
            if more or sum(L) >= sum(D):
                r = sum(L) / (sum(D) + more + sum(X))
                E = [n / r - x for n, x in zip(L, X)]
            else:
                miss, free = sum(max(0, n - d) for n, d in zip(L, D)), sum(max(0, d - n) for n, d in zip(L, D))
                E = [n if n > d else d - (d - n) * miss / free for n, d in zip(L, D)]
            t = C[i]['a']
            for k in K:
                if k > i:
                    t += C[k]['a'] - C[k - 1]['b']
                N[k]['a'] = round(t, 3); t += E[k - i]
                N[k]['b'] = round(t, 3)
        i = j + 1
    return N


def assemble(C, S, V, total):
    """자막 시각에 맞춰 놓은 원본 소리, 놓인 기록, 규격 위반"""
    buf, T, bad, prev = np.zeros(int(round(total * SR)) + SR, 'f4'), [], [], 0.0
    for i, c in enumerate(C):
        x, h, tied = S[i]
        follow = i + 1 < len(C) and S[i + 1][2]                # 다음 자막이 이어 읽은 뒷부분이면 틈 없이 잇는다
        n = (x.size - h) / SR
        lim = C[i + 1]['a'] if follow else min(c['b'] + SLACK, C[i + 1]['a'] - GAP if i + 1 < len(C) else total - TAIL_MIN)
        lo = prev if tied else max(c['a'] - SLACK, prev + GAP, 0)
        at = max(c['a'], lo)
        if n > lim - at:
            x = tighten(x); n = (x.size - h) / SR
        if n > lim - at:                                      # 모자라면 앞 여유(0.06초)까지 쓴다
            at = max(lo, lim - n)
        r = max(1.0, n / max(.05, lim - at))
        y = tempo(x, r).copy()
        s, m = int(round(at * SR)) - int(round(h / r)), min(240, y.size // 4)
        y[:m // 4] *= np.linspace(0, 1, m // 4); y[-m:] *= np.linspace(1, 0, m)
        y = y[max(0, -s):]; s = max(0, s)
        if s + y.size > buf.size:
            buf = np.concatenate([buf, np.zeros(s + y.size - buf.size + SR, 'f4')])
        buf[s:s + y.size] += y                                # 더해서 놓으므로 앞뒤 소리를 자르지 않는다
        prev = (s + y.size) / SR
        eff = r * V.speed
        T.append(dict(i=i, on=at, off=prev, speed=round(eff, 3)))
        if eff > SPEED_MAX + .001:
            bad.append('%d번 자막: %.2f초 자리에 %.2f초짜리 말. 성우 본래 속도의 %.2f배라야 들어감(한도 %.2f): %s'
                       % (i + 1, lim - at, n, eff, SPEED_MAX, c['t'].replace('\n', ' ')[:60]))
    k = int(round(total * SR))
    if buf[k:].any():
        bad.append('엔딩이 작품 끝 %.2f초를 넘김' % total)
    return buf[:max(k, 1)], T, bad


def loudness(f, pre=''):
    p = ff(['-nostats', '-i', f, '-af', pre + 'loudnorm=I=%g:TP=%g:LRA=11:print_format=json' % (LUFS, TP_MAX), '-f', 'null', '-']).stderr.decode('utf8', 'replace')
    j = json.loads(p[p.rindex('{'):p.rindex('}') + 1])
    return float(j['input_i']), float(j['input_tp'])


def meter(f):
    """맞추는 동안 쓰는 빠른 측정. 최종 판정은 loudness(loudnorm)로 한다"""
    p = ff(['-nostats', '-i', f, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-']).stderr.decode('utf8', 'replace')
    return float(re.findall(r'\bI:\s+(-?[\d.]+)', p)[-1]), float(re.findall(r'\bPeak:\s+(-?[\d.]+)', p)[-1])


def master(x, out):
    """압축 → 음량 → 트루피크 제한 → MP3. 완성된 MP3 를 재어 규격에 들어올 때까지 맞춘다"""
    w = out.with_suffix('.wav')
    ff(['-v', 'error', '-f', 'f32le', '-ar', SR, '-ac', 1, '-i', '-', '-af', CHAIN, '-c:a', 'pcm_f32le', '-bitexact', w], x.astype('<f4').tobytes())
    I, tp = loudness(w)
    gain, ceil, last, slope = LUFS - I, TP_MAX - .4, None, 1.0
    try:
        for n in range(10):
            ff(['-v', 'error', '-i', w, '-af', 'volume=%.3fdB,aresample=192000,alimiter=limit=%.6f:attack=2:release=60:level=false:latency=true,aresample=%d' % (gain, 10 ** (ceil / 20), SR),
                '-ar', SR, '-ac', CH, '-c:a', 'libmp3lame', '-b:a', '%dk' % KBPS, '-map_metadata', -1, '-fflags', '+bitexact', '-flags:a', '+bitexact', '-f', 'mp3', out])
            I, tp = meter(out)
            if abs(I - LUFS) <= (.15 if n < 5 else .35) and tp <= TP_MAX - .1:
                break
            if last and abs(gain - last[0]) > .05:            # 리미터가 걸릴수록 1 dB 올려도 덜 커진다. 그 비율을 재서 보정한다
                slope = min(1.0, max(.25, (I - last[1]) / (gain - last[0])))
            last = (gain, I)
            gain += min(3.0, max(-3.0, (LUFS - I) / slope))
            if tp > TP_MAX - .1:
                ceil -= tp - TP_MAX + .25
    finally:
        w.unlink()
    return n + 1


# ───────────── 완성된 MP3 검사 ─────────────
def onset(e, s, thr):
    """자막 시작 ±0.35초 안에서 조용하다가(30 ms) 말이 시작되는 곳 가운데 가장 가까운 것"""
    a, b = max(0, int((s - .45) * SR / HOP)), int((s + .35) * SR / HOP)
    q, best, run = e[a:b] < thr, None, 0
    for k, v in enumerate(q):
        if v:
            run += 1
            continue
        if run >= 5 or (a + k == run and run):
            t = ((a + k) * HOP + HOP) / SR
            if best is None or abs(t - s) < abs(best - s):
                best = t
        run = 0
    return best


def verify(f, C, off, dur, ref=None, T=None):
    """보고서 한 줄. bad 가 비어야 PASS. ref·T 는 방금 만든 것일 때만(원본 소리와 견준다)"""
    R = dict(bad=[], note=[])
    bad, note = R['bad'], R['note']
    p = subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', str(f)], capture_output=True)
    S = [s for s in json.loads(p.stdout or b'{}').get('streams', []) if s.get('codec_type') == 'audio']
    if not S:
        bad.append('소리 파일로 읽히지 않음'); return R
    s = S[0]
    R['fmt'] = '%s · %g kHz · %s · %d kbps' % (s['codec_name'].upper(), int(s['sample_rate']) / 1000, '모노' if s['channels'] == 1 else '%d채널' % s['channels'], round(int(s.get('bit_rate') or 0) / 1000))
    if (s['codec_name'], int(s['sample_rate']), s['channels'], round(int(s.get('bit_rate') or 0) / 1000)) != ('mp3', SR, CH, KBPS):
        bad.append('형식이 다름: %s (규격 MP3 · 48 kHz · 모노 · 128 kbps)' % R['fmt'])
    R['lufs'], R['tp'] = loudness(f)
    if not abs(R['lufs'] - LUFS) <= LUFS_TOL:
        bad.append('음량 %.1f LUFS (규격 %.0f ±%.1f)' % (R['lufs'], LUFS, LUFS_TOL))
    if R['tp'] > TP_MAX:
        bad.append('트루피크 %.2f dBTP (규격 %.1f 이하)' % (R['tp'], TP_MAX))
    x = decode(f)
    R['sec'] = x.size / SR
    want = dur + off if dur else C[-1]['b']
    if R['sec'] < want - SYNC_TOL:
        bad.append('길이 %.2f초가 작품 %.2f초보다 짧음' % (R['sec'], want))
    # 무음
    e = env(x)
    q = np.concatenate([[0], (e < SIL_DB).astype(int), [0]])
    R['sil'] = [(round(a * HOP / SR, 2), round(min(x.size, b * HOP + HOP) / SR, 2)) for a, b in zip(np.flatnonzero(np.diff(q) == 1), np.flatnonzero(np.diff(q) == -1)) if (b - a) * HOP / SR >= SIL_SEC]
    if not (e > SIL_DB).any():
        bad.append('전체가 무음'); return R
    thr = float(np.percentile(e[e > SIL_DB], 95)) - 34
    # 타임코드: 문장이 시작되는 자막은 파형에서 직접 잰다
    inner = {i for g in groups(C) for i in g[1:]}             # 앞 자막과 이어진 말이라 파형만으로는 경계가 보이지 않는다
    err, lost = {}, []
    for i, c in enumerate(C):
        if i in inner:
            continue
        t = onset(e, c['a'], thr)
        if t is None:
            lost.append(i + 1)
        else:
            err[i] = t - c['a']
    if T:                                                     # 문장 가운데서 나뉜 자막: 놓은 자리 + 완성본에서 밀린 양
        for z in T:
            a, b = int(z['on'] * SR), int(min(z['off'], z['on'] + 2.5) * SR)
            r, m = ref[a:b], int(.12 * SR)
            y = x[max(0, a - m):b + m]
            if a < m:
                y = np.concatenate([np.zeros(m - a, 'f4'), y])
            y = np.pad(y, (0, max(0, r.size + 2 * m - y.size)))
            N = 1 << (y.size + r.size).bit_length()
            k = np.fft.irfft(np.fft.rfft(y, N) * np.conj(np.fft.rfft(r, N)), N)[:2 * m + 1]
            j = int(np.argmax(k))
            cc = float(k[j] / (np.linalg.norm(r) * np.linalg.norm(y[j:j + r.size]) + 1e-9))
            z['lag'], z['same'] = (j - m) / SR, round(cc, 3)
            if z['i'] not in err and cc >= .6:                # 바로 앞말에 붙어 파형으로 못 잰 것도 여기서 잰다
                err[z['i']] = z['on'] + z['lag'] - C[z['i']]['a']
            if cc < .6:
                bad.append('%d번 자막: 완성본의 소리가 원본과 다름(일치도 %.2f)' % (z['i'] + 1, cc))
            over = z['off'] + z['lag'] - C[z['i']]['b']
            if over > SYNC_TOL:
                bad.append('%d번 자막: 말이 자막보다 %.2f초 늦게 끝남' % (z['i'] + 1, over))
        lost = [n for n in lost if n - 1 not in err]
    R['err'] = {k + 1: round(v, 3) for k, v in sorted(err.items())}
    R['cues'], R['measured'] = len(C), len(err)
    R['max'], R['mean'] = (max(map(abs, err.values())), sum(map(abs, err.values())) / len(err)) if err else (None, None)
    late = [(k + 1, v) for k, v in err.items() if abs(v) > SYNC_TOL]
    if late:
        late.sort(key=lambda z: -abs(z[1]))
        bad.append('타임코드 오차 0.1초 초과 %d곳: %s' % (len(late), ', '.join('%d번 %+.2f초' % z for z in late[:6])))
    if lost:
        bad.append('자막 시각에 목소리가 없음 %d곳: %s번' % (len(lost), ', '.join(map(str, lost[:12]))))
    if not T and inner:
        note.append('문장 가운데서 나뉜 자막 %d개는 완성본만으로 잴 수 없어 뺌' % len(inner))
    # 훅과 엔딩
    a0, z0 = C[0]['a'], C[-1]
    on = np.flatnonzero(e > thr) * HOP / SR
    lead = e[max(0, int((a0 - .25) * SR / HOP)):max(1, int((a0 - .12) * SR / HOP))]
    R['hook'] = 0 in err and abs(err[0]) <= SYNC_TOL and (not lead.size or lead.max() < thr) and bool(((on >= a0 - .1) & (on < a0 + HOOK_SEC)).any())
    end = float(on[-1]) if len(on) else 0
    stop = min(R['sec'], want)                                # 플레이어는 작품 끝에서 소리를 멈춘다
    R['end'] = bool(end > z0['a']) and stop - end >= TAIL_MIN - .02 and (len(C) - 1 in err or len(C) - 1 in inner)
    if T and (T[0]['same'] < .6 or T[-1]['same'] < .6):
        R['hook'], R['end'] = R['hook'] and T[0]['same'] >= .6, R['end'] and T[-1]['same'] >= .6
    if not R['hook']:
        bad.append('0~3초 훅이 온전하지 않음')
    if not R['end']:
        bad.append('엔딩 문장이 온전하지 않음(마지막 말 %.2f초, 끝 %.2f초)' % (end, stop))
    R['last'] = round(end, 2)
    return R


# ───────────── 사이트 파일 ─────────────
def set_offset(root, work, lang, off):
    """media.json 의 audioOffset 을 고치고, 값이 바뀌었으면 읽는 쪽의 ?v= 를 올린다. 고친 파일 목록"""
    f, new = root / 'specials' / work / 'media.json', ('%.3f' % off).rstrip('0').rstrip('.')
    s = f.read_text('utf-8') if f.exists() else '{\n  "audioOffset": {}\n}\n'
    old = json.loads(s).get('audioOffset') or {}
    if old.get(lang) == float(new):
        return []
    old[lang] = json.loads(new)
    body = '"audioOffset": { %s }' % ', '.join('"%s": %s' % (k, json.dumps(old[k])) for k in sorted(old, key=lambda k: LANGS.index(k) if k in LANGS else 9))
    s, n = re.subn(r'"audioOffset"\s*:\s*\{[^}]*\}', lambda m: body, s, count=1)
    if not n:
        s = re.sub(r'\s*\}\s*$', lambda m: ',\n  ' + body + '\n}\n', s)
    json.loads(s)
    write_atomic(f, s)
    return [f]


def bump(root, work):
    """media.json 이나 자막이 바뀌면 한 번만: player.js 안의 ?v= 와 그 player.js 를 부르는 페이지의 ?v="""
    p, out = root / 'specials' / work / 'player.js', []
    if p.exists():
        s = p.read_text('utf-8')
        t = re.sub(r"(\bV='\?v=)(\d+)(')", lambda m: m.group(1) + str(int(m.group(2)) + 1) + m.group(3), s, count=1)
        if t != s:
            write_atomic(p, t); out.append(p)
            for h in (root / 'specials').glob('*.html'):
                b = h.read_text('utf-8')
                c = re.sub('(' + re.escape(work) + r'/player\.js\?v=)(\d+)', lambda m: m.group(1) + str(int(m.group(2)) + 1), b)
                if c != b:
                    write_atomic(h, c); out.append(h)
    if not out:
        say('  주의: media.json·자막을 부르는 주소의 ?v= 를 찾지 못했습니다. 직접 올려 주세요.')
    return out


# ───────────── 실행 ─────────────
def run(root, work, langs, engine, check, table):
    d = root / 'specials' / work
    if not re.fullmatch(r'[\w-]+', work) or not d.is_dir():
        raise Stop('작품 폴더가 없음: specials/%s' % work)
    ch = json.loads((d / 'chapters.json').read_text('utf-8')) if (d / 'chapters.json').exists() else {}
    off, dur = float(ch.get('srtOffset', 0)), float(ch.get('duration', 0))
    media = json.loads((d / 'media.json').read_text('utf-8')) if (d / 'media.json').exists() else {}
    out = root / 'narration_out' / work
    out.mkdir(parents=True, exist_ok=True)
    (root / 'narration_out' / '.gitignore').write_text('*\n')
    rows, changed = [], []
    for l in langs:
        mp3 = d / 'audio' / l.lower() / 'narration.mp3'
        R = dict(lang=l, bad=[], note=[], state='')
        rows.append(R)
        try:
            C, src = load_cues(d, l)
            R['cues'], R['first'], R['lastcue'], R['src'] = len(C), C[0]['a'] if C else 0, C[-1]['b'] if C else 0, src.name
            R['srt_bad'] = check_cues(C, off, dur)
            if check:
                if not mp3.exists() or mp3.stat().st_size == 0:
                    R['state'] = 'BLOCK' if R['srt_bad'] else '대기'
                    R['bad'] = list(R['srt_bad'])
                    R['note'].append('MP3 가 없음(%s)' % ('0바이트 자리표시' if mp3.exists() else '파일 없음'))
                    continue
                if not R['srt_bad']:
                    R.update(verify(mp3, C, off, dur))
                R['bad'] = R['srt_bad'] + R['bad']
                o = (media.get('audioOffset') or {}).get(l)
                R['offset'] = o
                if o is None or abs(o - off) > .001:
                    R['bad'].append('media.json 의 audioOffset %s ≠ %g. 화면과 소리가 어긋남' % (o, off))
            else:
                if R['srt_bad']:
                    R['bad'], R['state'] = list(R['srt_bad']), 'BLOCK'
                    continue
                V = Voice(engine, l, out / 'cache', table)
                say('[%s] %s · %s · 속도 %s · 피치 %s · 자막 %d개' % (l, engine, V.v['voice'], V.v.get('rate', '기본'), V.v.get('pitch', '기본'), len(C)))
                tf = d / ('i18n-%s.json' % l)
                title = json.loads(tf.read_text('utf-8')).get('title') if tf.exists() else None
                total = dur + off if dur else C[-1]['b'] + 1.0
                sj = d / 'say.json'
                S = speak(C, l, V, title, (json.loads(sj.read_text('utf-8')).get(l) or []) if sj.exists() else [])
                old, C = C, retime(C, S, total, [b + off for c in ch.get('chapters', []) for b in [c['start']] + c.get('beats', [])])
                moved = [(k + 1, max(abs(a['a'] - b['a']), abs(a['b'] - b['b']))) for k, (a, b) in enumerate(zip(old, C)) if a['a'] != b['a'] or a['b'] != b['b']]
                ref, T, bad = assemble(C, S, V, total)
                tmp = out / ('%s.BLOCK.mp3' % l.lower())
                n = master(ref, tmp)
                R.update(verify(tmp, C, off, dur, ref, T))
                R['bad'] = bad + R['bad']
                R['engine'], R['voice'], R['speed'], R['offset'] = engine, V.v['voice'], max(z['speed'] / V.speed for z in T), off
                R['cue'] = T
                if moved:
                    R['moved'] = {str(k): [round(C[k - 1]['a'], 3), round(C[k - 1]['b'], 3)] for k, _ in moved}
                    R['note'].append('말에 맞춰 자막 시각을 옮김 %d개(최대 %.2f초): %s번' % (len(moved), max(m for _, m in moved), ', '.join(str(k) for k, _ in moved[:16])))
                fast = [z for z in T if SPEED_NOTE * V.speed < z['speed'] <= SPEED_MAX]
                if fast:
                    R['note'].append('자리가 좁아 빠르게 읽은 자막 %d개(최대 %.2f배): %s번' % (len(fast), max(z['speed'] / V.speed for z in fast), ', '.join(str(z['i'] + 1) for z in fast[:12])))
                R['note'].append('음성 새로 %d · 캐시 %d, 마스터링 %d회' % (V.new, V.hit, n))
                if not R['bad']:
                    if V.cfg.get('test'):
                        keep = out / ('%s.TEST.mp3' % l.lower())
                        os.replace(tmp, keep)
                        R['note'].append('시험용 엔진이라 사이트 파일은 그대로 둠: ' + keep.name)
                    else:
                        write_atomic(mp3, tmp.read_bytes()); tmp.unlink()
                        changed.append(mp3)
                        changed += set_offset(root, work, l, off)
                        if src.suffix == '.srt' and moved:    # 시각만 바꾸고 글·빈 줄은 원본 그대로
                            q = iter(C)
                            write_atomic(src, re.sub(r'[\d:]+[,.]\d+[ \t]*-->[ \t]*[\d:]+[,.]\d+', lambda m: '%s --> %s' % (lambda c: (clock(c['a']), clock(c['b'])))(next(q)), src.read_bytes().decode('utf-8')))
                            changed.append(src)
                        if src.suffix == '.json':             # 대본 JSON 이면 플레이어가 읽을 자막도 만든다
                            write_atomic(d / (l + '.srt'), '\n'.join('%d\n%s --> %s\n%s\n' % (k + 1, clock(c['a']), clock(c['b']), c['t']) for k, c in enumerate(C)))
                            changed.append(d / (l + '.srt'))
        except Stop as e:
            R['state'], R['stop'] = '중단', str(e)
            R['bad'].append(str(e))
            continue
        R['state'] = 'BLOCK' if R['bad'] else 'PASS'
        say('[%s] %s' % (l, R['state']))
    if any(f.name == 'media.json' or f.suffix == '.srt' for f in changed):
        changed += bump(root, work)
    text = report(work, rows, off, dur, check, changed, root)
    write_atomic(out / 'report.md', text)
    write_atomic(out / 'report.json', json.dumps(rows, ensure_ascii=False, indent=1))
    say('\n' + text)
    st = [r['state'] for r in rows]
    return 1 if 'BLOCK' in st else 3 if '중단' in st else 2 if '대기' in st else 0, rows


def audit(root, work, lang):
    """scripts/usan_qa.py 가 부르는 A02 검사. 규격 위반 목록(비어 있으면 통과)"""
    d = Path(root) / 'specials' / work
    rd = lambda n: json.loads((d / n).read_text('utf-8')) if (d / n).exists() else {}
    ch = rd('chapters.json')
    off, dur = float(ch.get('srtOffset', 0)), float(ch.get('duration', 0))
    try:
        C, _ = load_cues(d, lang)
        bad = check_cues(C, off, dur) or verify(d / 'audio' / lang.lower() / 'narration.mp3', C, off, dur)['bad']
    except Stop as e:
        return [str(e)]
    o = (rd('media.json').get('audioOffset') or {}).get(lang)
    return bad + (['media.json 의 audioOffset %s ≠ %g' % (o, off)] if o is None or abs(o - off) > .001 else [])


def report(work, rows, off, dur, check, changed, root):
    o = ['# 낭독 규격 검증 · %s · %s' % (work, '검사만' if check else '제작'), '',
         '규격: MP3 48 kHz 모노 128 kbps · -14 LUFS ±%.1f · -1.5 dBTP 이하 · 타임코드 오차 0.1초 이내 · 훅과 엔딩 잘림 0' % LUFS_TOL,
         '작품: 본편 %.1f초, 자막 앞 여유 %.1f초 → MP3 %.1f초, audioOffset %g' % (dur, off, dur + off, off), '',
         '| 언어 | 판정 | 자막 | 형식 | LUFS | dBTP | 길이 | 오차 최대/평균 | 훅 0~3초 | 엔딩 | 무음 1.5초↑ | audioOffset |', '|---|---|---|---|---|---|---|---|---|---|---|---|']
    f = lambda v, p: '–' if v is None else p % v
    ok = lambda v: '–' if v is None else '온전' if v else '**잘림**'
    for r in rows:
        sil = r.get('sil')
        o.append('| %s | **%s** | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |' % (
            r['lang'], r['state'], '–' if 'cues' not in r else '%d개 · %.1f~%.1f초%s' % (r['cues'], r['first'], r['lastcue'], ' · 오류 %d' % len(r['srt_bad']) if r.get('srt_bad') else ' · 정상'),
            r.get('fmt', '–'), f(r.get('lufs'), '%.1f'), f(r.get('tp'), '%.2f'), f(r.get('sec'), '%.2f초'),
            '–' if r.get('max') is None else '%.3f / %.3f초 (%d/%d개)' % (r['max'], r['mean'], r['measured'], r['cues']), ok(r.get('hook')), ok(r.get('end')),
            '–' if sil is None else '%d곳 · 최장 %.1f초' % (len(sil), max([b - a for a, b in sil] or [0])), f(r.get('offset'), '%g')))
    for r in rows:
        if r['bad'] or r['note']:
            o += ['', '**%s**' % r['lang']] + ['- %s: %s' % (r['state'], x) for x in r['bad'][:8]] + (['- 그 밖에 %d건은 report.json' % (len(r['bad']) - 8)] if len(r['bad']) > 8 else []) + ['- 참고: ' + x for x in r['note']]
        if r.get('sil'):
            o += ['- 무음 구간: ' + ', '.join('%.1f~%.1f' % x for x in r['sil'][:40])]
    if changed:
        o += ['', '바뀐 파일: ' + ', '.join(str(x.relative_to(root)) for x in dict.fromkeys(changed))]
    return '\n'.join(o) + '\n'


def selftest():
    """임시 폴더에 5개국어 짧은 작품을 만들어 제작까지 돌리고, 망친 파일이 BLOCK 되는지 본다"""
    root = Path(tempfile.mkdtemp(prefix='narration_'))
    d = root / 'specials' / 'demo'
    d.mkdir(parents=True)
    TXT = {'ko': ['지금 당신 손끝의 수소는\n아주 오래되었습니다', '빛이 이제 영하', '270도로 식었습니다', '별이 켜집니다', '별의 먼지\n손끝까지'],
           'en': ['The hydrogen in your\nfingertip is very old', 'That light has now', 'cooled to −270 °C', 'A star ignites', 'Stardust\nTo your fingertip'],
           'ja': ['指先の水素は\nとても古いものです', 'その光は、', '今は冷えています', '星が灯ります', '星の塵\n指先まで'],
           'zh-TW': ['你指尖的氫\n非常古老', '那時的光，', '如今已經冷卻', '恆星點亮了', '星塵\n到你的指尖'], 'zh-CN': ['你指尖的氢\n非常古老', '那时的光，', '如今已经冷却', '恒星点亮了', '星尘\n到你的指尖']}
    AT = [(2.4, 5.3), (6.0, 7.6), (7.68, 9.4), (9.52, 11.5), (13.0, 17.0)]
    srt = lambda L, A=AT: '\n'.join('%d\n%s --> %s\n%s\n' % (i + 1, clock(a), clock(b), t) for i, ((a, b), t) in enumerate(zip(A, L)))
    (d / 'chapters.json').write_text('{"duration":16,"srtOffset":2.4}')
    media = '{\n  "_": "메모",\n  "audioOffset": { "ko": 0, "en": 0, "ja": 0, "zh-TW": 0, "zh-CN": 0 }\n}\n'
    (d / 'media.json').write_text(media, 'utf-8')
    (d / 'player.js').write_text("var BASE='demo/',V='?v=1';")
    (root / 'specials' / 'demo-3d.html').write_text('<script src="demo/player.js?v=1"></script>')
    for l in LANGS:
        (d / (l + '.srt')).write_text(srt(TXT[l]), 'utf-8')
        (d / ('i18n-%s.json' % l)).write_text(json.dumps({'title': TXT[l][4].split('\n')[0]}, ensure_ascii=False), 'utf-8')
    table = {'tone': {'type': 'tone', 'voices': {'*': {'voice': 'tone'}}}, 'dry': {'type': 'tone', 'test': True, 'voices': {'*': {'voice': 'tone'}}}}
    res = []

    def want(name, good, extra=''):
        res.append(bool(good)); say('  %s %s %s' % ('통과' if good else '실패', name, extra))
    global say
    real, say = say, lambda *a: None
    try:
        code, rows = run(root, 'demo', LANGS, 'tone', False, table)
        first = {l: (d / 'audio' / l.lower() / 'narration.mp3').read_bytes() for l in LANGS}
        shutil.rmtree(root / 'narration_out')
        code2, _ = run(root, 'demo', LANGS, 'tone', False, table)
        again = {l: (d / 'audio' / l.lower() / 'narration.mp3').read_bytes() for l in LANGS}
        code3, _ = run(root, 'demo', LANGS, 'tone', True, table)
    finally:
        say = real
    want('5개국어 제작 PASS', code == 0, '; '.join(x for r in rows for x in r['bad']))
    want('처음부터 다시 만들어도 같은 파일', code2 == 0 and first == again)
    want('--check-only PASS', code3 == 0)
    m = json.loads((d / 'media.json').read_text('utf-8'))
    want('audioOffset 5개 갱신, 메모 보존', m == {'_': '메모', 'audioOffset': {l: 2.4 for l in LANGS}}, str(m))
    want('?v= 는 한 번만 올림', "?v=2'" in (d / 'player.js').read_text() and 'player.js?v=2"' in (root / 'specials' / 'demo-3d.html').read_text())
    mp3, good = d / 'audio' / 'ko' / 'narration.mp3', first['ko']

    def broken(name, args, expect):
        nonlocal_say(False)
        mp3.write_bytes(good)
        if args is not None:
            t = root / 'x.mp3'
            ff(['-v', 'error', '-i', mp3] + args + ['-f', 'mp3', t]); mp3.write_bytes(t.read_bytes())
        c, r = run(root, 'demo', ['ko'], 'tone', True, table)
        nonlocal_say(True)
        want('잡음: ' + name, c == 1 and any(re.search(expect, b) for b in r[0]['bad']), '→ ' + ('; '.join(r[0]['bad'])[:110] or '놓침'))

    def nonlocal_say(on):
        globals()['say'] = real if on else (lambda *a: None)
    enc = ['-c:a', 'libmp3lame', '-b:a', '128k', '-ar', '48000', '-ac', '1']
    broken('훅 첫 0.4초 잘림', ['-af', "volume=0:enable='lt(t,2.8)'"] + enc, '훅')
    broken('엔딩 잘림', ['-t', '13.6'] + enc, '엔딩')
    broken('0.3초 밀림', ['-af', 'adelay=300'] + enc, '타임코드|목소리가 없음')
    broken('0.15초 당겨짐', ['-af', 'atrim=0.15,asetpts=PTS-STARTPTS,apad=pad_dur=0.15'] + enc, '타임코드')
    broken('한 문장 빠짐', ['-af', "volume=0:enable='between(t,9.4,11.6)'"] + enc, '목소리가 없음')
    broken('6 dB 작음', ['-af', 'volume=-6dB'] + enc, 'LUFS')
    broken('피크 넘침', ['-af', 'volume=5dB'] + enc, 'dBTP')
    broken('44.1 kHz 스테레오', ['-c:a', 'libmp3lame', '-b:a', '128k', '-ar', '44100', '-ac', '2'], '형식')
    mp3.write_bytes(good)
    (d / 'media.json').write_text(media, 'utf-8')
    broken('audioOffset 이 옛 값', None, 'audioOffset')
    nonlocal_say(False)
    (d / 'ko.srt').write_text(srt(TXT['ko'], [(2.4, 5.3), (5.0, 7.6)] + AT[2:]), 'utf-8')
    c, r = run(root, 'demo', ['ko'], 'tone', False, table)
    nonlocal_say(True)
    want('잡음: 자막 겹침', c == 1 and '겹침' in r[0]['bad'][0])
    nonlocal_say(False)
    (d / 'ko.srt').write_text(srt([TXT['ko'][0], '가' * 160] + TXT['ko'][2:]), 'utf-8')
    c, r = run(root, 'demo', ['ko'], 'tone', False, table)
    same = mp3.read_bytes() == good
    nonlocal_say(True)
    want('잡음: 자리에 안 들어가는 긴 문장, 원래 MP3 는 그대로', c == 1 and same and any('한도' in b for b in r[0]['bad']))
    nonlocal_say(False)
    (d / 'ko.srt').write_text(srt(TXT['ko']), 'utf-8')
    mp3.write_bytes(b'')
    c0, _ = run(root, 'demo', ['ko'], 'tone', True, table)
    c, r = run(root, 'demo', ['ko'], 'dry', False, table)
    nonlocal_say(True)
    want('0바이트 자리표시는 대기(2)', c0 == 2)
    want('시험용 엔진은 사이트 파일을 덮어쓰지 않음', c == 0 and mp3.stat().st_size == 0)
    nonlocal_say(False)
    (d / 'ko.srt').unlink()
    (d / 'script.json').write_text(json.dumps([dict(start=a, end=b, text={'ko': t}) for (a, b), t in zip(AT, TXT['ko'])], ensure_ascii=False), 'utf-8')
    c, r = run(root, 'demo', ['ko'], 'tone', False, table)
    nonlocal_say(True)
    want('대본 JSON 으로 만들면 .srt 도 생김', c == 0 and (d / 'ko.srt').exists() and [x['t'] for x in parse_srt((d / 'ko.srt').read_text('utf-8'))] == TXT['ko'])
    shutil.rmtree(root)
    say('자가 점검 %d/%d' % (sum(res), len(res)))
    return 0 if all(res) else 1


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--work', help='specials/ 아래 작품 폴더 이름')
    p.add_argument('--lang', default=','.join(LANGS), help='쉼표로 나눔 (기본: 5개국어 전부)')
    p.add_argument('--check-only', action='store_true', help='만들지 않고 검사만')
    p.add_argument('--engine', default=ENGINE, help='voices.json 의 엔진 이름 (기본: %s, 키 없음)' % ENGINE)
    p.add_argument('--selftest', action='store_true')
    a = p.parse_args()
    for t in ('ffmpeg', 'ffprobe'):
        if not shutil.which(t):
            raise Stop(t + ' 가 없습니다. 윈도우 winget install ffmpeg · 맥 brew install ffmpeg · 우분투 sudo apt install ffmpeg')
    if a.selftest:
        return selftest()
    if not a.work:
        p.error('--work 가 필요합니다')
    low = {l.lower(): l for l in LANGS}
    L = [low.get(x.strip().replace('_', '-').lower()) or x for x in a.lang.split(',') if x.strip()]
    if not L or [x for x in L if x not in LANGS]:
        raise Stop('모르는 언어: %s (쓸 수 있는 것: %s)' % (a.lang, ', '.join(LANGS)))
    here = Path(__file__).resolve().parent
    return run(here.parent, a.work, list(dict.fromkeys(L)), a.engine, a.check_only, json.loads((here / 'voices.json').read_text('utf-8'))['engines'])[0]


if __name__ == '__main__':
    try:
        sys.exit(main())
    except Stop as e:
        print('중단: %s' % e, file=sys.stderr)
        sys.exit(3)
