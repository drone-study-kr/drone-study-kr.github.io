#!/usr/bin/env python3
"""우산노트 낭독 제작기. 자막(.srt)을 5개국어 음성으로 만들고, 같은 규격으로 마스터링하고, 검사까지 한 번에 한다.

  python scripts/build_narration.py --work stardust --lang ko,en,ja,zh-TW,zh-CN                만들기 → 검사 → 통과한 언어만 덮어쓰기
  python scripts/build_narration.py --work stardust --lang ko,en,ja,zh-TW,zh-CN --check-only   이미 있는 MP3·자막만 검사(아무것도 고치지 않음)
  python scripts/build_narration.py --selftest                                                 인터넷 없이 끝까지 돌려 보고, 일부러 망친 파일을 잡는지 확인

2+1 대화형 (Gemini TTS · 묻는 사람과 답하는 사람 + 핵심 정리 1명)
  python scripts/build_narration.py --work stardust --engine gemini-2p1 --sample   앞 30초만. 기본 낭독과 나란히 듣는 compare.html 까지. 사이트 파일은 건드리지 않음
  python scripts/build_narration.py --work stardust --engine gemini-2p1            전편. 규격과 검사는 기본 엔진과 같다
  키는 환경 변수 GEMINI_API_KEY 로만 읽는다(파일·보고서·화면에 남기지 않음).  PowerShell: $env:GEMINI_API_KEY="키"   맥·리눅스: export GEMINI_API_KEY="키"
  대본 specials/<work>/dialogue.json : {"blocks":[{"t":[시작,끝],"keep":true}, {"t":[시작,끝],"turns":[{"who":"guest","ko":"…","en":"…"}]}]}
      시각은 자막 시간축(초). who = guest(묻고 반응) · host(답) · recap(핵심 정리). keep 은 그 시각의 원래 자막을 한 글자도 바꾸지 않고 recap 이 읽는다.
      첫 자막(훅)과 마지막 사건의 자막(엔딩)은 반드시 keep. 전편은 모든 사건에 대본이 있어야 시작한다(없으면 호출 0회로 멈춤)
      전편이 PASS 하면 화면 자막(<lang>.srt)도 대화 대본으로 바뀐다. 말과 자막이 같아야 하기 때문이다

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
import argparse, asyncio, base64, hashlib, html, json, math, os, re, shutil, subprocess, sys, tempfile, threading, time, urllib.error, urllib.request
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


# ───────────── 2+1 대화형: Gemini TTS ─────────────
WHO = {'guest': '질문', 'host': '대답', 'recap': '정리'}
PACE = {'ko': 6.2, 'ja': 7.0, 'zh-TW': 4.6, 'zh-CN': 4.6}     # 1초에 읽는 글자 수(어림). 자리 나누기와 문장 경계 찾기에만 쓴다


def weight(lang, t):
    return max(.45, len(t.split()) / 2.6 if lang == 'en' else len(re.sub(r'[\s\W]', '', t)) / PACE[lang])


def load_dialogue(d, lang, off, dur, beats, sample=0):
    """dialogue.json → 자막과 같은 꼴 [{a,b,t,who}]. beats 는 사건이 시작하는 시각(자막 시간축)"""
    f = d / 'dialogue.json'
    if not f.exists():
        raise Stop('2+1 대화 대본이 없음: specials/%s/dialogue.json (형식은 --help)' % d.name)
    org, _ = load_cues(d, lang)
    if sample:
        org = [c for c in org if c['b'] <= off + sample]
    out, last, spans, miss = [], 0, [], 0
    for n, b in enumerate(json.loads(f.read_text('utf-8-sig')).get('blocks') or [], 1):
        t0, t1 = map(float, b['t'])
        if sample and t1 > off + sample:
            break
        if t0 < last - .001 or t1 <= t0:
            raise Stop('dialogue.json %d번째 묶음: 시각 %s 이 앞 묶음과 겹치거나 거꾸로임' % (n, b['t']))
        last = t1
        spans.append((t0, t1))
        if b.get('keep'):
            K = [dict(c, who='recap', keep=True) for c in org if t0 - .1 <= c['a'] < t1]
            if not K:
                raise Stop('dialogue.json %d번째 묶음: keep 자리 %s 에 원래 자막이 없음' % (n, b['t']))
            out += K
            continue
        U = b.get('turns') or []
        if [u for u in U if u.get('who') not in WHO] or not U:
            raise Stop('dialogue.json %d번째 묶음: who 는 %s 가운데 하나여야 함' % (n, ' · '.join(WHO)))
        miss += sum(not u.get(lang) for u in U)
        if miss:
            continue
        W = [weight(lang, u[lang]) for u in U]
        k, t = (t1 - t0 - .12 * (len(U) - 1)) / sum(W), t0
        for u, w in zip(U, W):
            out.append(dict(a=round(t, 3), b=round(t + w * k, 3), t=u[lang], who=u['who'], style=u.get('style')))
            t += w * k + .12
    if miss:
        raise Stop('dialogue.json 에 %s 대사가 %d줄 비어 있음' % (lang, miss))
    kept = [c['t'] for c in out if c.get('keep')]
    if not out or not org or not out[0].get('keep') or out[0]['t'] != org[0]['t']:
        raise Stop('훅(첫 자막)은 원문 그대로여야 함: dialogue.json 첫 묶음을 "keep": true 로 두세요')
    if not sample:
        ev = [b for b in beats if b <= org[-1]['a'] + .1]
        lost = [b for b in ev if not any(t0 - .5 <= b <= t1 for t0, t1 in spans)]
        if lost:
            raise Stop('대화 대본이 사건 %d개 가운데 %d개에만 있음(다음 빈 자리 %.1f초). 전편은 대본을 모두 채운 뒤에 만듭니다. 지금은 --sample 로 들어 보세요' % (len(ev), len(ev) - len(lost), lost[0]))
        end = [c['t'] for c in org if c['a'] >= (ev[-1] if ev else org[-1]['a']) - .1]
        if kept[-len(end):] != end or not out[-1].get('keep'):
            raise Stop('엔딩은 원문 그대로여야 함: 마지막 사건의 자막 %d개를 "keep": true 묶음에 넣으세요' % len(end))
    return out


def split_turns(x, W):
    """이어 읽은 소리를 말차례 수만큼 나눈다. 쉼이 길고, 나눈 길이가 글 길이와 어울리는 경계를 고른다. [(처음, 끝)] 또는 None"""
    a, b = bounds(x)
    n = len(W)
    if n == 1:
        return [(a, b)]
    e = env(x)
    q = np.concatenate([[0], (e < max(-60, np.percentile(e, 95) - 36)).astype(int), [0]])
    Q = [(u * HOP, v * HOP + HOP) for u, v in zip(np.flatnonzero(np.diff(q) == 1), np.flatnonzero(np.diff(q) == -1)) if u * HOP > a and v * HOP < b and (v - u) * HOP >= .12 * SR]
    if len(Q) < n - 1:
        return None
    k = max(.1, (b - a - sum(sorted((v - u for u, v in Q), reverse=True)[:n - 1])) / SR / sum(W))
    cost = lambda i, m: 6 * math.log(max(.05, m / SR) / (W[i] * k + .1)) ** 2
    best = {-1: (0., ())}
    for i in range(n - 1):
        cur = {}
        for j, (u, v) in enumerate(Q):
            c = [(z[0] + cost(i, u - (Q[p][1] if p >= 0 else a)), p) for p, z in best.items() if p < j and .3 < (u - (Q[p][1] if p >= 0 else a)) / SR / (W[i] * k + .1) < 3]
            if c:
                m, p = min(c)
                cur[j] = (m - 2 * min(1.2, (v - u) / SR), best[p][1] + (j,))
        if not cur:
            return None
        best = cur
    path = min((z[0] + cost(n - 1, b - Q[p][1]), z[1]) for p, z in best.items())[1]
    st, en = [a] + [Q[j][1] for j in path], [Q[j][0] for j in path] + [b]
    return list(zip(st, en))


class Gemini:
    """2+1. 한 번의 호출에는 목소리가 둘까지라, 주고받는 둘은 함께 읽히고(호흡이 이어짐) 정리하는 한 명은 따로 읽힌다"""
    last = 0.0

    def __init__(s, name, lang, cache, cfg):
        s.cfg, s.name, s.lang, s.cache, s.speed, s.new, s.hit = cfg, name, lang, cache, 1.0, 0, 0
        s.v = {'voice': ' + '.join('%s %s' % (WHO[w], cfg['cast'][w]['voice']) for w in WHO), 'rate': '대화 속도'}
        s.odd = []

    def body(s, U):
        who = list(dict.fromkeys(u['who'] for u in U))
        T = []
        for k, u in enumerate(U):
            m = {'type': 'speech_metadata'}
            if len(who) > 1:
                m['speaker'] = u['who'].title()
            if u.get('style') or s.cfg['cast'][u['who']].get('style'):
                m['style'] = u.get('style') or s.cfg['cast'][u['who']]['style']
            T.append({'type': 'text', 'text': u['say'] + (' <long pause>' if k < len(U) - 1 else ''), 'annotations': [m]})
        voice = lambda w: s.cfg['cast'][w]['voice']
        sc = [{'voice': voice(who[0])}] if len(who) == 1 else {'mode': 'conversational', 'speakers': [{'speaker': w.title(), 'voice': voice(w)} for w in who]}
        return {'model': s.cfg['model'], 'input': [{'type': 'user_input', 'content': T}], 'response_format': {'type': 'audio'}, 'generation_config': {'speech_config': sc}}

    def call(s, body):
        key = os.environ.get(s.cfg['key_env'], '').strip()
        again = ' 받아 둔 음성은 남아 있어 같은 명령으로 이어집니다. 키 없이 만들려면 --engine 을 빼세요.'
        if not key:
            raise Stop('환경 변수 %s 가 없습니다. PowerShell: $env:%s="키" · 맥·리눅스: export %s="키" 를 먼저 실행하세요(파일에는 적지 마세요). 키 없이 만들려면 --engine 을 빼세요.' % ((s.cfg['key_env'],) * 3))
        slow, why = s.cfg.get('wait', 1), ''
        for n in range(4):
            time.sleep(max(0, Gemini.last + 60 / s.cfg.get('per_minute', 3) + 1 - time.time()) * slow)
            Gemini.last = time.time()
            rq = urllib.request.Request(s.cfg['url'], json.dumps(body, ensure_ascii=False).encode(), {'Content-Type': 'application/json', 'x-goog-api-key': key})
            try:
                with urllib.request.urlopen(rq, timeout=300) as r:
                    return json.loads(r.read())
            except urllib.error.HTTPError as e:
                t = e.read().decode('utf8', 'replace').replace(key, '***')
                brief = re.sub(r'\s+', ' ', (re.search(r'"message"\s*:\s*"((?:[^"\\]|\\.)*)', t) or [0, t])[1])[:180]
                if e.code == 429:
                    if re.search(r'per[ _]?day|daily|limit: 0\b', t, re.I):
                        raise Stop('Gemini 하루 한도를 다 썼습니다. 미국 태평양 시각 자정(한국 시각 겨울 오후 5시, 여름 오후 4시)이 지나면 풀립니다.' + again)
                    m = re.search(r'retryDelay"\s*:\s*"([\d.]+)s|retry in ([\d.]+)s', t)
                    why, pause = 'Gemini 분당 한도에 계속 걸립니다. 몇 분 뒤 다시 실행하세요.', float(m.group(1) or m.group(2)) + 1 if m else 61
                    say('  분당 한도. %d초 기다립니다…' % pause)
                elif e.code in (401, 403) or re.search(r'api[_ ]key', t, re.I):
                    raise Stop('Gemini 가 키를 받아 주지 않습니다(HTTP %d). %s 값과 키의 사용 권한을 확인하세요.' % (e.code, s.cfg['key_env']))
                elif e.code < 500:
                    raise Stop('Gemini 가 요청을 거절했습니다(HTTP %d): %s  모델 이름은 scripts/voices.json 의 model 에서 바꿉니다.' % (e.code, brief))
                else:
                    why, pause = 'Gemini 서버 오류(HTTP %d)가 이어집니다. 잠시 뒤 다시 실행하세요.' % e.code, 4 * 2 ** n
            except (OSError, ValueError) as e:                # 접속 실패·시간 초과·잘린 답
                why, pause = 'Gemini 에 연결하지 못했습니다(%s). 인터넷 연결이나 방화벽을 확인하세요.' % str(getattr(e, 'reason', '') or type(e).__name__).replace(key, '***')[:120], 2 * 2 ** n
            if n < 3:
                time.sleep(min(pause, 90) * slow)
        raise Stop(why + again)

    def read(s, U):
        """말차례 묶음 하나 → 말차례마다 (소리, 앞 여유)"""
        body, W = s.body(U), [weight(s.lang, u['say']) for u in U]
        k = hashlib.sha256(json.dumps([s.cfg['url'], body], sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:20]
        f = s.cache / ('2p1-%s.wav' % k)
        for n in range(2):
            if f.exists():
                s.hit += n == 0
            else:
                J, D = s.call(body), []

                def find(o):
                    if isinstance(o, dict):
                        if isinstance(o.get('data'), str) and (o.get('type') == 'audio' or 'audio' in str(o.get('mime_type') or o.get('mimeType'))):
                            D.append((o['data'], str(o.get('mime_type') or o.get('mimeType') or '')))
                        for v in o.values():
                            find(v)
                    elif isinstance(o, list):
                        for v in o:
                            find(v)
                find(J)
                s.new += 1
                if D:
                    raw = base64.b64decode(D[-1][0])
                    if raw[:4] != b'RIFF':                    # 머리글 없는 PCM
                        m = re.search(r'rate=(\d+)', D[-1][1])
                        raw = ff(['-v', 'error', '-f', 's16le', '-ar', m.group(1) if m else 24000, '-ac', 1, '-i', '-', '-f', 'wav', '-'], raw).stdout
                    write_atomic(f, raw)
            if f.exists():
                x = decode(f)
                try:
                    P = split_turns(x, W)
                except Stop:
                    P = None
                if P and sum(b - a for a, b in P) / SR > .45 * sum(W):
                    tot = sum(b - a for a, b in P) / SR / sum(W)
                    s.odd += [u['no'] for u, (a, b), w in zip(U, P, W) if not .5 < (b - a) / SR / w / tot < 2]
                    out = []
                    for a, b in P:
                        h = min(a, int(PAD * SR))
                        i, j = bounds(x[a - h:b])
                        z = x[a - h + max(0, i - h):a - h + j]
                        out.append([z, min(i, h)])
                    return out
                os.replace(f, f.with_suffix('.bad.wav'))      # 말이 중간에 끊겼거나 경계를 못 찾음 → 한 번만 다시
        raise Stop('Gemini 음성이 대본과 맞지 않습니다(말이 끊겼거나 문장 경계를 찾지 못함). 받은 소리: %s' % f.with_suffix('.bad.wav').name)

    def batches(s, U):
        """대화끼리, 정리끼리 모아 한 호출에 말 150초 안쪽으로"""
        out = []
        for g in (('guest', 'host'), ('recap',)):
            cur, sec = [], 0
            for u in U:
                if u['who'] in g:
                    w = weight(s.lang, u['say'])
                    if cur and sec + w > 150:
                        out.append(cur); cur, sec = [], 0
                    cur.append(u); sec += w
            if cur:
                out.append(cur)
        return out

    def speak(s, C, title, swap):
        U = []
        for i, c in enumerate(C):
            t = spoken(c, s.lang, title, swap)
            U.append(dict(no=i + 1, who=c['who'], style=c.get('style'), say=t + ('。' if s.lang in ('ja', 'zh-TW', 'zh-CN') else '.') if re.search(r'[\w%)）]$', t) else t))
        B, S = s.batches(U), [None] * len(U)
        say('  말차례 %d개 → Gemini 호출 최대 %d회(받아 둔 것은 다시 부르지 않음)' % (len(U), len(B)))
        for b in B:
            for u, z in zip(b, s.read(b)):
                S[u['no'] - 1] = z + [False]
        for w in WHO:                                         # 따로 받은 목소리끼리 크기를 맞춘다
            I = [i for i, u in enumerate(U) if u['who'] == w]
            if I:
                e = np.concatenate([env(S[i][0]) for i in I])
                g = 10 ** ((-22 - 10 * math.log10(np.mean(10 ** (e[e > e.max() - 30] / 10)))) / 20)
                for i in I:
                    S[i][0] = (S[i][0] * g).astype('f4')
        return S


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
def run(root, work, langs, engine, check, table, sample=0):
    duo = table.get(engine, {}).get('type') == 'gemini-2p1' and not check
    d = root / 'specials' / work
    if not re.fullmatch(r'[\w-]+', work) or not d.is_dir():
        raise Stop('작품 폴더가 없음: specials/%s' % work)
    ch = json.loads((d / 'chapters.json').read_text('utf-8')) if (d / 'chapters.json').exists() else {}
    off, dur = float(ch.get('srtOffset', 0)), float(ch.get('duration', 0))
    media = json.loads((d / 'media.json').read_text('utf-8')) if (d / 'media.json').exists() else {}
    beats = [b + off for c in ch.get('chapters', []) for b in [c['start']] + c.get('beats', [])]
    events = [b + off for c in ch.get('chapters', []) for b in c.get('beats', [])]
    out = root / 'narration_out' / work
    cache = out / 'cache'
    if sample:                                                # 앞부분만. 결과는 sample/ 에만 둔다
        dur, out = float(sample), out / 'sample'
    out.mkdir(parents=True, exist_ok=True)
    (root / 'narration_out' / '.gitignore').write_text('*\n')
    rows, changed = [], []
    for l in langs:
        mp3 = d / 'audio' / l.lower() / 'narration.mp3'
        R = dict(lang=l, bad=[], note=[], state='')
        rows.append(R)
        try:
            C, src = (load_dialogue(d, l, off, dur, events, sample), d / 'dialogue.json') if duo else load_cues(d, l)
            if sample and not duo:
                C = [c for c in C if c['b'] <= off + sample]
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
                V = Gemini(engine, l, cache, table[engine]) if duo else Voice(engine, l, cache, table)
                say('[%s] %s · %s · 속도 %s · 피치 %s · 자막 %d개' % (l, engine, V.v['voice'], V.v.get('rate', '기본'), V.v.get('pitch', '기본'), len(C)))
                tf = d / ('i18n-%s.json' % l)
                title = json.loads(tf.read_text('utf-8')).get('title') if tf.exists() else None
                total = dur + off if dur else C[-1]['b'] + 1.0
                sj = d / 'say.json'
                swap = (json.loads(sj.read_text('utf-8')).get(l) or []) if sj.exists() else []
                S = V.speak(C, title, swap) if duo else speak(C, l, V, title, swap)
                old, C = C, retime(C, S, total, beats)
                moved = [(k + 1, max(abs(a['a'] - b['a']), abs(a['b'] - b['b']))) for k, (a, b) in enumerate(zip(old, C)) if a['a'] != b['a'] or a['b'] != b['b']]
                ref, T, bad = assemble(C, S, V, total)
                tmp = out / ('%s.BLOCK.mp3' % l.lower())
                n = master(ref, tmp)
                R.update(verify(tmp, C, off, dur, ref, T))
                R['bad'] = bad + R['bad']
                R['engine'], R['voice'], R['speed'], R['offset'] = engine, V.v['voice'], max(z['speed'] / V.speed for z in T), off
                R['cue'], R['lines'] = T, [[c.get('who', ''), c['a'], c['t']] for c in C]
                if duo and V.odd:
                    R['note'].append('길이가 글과 어울리지 않아 들어 볼 곳: %s번' % ', '.join(map(str, sorted(V.odd))))
                if moved and not duo:
                    R['moved'] = {str(k): [round(C[k - 1]['a'], 3), round(C[k - 1]['b'], 3)] for k, _ in moved}
                    R['note'].append('말에 맞춰 자막 시각을 옮김 %d개(최대 %.2f초): %s번' % (len(moved), max(m for _, m in moved), ', '.join(str(k) for k, _ in moved[:16])))
                fast = [z for z in T if SPEED_NOTE * V.speed < z['speed'] <= SPEED_MAX]
                if fast:
                    R['note'].append('자리가 좁아 빠르게 읽은 자막 %d개(최대 %.2f배): %s번' % (len(fast), max(z['speed'] / V.speed for z in fast), ', '.join(str(z['i'] + 1) for z in fast[:12])))
                R['note'].append('음성 새로 %d · 캐시 %d, 마스터링 %d회' % (V.new, V.hit, n))
                if sample:
                    os.replace(tmp, out / ('%s.%s.mp3' % (l.lower(), engine)))
                    write_atomic(out / ('%s.%s.srt' % (l.lower(), engine)), '\n'.join('%d\n%s --> %s\n%s\n' % (k + 1, clock(c['a']), clock(c['b']), c['t']) for k, c in enumerate(C)))
                elif not R['bad']:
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
    if sample:
        text = text.replace('· 제작\n', '· 앞 %d초 샘플 · %s\n' % (sample, engine), 1).replace('작품: 본편', '샘플: 앞', 1)
    tag = '-' + engine if sample else ''
    write_atomic(out / ('report%s.md' % tag), text)
    write_atomic(out / ('report%s.json' % tag), json.dumps(rows, ensure_ascii=False, indent=1))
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


def compare(root, work, runs, sample):
    """두 엔진의 앞부분을 같은 자리에서 바꿔 들을 수 있는 쪽. 더블클릭으로 열린다"""
    d, e, sec = root / 'narration_out' / work / 'sample', html.escape, []
    for l in dict.fromkeys(r['lang'] for _, R in runs for r in R):
        col = []
        for name, R in runs:
            r = next((r for r in R if r['lang'] == l), None)
            if not r or not r.get('lines'):
                col.append('<div class="c"><h3>%s</h3><p class="x">%s</p></div>' % (e(name), e('; '.join(r['bad']) if r else '')))
                continue
            col.append('<div class="c"><h3>%s <small>%s</small></h3><audio controls preload="auto" src="%s.%s.mp3"></audio><p class="m">%s · %.1f LUFS · %.2f dBTP · 오차 최대 %.3f초</p><ol>%s</ol></div>' % (
                e(name), e(r['voice']), l.lower(), e(name), e(r['state']), r['lufs'], r['tp'], r['max'] or 0,
                ''.join('<li data-a="%.2f"><b>%s</b>%s</li>' % (a, e(WHO.get(w, '')), e(t.replace('\n', ' '))) for w, a, t in r['lines'])))
        sec.append('<section><h2>%s</h2><button type="button">같은 자리에서 바꿔 듣기</button><div class="g">%s</div></section>' % (l, ''.join(col)))
    page = '''<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>낭독 비교 · %s</title>
<style>:root{color-scheme:light dark}body{font:16px/1.6 system-ui,sans-serif;max-width:1000px;margin:0 auto;padding:16px}.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px;margin-top:12px}audio{width:100%%}h3{margin:0 0 8px}small,.m{font-weight:400;font-size:13px;opacity:.75}ol{padding:0;list-style:none}li{padding:6px 8px;border-radius:6px}li.on{background:#c9a22740}b{display:inline-block;min-width:44px;font-size:13px}button{font:inherit;min-height:44px;padding:0 16px}.x{color:#c0392b}</style>
<h1>앞 %d초 낭독 비교 · %s</h1><p>듣기용 파일입니다. 사이트에는 올라가지 않습니다.</p>%s
<script>document.querySelectorAll('section').forEach(function(s){var A=[].slice.call(s.querySelectorAll('audio')),k=0;
A.forEach(function(a,i){a.onplay=function(){document.querySelectorAll('audio').forEach(function(b){if(b!==a)b.pause()});k=i};a.ontimeupdate=function(){var L=a.parentNode.querySelectorAll('li'),n=-1;L.forEach(function(x,j){if(+x.dataset.a<=a.currentTime+.05)n=j});L.forEach(function(x,j){x.className=j===n?'on':''})}});
var b=s.querySelector('button');if(A.length<2)b.hidden=true;b.onclick=function(){var t=A[k].currentTime;A[k].pause();k=(k+1)%%A.length;A[k].currentTime=t;A[k].play()}})</script></html>''' % (e(work), sample, e(work), ''.join(sec))
    write_atomic(d / 'compare.html', page)
    return d / 'compare.html'


def selftest_duo(root, d, want, loud):
    """2+1. 이 컴퓨터에 띄운 모의 Gemini 로 요청 모양, 자르기, 한도·접속·키 오류 안내를 확인한다"""
    import http.server
    KEY, M = 'selftest-key-0000', dict(mode='ok', n=0, seen=[])

    class H(http.server.BaseHTTPRequestHandler):
        def log_message(s, *a):
            pass

        def do_POST(s):
            q = json.loads(s.rfile.read(int(s.headers['Content-Length'])))
            M['n'] += 1; M['seen'].append((s.path, s.headers.get('x-goog-api-key'), q))
            first, code, o = M['n'] == 1, 200, None
            err = lambda c, m, **k: (c, {'error': dict({'code': c, 'message': m}, **k)})
            if M['mode'] == 'day':
                code, o = err(429, 'Quota exceeded for metric: generate_requests_per_model_per_day, limit: 10')
            elif M['mode'] == 'minute' and first:
                code, o = err(429, 'slow down', details=[{'retryDelay': '1s'}])
            elif M['mode'] == 'down' or M['mode'] == 'blip' and first:
                code, o = err(503, 'overloaded')
            elif M['mode'] == 'badkey':
                code, o = err(400, 'API key not valid: ' + KEY)
            if not o:
                T, x, t = q['input'][0]['content'], [np.zeros(SR // 5, 'f4')], root / 'mock.wav'
                for k, z in enumerate(T[:1] if M['mode'] == 'cut' and first else T):
                    tone_say(None, None, z['text'].replace(' <long pause>', ''), t)
                    y = tempo(decode(t), .6); i, j = bounds(y)
                    x += [y[i:j], np.zeros(int((.35 + .1 * (k % 5)) * SR), 'f4')]
                w = ff(['-v', 'error', '-f', 'f32le', '-ar', SR, '-ac', 1, '-i', '-', '-ar', 24000, '-f', 'wav', '-'], np.concatenate(x).tobytes()).stdout
                o = {'steps': [{'type': 'thought'}, {'type': 'model_output', 'content': [{'type': 'audio', 'mime_type': 'audio/wav', 'data': base64.b64encode(w).decode()}]}]}
            b = json.dumps(o).encode()
            s.send_response(code); s.send_header('Content-Length', str(len(b))); s.end_headers(); s.wfile.write(b)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    os.environ['no_proxy'] = os.environ['NO_PROXY'] = '127.0.0.1,' + os.environ.get('no_proxy', '')
    cfg = dict(type='gemini-2p1', key_env='SELFTEST_GEMINI_KEY', url='http://127.0.0.1:%d/v1beta/interactions' % srv.server_port, model='m', per_minute=6e6, wait=0,
               cast={'guest': dict(voice='Kore', style='curious'), 'host': dict(voice='Charon'), 'recap': dict(voice='Orus')})
    table = {'duo': cfg}
    (d / 'script.json').unlink()
    (d / 'chapters.json').write_text('{"duration":16,"srtOffset":2.4,"chapters":[{"start":3,"beats":[3.6,10.6]}]}')
    turns = [dict(who='guest', ko='별은 언제 켜져요?', en='When do stars ignite?'), dict(who='host', ko='수소가 모이면요', en='Once hydrogen gathers'), dict(who='recap', ko='그때 별이 켜집니다', en='Then a star ignites')]
    J = {'blocks': [{'t': [2.4, 5.3], 'keep': True}, {'t': [6.0, 11.5], 'turns': turns}, {'t': [13.0, 17.0], 'keep': True}]}
    org = {l: (d / (l + '.srt')).read_text('utf-8') for l in ('ko', 'en')}
    mp3 = d / 'audio' / 'ko' / 'narration.mp3'

    def go(mode, J=J, langs=('ko',), sample=0, key=KEY, clean=True, bad=None):
        M.update(mode=mode, n=0, seen=[])
        if clean:
            shutil.rmtree(root / 'narration_out', ignore_errors=True)
        for l in org:
            (d / (l + '.srt')).write_text(org[l], 'utf-8')
        mp3.write_bytes(b'')
        (d / 'dialogue.json').write_text(json.dumps(J, ensure_ascii=False), 'utf-8')
        os.environ.pop('SELFTEST_GEMINI_KEY', None)
        if key:
            os.environ['SELFTEST_GEMINI_KEY'] = key
        loud(False)
        try:
            c, r = run(root, 'demo', list(langs), 'duo', False, {'duo': dict(cfg, **(bad or {}))}, sample)
        finally:
            loud(True)
        return c, r[0], '; '.join(r[0]['bad'])
    c, r, b = go('ok', langs=('ko', 'en'))
    q = [x[2]['generation_config']['speech_config'] for x in M['seen']]
    want('2+1 전편 PASS (ko·en, 호출 4회)', c == 0 and M['n'] == 4 and mp3.stat().st_size > 0, b)
    want('2+1 요청: 대화는 두 목소리, 정리는 한 목소리', q[0]['speakers'] == [{'speaker': 'Guest', 'voice': 'Kore'}, {'speaker': 'Host', 'voice': 'Charon'}] and q[1] == [{'voice': 'Orus'}] and all(x[1] == KEY for x in M['seen']))
    cap = parse_srt((d / 'ko.srt').read_text('utf-8'))
    want('2+1 화면 자막 = 읽은 말, 훅·엔딩 원문 그대로', [x['t'] for x in cap] == [parse_srt(org['ko'])[0]['t']] + [u['ko'] for u in turns] + [parse_srt(org['ko'])[-1]['t']])
    n = M['n']; c, r, b = go('down', clean=False)
    want('2+1 받아 둔 음성은 다시 부르지 않음', c == 0 and M['n'] == 0, b)
    c, r, b = go('ok', sample=12)
    want('2+1 샘플은 사이트 파일을 건드리지 않음', c == 0 and mp3.stat().st_size == 0 and (d / 'ko.srt').read_text('utf-8') == org['ko'] and (root / 'narration_out/demo/sample/ko.duo.mp3').exists(), b)
    loud(False); pg = compare(root, 'demo', [('duo', [r])], 12).read_text('utf-8'); loud(True)
    want('비교 쪽에 소리와 대본', 'ko.duo.mp3' in pg and turns[0]['ko'] in pg)
    for mode, name, rx in (('minute', '분당 한도는 기다렸다 이어 감', ''), ('blip', '서버 오류 한 번은 이어 감', ''), ('cut', '끊긴 음성은 다시 받음', '')):
        c, r, b = go(mode)
        want('2+1 ' + name, c == 0 and M['n'] == 3, b)
    for name, kw, rx, calls in (('하루 한도 안내', dict(mode='day'), '하루 한도.*오후 5시.*이어집니다', 1), ('서버 장애 안내', dict(mode='down'), '서버 오류', 4), ('키 없음 안내', dict(mode='ok', key=''), 'SELFTEST_GEMINI_KEY 가 없습니다', 0),
                                ('잘못된 키 안내', dict(mode='badkey'), '키를 받아 주지', 1), ('접속 실패 안내', dict(mode='ok', bad=dict(url='http://127.0.0.1:9/x')), '연결하지 못했습니다', 0),
                                ('대본이 덜 됐으면 호출 0회', dict(mode='ok', J={'blocks': [J['blocks'][0], J['blocks'][2]]}), '사건 2개 가운데 1개', 0),
                                ('훅을 바꾸면 멈춤', dict(mode='ok', J={'blocks': [dict(t=[2.4, 5.3], turns=turns)] + J['blocks'][1:]}), '훅', 0), ('엔딩을 바꾸면 멈춤', dict(mode='ok', J={'blocks': J['blocks'][:2] + [dict(t=[13.0, 17.0], turns=turns)]}), '엔딩', 0)):
        c, r, b = go(**kw)
        want('2+1 ' + name, c == 3 and bool(re.search(rx, b)) and M['n'] == calls and mp3.stat().st_size == 0 and KEY not in b, '→ ' + b[:90])
    go('ok')
    want('키가 파일에 남지 않음', not [f for f in root.rglob('*') if f.is_file() and KEY.encode() in f.read_bytes()])
    os.environ.pop('SELFTEST_GEMINI_KEY', None)
    srv.shutdown()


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
    selftest_duo(root, d, want, nonlocal_say)
    shutil.rmtree(root)
    say('자가 점검 %d/%d' % (sum(res), len(res)))
    return 0 if all(res) else 1


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--work', help='specials/ 아래 작품 폴더 이름')
    p.add_argument('--lang', help='쉼표로 나눔 (기본: 5개국어 전부, --sample 은 en,ko)')
    p.add_argument('--check-only', action='store_true', help='만들지 않고 검사만')
    p.add_argument('--engine', default=ENGINE, help='voices.json 의 엔진 이름 (기본: %s, 키 없음)' % ENGINE)
    p.add_argument('--sample', nargs='?', type=int, const=30, default=0, metavar='초', help='앞부분만 만들어 기본 낭독과 비교 (기본 30초). 사이트 파일은 그대로 둠')
    p.add_argument('--selftest', action='store_true')
    a = p.parse_args()
    for t in ('ffmpeg', 'ffprobe'):
        if not shutil.which(t):
            raise Stop(t + ' 가 없습니다. 윈도우 winget install ffmpeg · 맥 brew install ffmpeg · 우분투 sudo apt install ffmpeg')
    if a.selftest:
        return selftest()
    if not a.work:
        p.error('--work 가 필요합니다')
    a.lang = a.lang or ('en,ko' if a.sample else ','.join(LANGS))
    low = {l.lower(): l for l in LANGS}
    L = [low.get(x.strip().replace('_', '-').lower()) or x for x in a.lang.split(',') if x.strip()]
    if not L or [x for x in L if x not in LANGS]:
        raise Stop('모르는 언어: %s (쓸 수 있는 것: %s)' % (a.lang, ', '.join(LANGS)))
    here = Path(__file__).resolve().parent
    table, L = json.loads((here / 'voices.json').read_text('utf-8'))['engines'], list(dict.fromkeys(L))
    if a.engine not in table:
        raise Stop('voices.json 에 엔진 "%s" 이 없음. 있는 것: %s' % (a.engine, ', '.join(table)))
    if not a.sample or a.check_only:
        return run(here.parent, a.work, L, a.engine, a.check_only, table)[0]
    if not 10 <= a.sample <= 120:
        raise Stop('--sample 은 10~120초')
    runs, codes = [], []
    for e in dict.fromkeys([a.engine, ENGINE]):
        c, R = run(here.parent, a.work, L, e, False, table, a.sample)
        runs.append((e, R)); codes.append(c)
    say('비교해서 듣기: %s (더블클릭)' % compare(here.parent, a.work, runs, a.sample))
    return codes[0]


if __name__ == '__main__':
    try:
        sys.exit(main())
    except Stop as e:
        print('중단: %s' % e, file=sys.stderr)
        sys.exit(3)
