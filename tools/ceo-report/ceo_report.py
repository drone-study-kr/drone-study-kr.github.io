#!/usr/bin/env python3
"""주간 성장 리포트: GA4 + 유튜브 스튜디오 + AI 비용 로그 → 1장짜리 HTML.

  python3 tools/ceo-report/ceo_report.py                 가장 최근 주
  python3 tools/ceo-report/ceo_report.py --week 2027-01-04 --png
  python3 tools/ceo-report/ceo_report.py --sample --png  더미 데이터로 견본 만들기

파이썬 표준 라이브러리만 쓴다(--png 만 playwright 필요). 자료를 바깥으로 보내지 않는다.
파일은 이름이 아니라 첫 줄(열 이름)로 알아본다. 넣는 방법은 README.md.
"""
import argparse
import csv
import io
import json
import re
import statistics
import sys
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
LANGS = [('ko', '한국어'), ('en', '영어'), ('ja', '일본어'), ('zh-TW', '중국어 번체'), ('zh-CN', '중국어 간체'), ('etc', '그 밖의 언어')]
LANG_NAME = dict(LANGS)


# ───────────────────────── 1. 읽기 ─────────────────────────

def norm(s):
    """열 이름 비교용: 소문자, 괄호 속 단위와 기호 제거"""
    s = re.sub(r'\([^)]*\)', '', str(s).replace('\ufeff', '')).lower()
    return re.sub(r'[\s_/+·:.\-]', '', s)


ALIAS = {k: {norm(x) for x in v} for k, v in {
    'date': ['날짜', 'date', 'usage_date_utc', 'start_time_iso', '일자'],
    'country': ['국가', 'country', '국가 ID', 'country ID'],
    'language': ['언어', 'language', '언어 코드', 'language code'],
    'source': ['세션 소스', 'session source', '세션 소스/매체', 'session source / medium', '세션 수동 소스', 'session manual source', '소스', 'source'],
    'campaign': ['세션 캠페인', 'session campaign', 'sessionCampaignName', '세션 수동 캠페인 이름', 'session manual campaign name', '캠페인', 'campaign'],
    'landing': ['방문 페이지', 'landing page', '방문 페이지 + 쿼리 문자열', 'landing page + query string', 'landingPagePlusQueryString', '랜딩 페이지'],
    'sessions': ['세션수', '세션', 'sessions', '세션 수'],
    'users': ['활성 사용자', 'active users', '총 사용자', 'total users', '총 사용자 수', '활성 사용자 수'],
    'event': ['이벤트 이름', 'event name'],
    'map': ['map', 'customEvent:map', '작품'],
    'scene': ['scene', 'customEvent:scene', '장면'],
    'content': ['콘텐츠', 'content', '동영상', 'video'],
    'title': ['동영상 제목', 'video title'],
    'views': ['조회수', 'views'],
    'impressions': ['노출수', 'impressions', '썸네일 노출수', 'thumbnail impressions'],
    'ctr': ['노출 클릭률', 'impressions click-through rate', '썸네일 노출 클릭률', 'thumbnail impressions click-through rate'],
    'avgpct': ['평균 조회율', 'average percentage viewed'],
    'ytrev': ['예상 수익', 'estimated revenue', '추정 수익', '예상 파트너 수익', 'your estimated revenue'],
    'service': ['service', '서비스'],
    'monthly': ['monthly_price', '월 요금', 'monthly'],
    'amount': ['amount', '금액', 'cost', 'cost_usd', 'amount_value', '비용'],
    'currency': ['currency', '통화', 'amount_currency'],
    'credits': ['credits', '크레딧', 'credits_used'],
    'included': ['included_credits', '월 포함 크레딧'],
    'start': ['start', '시작일'],
    'end': ['end', '종료일'],
    'revsource': ['revenue_source', '수익원'],
}.items()}


def num(v):
    s = re.sub(r'[,\s%₩$원]', '', str(v if v is not None else ''))
    try:
        return float(s)
    except ValueError:
        return 0.0


def day(v):
    """날짜 글자, 유닉스 초·밀리초 → date"""
    s = str(v or '').strip()
    m = re.match(r'(\d{4})[-./]?\s?(\d{1,2})[-./]?\s?(\d{1,2})(?!\d)', s)
    if m:
        try:
            return date(*map(int, m.groups()))
        except ValueError:
            return None
    if re.fullmatch(r'\d{10}|\d{13}', s):
        return datetime.fromtimestamp(int(s) / (1000 if len(s) == 13 else 1), timezone.utc).date()
    return None


def decode(raw):
    if raw[:2] in (b'\xff\xfe', b'\xfe\xff'):
        return raw.decode('utf-16')
    for enc in ('utf-8-sig', 'cp949'):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            pass
    return raw.decode('utf-8', 'replace')


class Table:
    def __init__(self, path, header, rows, note=''):
        self.path, self.note, self.raw = path, note, {}
        cols = []
        for h in header:
            key = next((k for k, v in ALIAS.items() if norm(h) in v), None)
            key = key if key and key not in cols else None      # 같은 뜻의 열이 둘이면 앞의 것만
            cols.append(key)
            if key:
                self.raw[key] = str(h)
        self.cols = {c for c in cols if c}
        self.rows = [{c: v for c, v in zip(cols, r) if c} for r in rows]


def read_csv(path):
    lines = decode(path.read_bytes()).splitlines()
    note = '\n'.join(x for x in lines if x.startswith('#'))
    body = [x for x in lines if x.strip() and not x.startswith('#')]
    if not body:
        return None
    sep = '\t' if body[0].count('\t') > body[0].count(',') else ','
    rows = list(csv.reader(io.StringIO('\n'.join(body)), delimiter=sep))
    return Table(path, rows[0], rows[1:], note)


def read_json(path):
    """(종류, 내용) 목록. GA4 Data API · Claude · OpenAI · ElevenLabs 의 응답을 그대로 읽는다"""
    d = json.loads(decode(path.read_bytes()))
    pages = d if isinstance(d, list) else [d]
    out = []
    for p in pages:
        if not isinstance(p, dict):
            continue
        for r in p.get('reports', [p]):
            if 'metricHeaders' in r:
                head = [h['name'] for h in r.get('dimensionHeaders', [])] + [h['name'] for h in r['metricHeaders']]
                rows = [[c.get('value') for c in x.get('dimensionValues', [])] + [c.get('value') for c in x.get('metricValues', [])] for x in r.get('rows', [])]
                out.append(('table', Table(path, head, rows)))
        if isinstance(p.get('time'), list) and isinstance(p.get('usage'), dict):
            for series in p['usage'].values():
                out += [('credits', ('ElevenLabs', day(t), float(v or 0))) for t, v in zip(p['time'], series)]
        for b in p.get('data', []) if isinstance(p.get('data'), list) else []:
            when = day(b.get('starting_at') or b.get('start_time'))
            for x in b.get('results', []):
                a = x.get('amount')
                if isinstance(a, dict):                # OpenAI: {"value": 0.06, "currency": "usd"}
                    out.append(('cost', ('OpenAI API', when, num(a.get('value')), (a.get('currency') or 'usd').upper())))
                elif a is not None:                    # Claude: 센트 단위의 글자 "123.78912" = $1.2378912
                    out.append(('cost', ('Claude API', when, num(a) / 100, (x.get('currency') or 'USD').upper())))
    if not out and pages and all(isinstance(p, dict) for p in pages) and pages[0]:
        head = list(pages[0])
        out.append(('table', Table(path, head, [[p.get(h) for h in head] for p in pages])))
    return out


def service_name(s, path):
    t = (str(s or '') + ' ' + ('' if s else path.stem)).lower()
    for keys, name in ((('eleven',), 'ElevenLabs'), (('claude', 'anthropic'), 'Claude API'), (('openai', 'gpt'), 'OpenAI API')):
        if any(k in t for k in keys):
            return name
    return str(s or path.stem)


class Store:
    """data/ 전체를 읽어 둔 것. 주마다 바뀌는 표는 주 폴더, 날짜가 적힌 비용·수익은 어디에 두어도 된다"""

    def __init__(self, root):
        self.root, self.warn, self.seen = Path(root), [], []
        self.weeks, self.subs, self.revenue = defaultdict(lambda: defaultdict(list)), [], []
        self.costs, self.credits = defaultdict(dict), defaultdict(dict)     # [(서비스, 날짜)][파일] = 값
        for f in sorted(self.root.rglob('*')):
            if f.is_file() and f.suffix.lower() in ('.csv', '.tsv', '.json'):
                rel = f.relative_to(self.root)
                m = re.fullmatch(r'\d{4}-\d{2}-\d{2}', rel.parts[0])
                try:
                    kind = self.load(f, day(rel.parts[0]) if m else None)
                except (ValueError, KeyError, TypeError, AttributeError, csv.Error) as e:
                    kind = None
                    self.warn.append('%s: 읽지 못했습니다 (%s)' % (rel, e))
                self.seen.append((str(rel), kind or '알아보지 못함'))

    def load(self, f, week):
        if f.suffix.lower() != '.json':
            t = read_csv(f)
            return self.table(f, week, t) if t else None
        kinds = []
        for kind, v in read_json(f):
            if kind == 'table':
                kinds.append(self.table(f, week, v))
            elif v[1]:
                if kind == 'cost':
                    self.add(self.costs, v[0], v[1], f, (v[2], v[3]))
                else:
                    self.add(self.credits, v[0], v[1], f, (v[2], ''))
                kinds.append('비용 로그 · ' + v[0] if kind == 'cost' else '크레딧 사용량 · ' + v[0])
        return ' + '.join(dict.fromkeys(k for k in kinds if k))

    @staticmethod
    def add(box, svc, when, f, v):
        box[(svc, when)].setdefault(str(f), []).append(v)

    def table(self, f, week, t):
        c = t.cols
        if {'service', 'monthly'} <= c:
            self.subs += t.rows
            return '구독 요금'
        if 'date' in c and 'revsource' in c and 'amount' in c:
            self.revenue += [(day(r.get('date')), r.get('revsource') or '기타', num(r.get('amount')), (r.get('currency') or 'KRW').upper()) for r in t.rows]
            return '유튜브 밖 수익'
        if 'date' in c and ({'amount', 'credits'} & c) and 'sessions' not in c and 'views' not in c:
            usd = 'usd' in t.raw.get('amount', '').lower()
            for r in t.rows:
                when, svc = day(r.get('date')), service_name(r.get('service'), f)
                if not when:
                    continue
                if num(r.get('amount')):
                    self.add(self.costs, svc, when, f, (num(r['amount']), (r.get('currency') or ('USD' if usd else '')).upper() or 'USD'))
                if num(r.get('credits')):
                    self.add(self.credits, svc, when, f, (num(r['credits']), ''))
            return '비용 로그'
        kind = ('events' if {'event', 'map', 'users'} <= c else 'youtube' if 'views' in c and ({'content', 'title'} & c)
                else 'traffic' if 'sessions' in c and ({'country', 'language', 'source', 'campaign', 'landing'} & c) else None)
        name = {'events': 'GA4 완주 이벤트', 'youtube': '유튜브 스튜디오', 'traffic': 'GA4 유입'}.get(kind)
        if kind and not week:
            self.warn.append('%s: %s 파일은 주 폴더(예: 2027-01-04/) 안에 넣어야 합니다' % (f.name, name))
        elif kind:
            self.period(t, week, f)
            self.weeks[week][kind].append(t)
        return name

    def period(self, t, week, f):
        """GA4 탐색 CSV 머리말의 기간(20270104-20270110)이 폴더와 다르면 알린다"""
        m = re.search(r'(\d{8})\s*-\s*(\d{8})', t.note)
        if m and (day(m[1]), day(m[2])) != (week, week + timedelta(6)):
            self.warn.append('%s/%s: 파일의 기간 %s~%s 이 폴더의 한 주와 다릅니다' % (week, f.name, day(m[1]), day(m[2])))

    def spent(self, box, lo, hi):
        """기간 안의 서비스별 합. 같은 서비스·날짜가 여러 파일에 있으면 가장 큰 파일 하나만 쓴다(중복 합산 방지)"""
        out = defaultdict(list)
        for (svc, when), files in box.items():
            if lo <= when <= hi:
                if len(files) > 1:
                    msg = '%s: 같은 날짜가 여러 파일에 있어 한 번만 셌습니다' % svc
                    if msg not in self.warn:
                        self.warn.append(msg)
                out[svc] += max(files.values(), key=lambda v: sum(x[0] for x in v))
        return out


# ───────────────────────── 2. 셈 ─────────────────────────

COUNTRY = {}
for _n, _a in {'대한민국': 'south korea|korea|kr|한국', '미국': 'united states|us', '일본': 'japan|jp', '대만': 'taiwan|tw', '중국': 'china|cn', '홍콩': 'hong kong|hk|홍콩(중국 특별행정구)',
               '마카오': 'macao|macau|mo|마카오(중국 특별행정구)', '싱가포르': 'singapore|sg', '영국': 'united kingdom|gb', '캐나다': 'canada|ca', '호주': 'australia|au|오스트레일리아', '인도': 'india|in',
               '독일': 'germany|de', '프랑스': 'france|fr', '말레이시아': 'malaysia|my', '필리핀': 'philippines|ph', '베트남': 'vietnam|vn', '태국': 'thailand|th', '인도네시아': 'indonesia|id',
               '브라질': 'brazil|br', '스페인': 'spain|es', '멕시코': 'mexico|mx', '이탈리아': 'italy|it', '네덜란드': 'netherlands|nl', '러시아': 'russia|ru', '튀르키예': 'türkiye|turkey|tr', '폴란드': 'poland|pl', '뉴질랜드': 'new zealand|nz', '아일랜드': 'ireland|ie'}.items():
    COUNTRY.update({a: _n for a in _a.split('|') + [_n]})


def country(v):
    s = str(v or '').strip()
    return '알 수 없음' if s.lower() in ('', '(not set)', '(other)', '(설정되지 않음)') else COUNTRY.get(s.lower(), s)


def lang(v, where):
    s = str(v or '').strip().lower().replace('_', '-')
    if s.startswith(('zh', 'chinese', '중국어')):
        if re.search(r'tw|hk|mo\b|hant|traditional|번체', s):
            return 'zh-TW'
        if re.search(r'cn|sg|hans|simplified|간체', s):
            return 'zh-CN'
        return 'zh-TW' if where in ('대만', '홍콩', '마카오') else 'zh-CN'
    for code, pre in (('ko', ('ko', '한국어')), ('en', ('en', '영어')), ('ja', ('ja', '일본어'))):
        if s.startswith(pre):
            return code
    return 'etc'


class Works:
    def __init__(self, cfg):
        self.by = {w['id']: w for w in cfg['works']}
        self.videos = cfg.get('videos', {})
        names = [(n.lower(), w['id']) for w in cfg['works'] for n in [w['title']] + w.get('aliases', []) if len(n) > 1]
        self.names = sorted(names, key=lambda x: -len(x[0]))        # 긴 이름부터 맞춘다

    def title(self, i):
        return self.by[i]['title'] if i in self.by else i

    def of_video(self, vid, title):
        return self.videos.get(vid) or next((i for n, i in self.names if n in str(title or '').lower()), None)

    def of_link(self, r):
        for k in ('campaign', 'landing'):
            s = re.sub(r'[?#].*', '', str(r.get(k) or '')).rstrip('/').split('/')[-1]
            s = re.sub(r'\.html?$', '', s).lower()
            if s in self.by:
                return s
        return None


def total_row(r, dims):
    """GA4·유튜브 표의 합계 줄"""
    v = [str(r.get(d) or '').strip().lower() for d in dims if d in r]
    return not any(v) or any(x in ('합계', '총계', '총 합계', 'total', 'totals', 'grand total') for x in v)


def in_week(r, lo, hi):
    d = day(r.get('date')) if r.get('date') else None
    return d is None or lo <= d <= hi


def analyze(store, lo, cfg, works):
    hi, fx = lo + timedelta(6), float(cfg['usd_krw'])
    krw = lambda v, cur: v * fx if cur == 'USD' else v
    for cur in {c for _, _, _, c in store.revenue} | {v[1] for fs in store.costs.values() for vs in fs.values() for v in vs} | {(s.get('currency') or 'USD').upper() for s in store.subs}:
        if cur not in ('USD', 'KRW'):
            raise SystemExit('통화 %s 는 아직 다루지 않습니다. USD 나 KRW 로 바꿔 넣어 주세요.' % cur)
    w = {'lo': lo, 'hi': hi, 'sessions': None, 'langs': {}, 'countries': {}, 'lang_country': {}, 'yt_sessions': None, 'tagged': 0, 'views': None, 'conv': None,
         'works': {}, 'completion': None, 'starters': 0, 'completes': 0, 'yt_revenue': None, 'revenue': None, 'cost': None, 'subs': {}, 'api': {}, 'credits': {}}
    W = defaultdict(lambda: {'views': 0, 'impressions': 0, 'clicks': 0, 'pct': 0, 'pct_w': 0, 'rev': 0, 'web': 0, 'reach': None, 'done': 0})
    tabs = store.weeks.get(lo, {})

    def pick(kind, *need):
        ok = [t for t in tabs.get(kind, []) if set(need) <= t.cols]
        if len(ok) > 1:
            msg = '%s: 같은 종류의 파일이 %d개라 가장 큰 것 하나만 썼습니다 (%s)' % (lo, len(ok), ', '.join(t.path.name for t in ok))
            if msg not in store.warn:
                store.warn.append(msg)
        return max(ok, key=lambda t: len(t.rows)) if ok else None

    # GA4 유입
    dims = ('country', 'language', 'source', 'campaign', 'landing')
    for key in ('country', 'language'):
        t = pick('traffic', key)
        if not t:
            continue
        agg, cross = defaultdict(float), defaultdict(lambda: defaultdict(float))
        for r in t.rows:
            if total_row(r, dims) or not in_week(r, lo, hi):
                continue
            n, c = num(r.get('sessions')), country(r.get('country'))
            if key == 'country':
                agg[c] += n
            else:
                L = lang(r.get('language'), c)
                agg[L] += n
                if 'country' in t.cols:
                    cross[L][c] += n
        w['countries' if key == 'country' else 'langs'] = dict(agg)
        if key == 'language':
            w['lang_country'] = {k: dict(v) for k, v in cross.items()}
        w['sessions'] = max(w['sessions'] or 0, sum(agg.values()))
    t = pick('traffic', 'source')
    if t:
        w['yt_sessions'], everything = 0, 0
        for r in t.rows:
            if total_row(r, dims) or not in_week(r, lo, hi):
                continue
            n = num(r.get('sessions'))
            everything += n
            if re.search(r'youtube|youtu\.be', str(r.get('source') or '').lower()):
                w['yt_sessions'] += n
                i = works.of_link(r)
                if i:
                    W[i]['web'] += n
                    w['tagged'] += n
        w['sessions'] = w['sessions'] or everything

    # 유튜브
    t = pick('youtube')
    if t:
        rows, whole = [], None
        for r in t.rows:
            if total_row(r, ('content',) if 'content' in t.cols else ('title',)):
                whole = r
            elif in_week(r, lo, hi):
                rows.append(r)
        cur = 'USD' if 'USD' in t.raw.get('ytrev', '').upper() or '$' in t.raw.get('ytrev', '') else 'KRW'
        for r in rows:
            i, v, im = works.of_video(r.get('content'), r.get('title')), num(r.get('views')), num(r.get('impressions'))
            x = W[i or '_other']
            x['views'] += v
            x['impressions'] += im
            x['clicks'] += im * num(r.get('ctr')) / 100
            x['rev'] += krw(num(r.get('ytrev')), cur)
            if num(r.get('avgpct')):
                x['pct'] += num(r['avgpct']) * v
                x['pct_w'] += v
        w['views'] = num(whole.get('views')) if whole else sum(num(r.get('views')) for r in rows)
        if 'ytrev' in t.cols:
            w['yt_revenue'] = krw(num(whole.get('ytrev')) if whole else sum(num(r.get('ytrev')) for r in rows), cur)
    if w['views'] and w['yt_sessions'] is not None:
        w['conv'] = w['yt_sessions'] / w['views']

    # 완주와 이탈
    t = pick('events')
    if t:
        ev = defaultdict(lambda: defaultdict(float))
        for r in t.rows:
            i = re.sub(r'\.html?$', '', str(r.get('map') or '').strip())
            if i in works.by and in_week(r, lo, hi):
                ev[i][(r.get('event'), int(num(r.get('scene'))))] += num(r.get('users'))
        for i, e in ev.items():
            n = works.by[i].get('scenes') or max([s for _, s in e] or [0])
            first = sum(v for (k, _), v in e.items() if k == 'scene_ready') or e.get(('scene_complete', 1), 0)
            if not first or not n:
                continue
            reach = [first] + [min(first, max(e.get(('timeline_change', s), 0), e.get(('scene_complete', s), 0))) for s in range(2, n + 1)]
            W[i]['reach'], W[i]['done'] = reach, min(first, e.get(('scene_complete', n), 0))
        have = [x for x in W.values() if x['reach']]
        w['starters'], w['completes'] = sum(x['reach'][0] for x in have), sum(x['done'] for x in have)
        w['completion'] = w['completes'] / w['starters'] if w['starters'] else None

    # 수익과 원가
    extra = defaultdict(float)
    for when, src, v, cur in store.revenue:
        if when and lo <= when <= hi:
            extra[src] += krw(v, cur)
    w['extra'] = dict(extra)
    if w['yt_revenue'] is not None or extra:
        w['revenue'] = (w['yt_revenue'] or 0) + sum(extra.values())
    for s in store.subs:
        a, b = day(s.get('start')) or date.min, day(s.get('end')) or date.max
        days = (min(hi, b) - max(lo, a)).days + 1
        if days > 0:
            name = s.get('service') or '구독'
            w['subs'][name] = w['subs'].get(name, 0) + krw(num(s.get('monthly')), (s.get('currency') or 'USD').upper()) * 12 / 365 * days
    w['api'] = {k: sum(krw(*x) for x in v) for k, v in store.spent(store.costs, lo, hi).items()}
    w['credits'] = {k: sum(x[0] for x in v) for k, v in store.spent(store.credits, lo, hi).items()}
    if w['subs'] or w['api']:
        w['cost'] = sum(w['subs'].values()) + sum(w['api'].values())
    w['works'] = dict(W)
    for x in W.values():
        x['conv'] = x['web'] / x['views'] if x['views'] else None
        x['ctr'] = x['clicks'] / x['impressions'] if x['impressions'] else None
        x['avgpct'] = x['pct'] / x['pct_w'] / 100 if x['pct_w'] else None
        x['completion'] = x['done'] / x['reach'][0] if x['reach'] else None
        x['drop'] = worst(x['reach']) if x['reach'] else None
    return w


def worst(reach):
    """가장 많이 떠난 구간: (앞 장면 번호, 시작한 사람 대비 이탈 비율)"""
    if len(reach) < 2:
        return None
    n = max(range(len(reach) - 1), key=lambda i: reach[i] - reach[i + 1])
    return (n + 1, max(0, reach[n] - reach[n + 1]) / reach[0])


def breakeven(weeks):
    """손익분기 조회수와 도달 예상 주. 추정은 최근 8주 수익의 직선 추세와 최근 4주 평균 원가로 한다"""
    c = weeks[-1]
    b = {'ratio': None, 'need': None, 'eta': None, 'rpv': None}
    if c['revenue'] is None or not c['cost']:
        return b
    b['ratio'] = c['revenue'] / c['cost']
    if c['views'] and c['revenue'] > 0:
        b['rpv'] = c['revenue'] / c['views']
        b['need'] = c['cost'] / b['rpv']
    y = [x['revenue'] for x in weeks[-8:] if x['revenue'] is not None]
    costs = [x['cost'] for x in weeks[-4:] if x['cost']]
    if len(y) >= 4 and b['ratio'] < 1:
        m, k = (len(y) - 1) / 2, sum(y) / len(y)
        slope = sum((i - m) * (v - k) for i, v in enumerate(y)) / sum((i - m) ** 2 for i in range(len(y)))
        gap = sum(costs) / len(costs) - (k + slope * (len(y) - 1 - m))
        b['eta'] = -1 if slope <= 0 else max(1, int(-(-gap // slope)))
    return b


# ───────────────────────── 3. 다음 주 액션 ─────────────────────────

def actions(weeks, cfg, works, store):
    """규칙마다 후보를 하나씩 내고, 그 지표가 나아지는 폭(%)이 큰 순서로 셋. 측정이 빠져 있으면 그것이 먼저다"""
    c, p = weeks[-1], weeks[-2] if len(weeks) > 1 else None
    fix, out, name, wt = [], [], works.title, cfg.get('action_weights', {})

    def put(kind, gain, title, why, effect):
        if gain > 0:
            out.append({'kind': kind, 'score': gain * wt.get(kind, 1), 'title': title, 'why': why, 'effect': effect})

    def hole(title, why, effect):
        fix.append({'kind': 'measure', 'score': 0, 'title': title, 'why': why, 'effect': effect})
    if c['completion'] is None:
        hole('완주 이벤트를 GA4에 연결하기', '이번 주 자료에 scene_ready · scene_complete 이벤트가 없습니다.', '작품별 완주율과 이탈 구간이 다음 리포트부터 나옵니다.')
    if c['sessions'] is None or c['yt_sessions'] is None or c['views'] is None:
        miss = [n for n, k in (('GA4 유입', c['sessions'] is None or c['yt_sessions'] is None), ('유튜브 스튜디오', c['views'] is None)) if k]
        hole('%s 파일 넣기' % '과 '.join(miss), '이번 주 폴더에 파일이 없거나 필요한 열(언어, 세션 소스, 조회수)이 빠졌습니다.', '언어별 유입과 조회수 → 웹 전환율이 나옵니다.')
    if c['yt_sessions'] and c['tagged'] < c['yt_sessions'] * .5:
        hole('영상 링크에 작품 이름표(UTM) 붙이기', '유튜브에서 온 방문 %s건 가운데 %s건만 어느 작품 영상에서 왔는지 알 수 있습니다.' % (n0(c['yt_sessions']), n0(c['tagged'])), '작품별 전환율을 비교할 수 있게 됩니다.')
    if c['cost'] is None or c['revenue'] is None:
        hole('%s 자료 넣기' % ('비용' if c['cost'] is None else '수익'), '둘 가운데 하나가 비어 있어 손익을 셈하지 못했습니다.', '손익분기점이 나옵니다.')

    W = {i: x for i, x in c['works'].items() if i != '_other'}
    # 전환: 조회수는 많은데 웹으로 덜 넘어오는 작품
    big = {i: x for i, x in W.items() if x['views'] >= cfg['min_views'] and x['conv'] is not None}
    if len(big) >= 3 and c['yt_sessions'] and c['tagged'] >= c['yt_sessions'] * .5:
        mid = statistics.median(x['conv'] for x in big.values())
        i, x = max(big.items(), key=lambda kv: kv[1]['views'] * (mid - kv[1]['conv']))
        more = x['views'] * (mid - x['conv'])
        put('conversion', more / c['yt_sessions'], '‘%s’ 영상의 웹 링크 자리부터 고치기' % name(i),
            '조회수 %s회에 전환율 %s로, 작품 중앙값 %s보다 낮습니다. 설명 첫 줄과 고정 댓글, 최종 화면을 점검하세요.' % (n0(x['views']), pc(x['conv'], 2), pc(mid, 2)),
            '중앙값까지 오르면 웹 방문 주 +%s건' % n0(more))
    # 이탈: 한 장면에서 유독 많이 떠나는 작품
    best = None
    for i, x in W.items():
        r = x['reach']
        if r and r[0] >= cfg['min_starters'] and len(r) > 3 and x['drop'] and r[x['drop'][0]] > 0 and x['done']:
            n = x['drop'][0]
            usual, here = statistics.median(b / a for a, b in zip(r, r[1:]) if a), r[n] / r[n - 1]
            more = x['done'] * (usual / here - 1)
            if best is None or more > best[0]:
                best = (more, i, x, n, here, usual)
    if best and c['completes']:
        more, i, x, n, here, usual = best
        put('dropoff', more / c['completes'], '‘%s’ 장면 %d 첫머리를 짧게 고치기' % (name(i), n + 1),
            '장면 %d에서 %d로 넘어간 사람이 %s입니다. 이 작품의 다른 구간은 보통 %s가 넘어갑니다.' % (n, n + 1, pc(here), pc(usual)),
            '보통 수준이 되면 완주 주 +%s명' % n0(more))
    # 언어: 가장 빨리 크는 언어
    if p and p['langs'] and c['sessions']:
        g = {k: (c['langs'].get(k, 0) - p['langs'].get(k, 0), p['langs'].get(k, 0)) for k, _ in LANGS[:5] if p['langs'].get(k, 0) >= cfg['min_sessions']}
        if g:
            k = max(g, key=lambda k: g[k][0] / g[k][1])
            d, was = g[k]
            top = max(c['lang_country'].get(k, {'': 0}).items(), key=lambda x: x[1])[0]
            put('language', d / c['sessions'], '%s 제목·자막을 이번 주 영상부터 먼저 올리기' % LANG_NAME[k],
                '%s 방문이 지난주보다 %s 늘어 다섯 언어 가운데 가장 빠릅니다%s.' % (LANG_NAME[k], pc(d / was), '(가장 많은 나라: %s)' % top if top else ''),
                '같은 폭으로 한 주 더 늘면 웹 방문 +%s건' % n0(d))
    # 원가: 남는 구독, 갑자기 뛴 API
    if c['cost']:
        for s in store.subs:
            inc, svc = num(s.get('included')), service_name(s.get('service'), Path('x'))
            past = [x['credits'][svc] for x in weeks[-4:] if svc in x['credits']]      # 한 주만 적게 쓴 것으로 요금제를 바꾸라고 하지 않는다
            used = sum(past) / len(past) if len(past) == 4 else None
            week_inc = inc * 12 / 365 * 7
            if inc and used is not None and used < week_inc * cfg['credit_low_use'] and s.get('service') in c['subs']:
                save = c['subs'][s['service']] * (1 - used / week_inc)
                put('cost', save / c['cost'], '%s 요금제를 한 단계 낮출지 정하기' % s['service'],
                    '최근 4주 평균으로, 한 주 몫 크레딧 %s 가운데 %s만 썼습니다(%s).' % (n0(week_inc), n0(used), pc(used / week_inc)), '쓰지 않은 몫은 주 %s원어치' % n0(save))
        for k, v in c['api'].items():
            was = p['api'].get(k, 0) if p else 0
            if was and v / was - 1 > cfg['api_spike']:
                put('cost', (v - was) / c['cost'], '%s 비용이 뛴 까닭 찾기' % k, '지난주 %s원에서 이번 주 %s원으로 %s 늘었습니다.' % (n0(was), n0(v), pc(v / was - 1)), '지난주 수준으로 돌아가면 주 −%s원' % n0(v - was))
    # 노출: 누르는 비율은 높은데 덜 보인 영상
    seen = {i: x for i, x in W.items() if x['impressions'] and x['views'] >= cfg['min_views']}
    if len(seen) >= 3 and c['views']:
        mc, mi = statistics.median(x['ctr'] for x in seen.values()), statistics.median(x['impressions'] for x in seen.values())
        cand = {i: (mi - x['impressions']) * x['ctr'] for i, x in seen.items() if x['ctr'] > mc and x['impressions'] < mi}
        if cand:
            i = max(cand, key=cand.get)
            put('reach', cand[i] / c['views'], '‘%s’ 후속 쇼츠를 하나 더 올리기' % name(i),
                '노출 클릭률 %s로 중앙값 %s보다 높은데 노출은 %s회로 적습니다.' % (pc(seen[i]['ctr'], 1), pc(mc, 1), n0(seen[i]['impressions'])), '노출이 중앙값만큼 되면 조회수 주 +%s회' % n0(cand[i]))
    top = {}
    for a in sorted(out, key=lambda a: -a['score']):
        top.setdefault(a['kind'], a)
    return (fix + list(top.values()))[:3]


# ───────────────────────── 4. 그리기 ─────────────────────────

def n0(v):
    return format(int(round(v)), ',')


def pc(v, d=0):
    return '%.*f%%' % (d, v * 100)


def esc(s):
    return str(s).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')


def delta(now, was, kind='rate', good_up=True):
    """지난주 대비. rate = 증감률, pp = 퍼센트포인트, won = 금액 차이"""
    if now is None or was is None or (kind == 'rate' and not was):
        return '<span class="d">지난주 값 없음</span>'
    v = (now / was - 1) if kind == 'rate' else now - was
    txt = pc(abs(v)) if kind == 'rate' else '%.2f%%p' % (abs(v) * 100) if kind == 'pp' else n0(abs(v)) + '원'
    flat = txt in ('0%', '0.00%p', '0원')
    cls = '' if flat else ' good' if (v > 0) == good_up else ' bad'
    return '<span class="d%s">%s</span> <span class="vs">지난주 대비</span>' % (cls, '변화 없음' if flat else ('▲ ' if v > 0 else '▼ ') + txt)


def spark(vals):
    v = [x for x in vals if x is not None]
    if len(v) < 3:
        return ''
    lo, hi = min(v), max(v)
    pts = ['%.1f,%.1f' % (4 + i * 92 / (len(v) - 1), 22 - (x - lo) / ((hi - lo) or 1) * 18) for i, x in enumerate(v)]
    return '<svg class="spark" viewBox="0 0 100 26" preserveAspectRatio="xMinYMid" aria-hidden="true"><polyline points="%s"/><circle cx="%s" cy="%s" r="3"/></svg>' % (' '.join(pts), *pts[-1].split(','))


def empty(msg):
    return '<p class="empty">%s</p>' % msg


def kpis(weeks, be):
    c, p = weeks[-1], weeks[-2] if len(weeks) > 1 else defaultdict(lambda: None)
    got = lambda k: [w[k] for w in weeks[-8:]]
    profit = lambda w: w['revenue'] - w['cost'] if w['revenue'] is not None and w['cost'] is not None else None
    f = lambda v, s: '–' if v is None else s(v)
    now = profit(c)
    cells = [('웹 방문', f(c['sessions'], n0), delta(c['sessions'], p['sessions']), got('sessions')),
             ('유튜브 조회수', f(c['views'], n0), delta(c['views'], p['views']), got('views')),
             ('조회수 → 웹 전환율', f(c['conv'], lambda v: pc(v, 2)), delta(c['conv'], p['conv'], 'pp'), got('conv')),
             ('작품 완주율', f(c['completion'], lambda v: pc(v, 1)), delta(c['completion'], p['completion'], 'pp'), got('completion')),
             ('주간 손익', f(now, lambda v: ('+' if v > 0 else '−' if v < 0 else '') + n0(abs(v)) + '원'), delta(now, profit(p) if len(weeks) > 1 else None, 'won'), [profit(w) for w in weeks[-8:]])]
    return ''.join('<div class="kpi"><div class="k">%s</div><div class="v">%s</div><div class="dl">%s</div>%s</div>' % (a, b, d, spark(s)) for a, b, d, s in cells)


def panel_lang(c, p):
    if not c['langs']:
        return empty('이번 주 GA4 유입 파일이 없거나 <b>언어</b> 열이 빠졌습니다.')
    top, tot = max(c['langs'].values()) or 1, sum(c['langs'].values()) or 1
    rows = []
    for k, label in LANGS:
        v = c['langs'].get(k, 0)
        if k == 'etc' and not v:
            continue
        where = sorted(c['lang_country'].get(k, {}).items(), key=lambda x: -x[1])[:3]
        sub = ' · '.join('%s %s' % (esc(a), n0(b)) for a, b in where if b)
        was = p['langs'].get(k) if p else None
        ch = delta(v, was).split(' <span class="vs">')[0] if was else ''
        rows.append('<div class="lrow" data-tip="%s|방문 %s건|비중 %s"><div class="ln">%s</div><div class="track"><i style="width:%.1f%%"></i></div><div class="lv">%s</div><div class="ld">%s</div><div class="ls">%s</div></div>'
                    % (label, n0(v), pc(v / tot), label, v / top * 100, n0(v), ch, sub))
    lead = sorted(c['countries'].items(), key=lambda x: -x[1])[:6]
    foot = '<p class="foot"><b>국가 순위</b> %s</p>' % ' <span class="sep">›</span> '.join('%s %s' % (esc(k), pc(v / (sum(c['countries'].values()) or 1))) for k, v in lead) if lead else ''
    return '<div class="lang">%s</div>%s' % (''.join(rows), foot)


def panel_conv(c, works):
    if c['conv'] is None:
        return empty('유튜브 조회수와 GA4의 <b>세션 소스</b>가 모두 있어야 셈할 수 있습니다.')
    rows = sorted(((i, x) for i, x in c['works'].items() if i != '_other' and x['views'] and x['conv'] is not None), key=lambda r: -r[1]['views'])[:8]
    if not c['tagged']:
        return empty('전체 전환율은 %s입니다. 작품별로 나누려면 영상 링크에 UTM을 붙여야 합니다.' % pc(c['conv'], 2))
    rows.sort(key=lambda r: -r[1]['conv'])
    top = max([x['conv'] for _, x in rows] + [c['conv']]) * 1.02
    body = ''.join('<div class="crow" data-tip="%s|조회수 %s회|웹 방문 %s건|전환율 %s"><div class="cn">%s</div><div class="track"><i style="width:%.1f%%"></i></div><div class="cv">%s</div><div class="cw">%s</div></div>'
                   % (esc(works.title(i)), n0(x['views']), n0(x['web']), pc(x['conv'], 2), esc(works.title(i)), x['conv'] / top * 100, pc(x['conv'], 2), n0(x['views'])) for i, x in rows)
    return ('<div class="conv" style="--avg:%.4f"><div class="crow head"><div class="cn">작품</div><div class="track none"><span class="avg">채널 전체 %s</span></div><div class="cv">전환율</div><div class="cw">조회수</div></div>%s</div>'
            '<p class="foot">유튜브에서 온 웹 방문 %s건 ÷ 조회수 %s회. 조회수가 많은 작품 %d편.</p>' % (c['conv'] / top, pc(c['conv'], 2), body, n0(c['yt_sessions']), n0(c['views']), len(rows)))


def panel_drop(c, works):
    rows = sorted(((i, x) for i, x in c['works'].items() if x['reach']), key=lambda r: -r[1]['reach'][0])[:8]
    if not rows:
        alt = sorted(((i, x) for i, x in c['works'].items() if i != '_other' and x['avgpct']), key=lambda r: -r[1]['views'])[:8]
        note = empty('GA4에 완주 이벤트가 없어 웹 완주율을 셈하지 못했습니다. 연결 방법은 README 3장에 있습니다.')
        if not alt:
            return note
        return note + '<div class="conv">%s</div><p class="foot">대신 유튜브 영상의 평균 조회율(영상 길이 가운데 평균으로 본 비율)을 보여 줍니다.</p>' % ''.join(
            '<div class="crow two"><div class="cn">%s</div><div class="track"><i style="width:%.1f%%"></i></div><div class="cv">%s</div></div>' % (esc(works.title(i)), min(100, x['avgpct'] * 100), pc(x['avgpct'])) for i, x in alt)
    out = []
    for i, x in rows:
        r, (n, gone) = x['reach'], x['drop'] or (1, 0)
        bars = ''.join('<i%s style="height:%.1f%%" data-tip="%s|장면 %d|도달 %s명 (%s)"></i>' % (' class="hot"' if s == n and gone else '', max(2, v / r[0] * 100), esc(works.title(i)), s + 1, n0(v), pc(v / r[0])) for s, v in enumerate(r))
        out.append('<div class="wrow"><div class="wn">%s<small>시작 %s명</small></div><div class="strip" role="img" aria-label="장면별 도달 비율">%s</div><div class="wc">%s</div><div class="wd">%s</div><div class="wy">%s</div></div>'
                   % (esc(works.title(i)), n0(r[0]), bars, pc(x['completion']), '장면 %d → %d <b>−%s</b>' % (n, n + 1, pc(gone).replace('%', '%p')) if gone else '–', pc(x['avgpct']) if x['avgpct'] else '–'))
    return ('<div class="works"><div class="wrow head"><div class="wn">작품</div><div>장면별로 남은 사람</div><div class="wc">완주율</div><div class="wd">가장 많이 떠난 구간</div><div class="wy">영상 평균 조회율</div></div>%s</div>'
            '<p class="foot"><span class="sw hot"></span> 가장 많이 떠난 직후의 장면. 완주율 = 마지막 장면을 끝까지 본 사람 ÷ 첫 장면을 연 사람.</p>' % ''.join(out))


def trend(weeks, W, H):
    ws = [w for w in weeks[-8:] if w['revenue'] is not None or w['cost'] is not None]
    if len(ws) < 2:
        return ''
    step = min((s * 10 ** e for e in range(0, 9) for s in (1, 2, 2.5, 5)), key=lambda s: abs(max(max(w['revenue'] or 0, w['cost'] or 0) for w in ws) / s - 3.6))
    peak = max(max(w['revenue'] or 0, w['cost'] or 0) for w in ws)
    top = step * (int(peak / step) + 1)
    L, R, T, B = 52, 62, 10, 24
    X = lambda i: L + i * (W - L - R) / (len(ws) - 1)
    Y = lambda v: T + (1 - v / top) * (H - T - B)
    o = ['<svg class="trend" viewBox="0 0 %d %d" width="%d" role="img" aria-label="최근 %d주 수익과 AI 원가">' % (W, H, W, len(ws))]
    v = 0
    while v <= top:
        o.append('<line class="%s" x1="%d" x2="%d" y1="%.1f" y2="%.1f"/><text class="t" x="%d" y="%.1f" text-anchor="end">%s</text>' % ('axis' if v == 0 else 'gl', L, W - R, Y(v), Y(v), L - 7, Y(v) + 4, n0(v)))
        v += step
    for i, w in enumerate(ws):
        if W > 400 or i % 2 == (len(ws) - 1) % 2:
            o.append('<text class="t" x="%.1f" y="%d" text-anchor="middle">%d/%d</text>' % (X(i), H - 6, w['lo'].month, w['lo'].day))
    ends = []
    for key, cls, label in (('cost', 'c2', '원가'), ('revenue', 'c1', '수익')):
        pts = [(X(i), Y(w[key])) for i, w in enumerate(ws) if w[key] is not None]
        if pts:
            o.append('<polyline class="ln %s" points="%s"/><circle class="%s" cx="%.1f" cy="%.1f" r="4.5"/>' % (cls, ' '.join('%.1f,%.1f' % q for q in pts), cls, *pts[-1]))
            ends.append([pts[-1][1], label])
    ends.sort()
    if len(ends) == 2 and ends[1][0] - ends[0][0] < 16:       # 끝 이름표가 겹치면 벌린다
        mid = (ends[0][0] + ends[1][0]) / 2
        ends[0][0], ends[1][0] = mid - 8, mid + 8
    o += ['<text class="lb" x="%d" y="%.1f">%s</text>' % (W - R + 10, y + 4, t) for y, t in ends]
    half = (W - L - R) / (len(ws) - 1) / 2
    o += ['<rect class="hit" x="%.1f" y="0" width="%.1f" height="%d" data-tip="%s 주|수익 %s|원가 %s"/>' % (X(i) - half, half * 2, H, '%d/%d' % (w['lo'].month, w['lo'].day), '–' if w['revenue'] is None else n0(w['revenue']) + '원', '–' if w['cost'] is None else n0(w['cost']) + '원') for i, w in enumerate(ws)]
    return ''.join(o) + '</svg>'


def panel_money(weeks, be):
    c = weeks[-1]
    if c['cost'] is None and c['revenue'] is None:
        return empty('비용 로그와 수익 자료가 없습니다.')
    out = []
    if be['ratio'] is not None:
        more = be['need'] - c['views'] if be['need'] else None
        line = '수익이 아직 0원이라 손익분기 조회수를 셈할 수 없습니다.' if more is None else '손익분기점은 주간 조회수 <b>%s회</b>, %s' % (n0(be['need']), '이번 주에 넘었습니다.' if be['ratio'] >= 1 else '앞으로 <b>%s회</b> 더 필요합니다.' % n0(more))
        eta = {None: '', -1: '지금 추세로는 도달하지 않습니다(추정).'}.get(be['eta'], '지금 추세라면 약 %s주 뒤 도달(추정).' % be['eta'] if be['eta'] and be['eta'] <= 52 else '지금 추세로는 1년 넘게 걸립니다(추정).')
        out.append('<div class="be"><div class="big">%s</div><div class="bt"><div class="meter" data-tip="손익분기 도달률|수익 %s원|원가 %s원"><i style="width:%.1f%%"></i></div><p>%s %s</p></div></div>' % (pc(be['ratio']), n0(c['revenue']), n0(c['cost']), min(100, be['ratio'] * 100), line, eta))
    wide = trend(weeks, 540, 176)
    if wide:
        out.append('<div class="legend"><span><i class="c1"></i>수익</span><span><i class="c2"></i>AI 구독·API 원가</span><span class="unit">원 / 주</span></div>')
        out.append('<div class="wide">%s</div><div class="slim">%s</div>' % (wide, trend(weeks, 330, 176)))
    else:
        out.append('<p class="foot">추세 그래프는 2주치 자료부터 나옵니다.</p>')
    bits = [('구독 · ' + k, v) for k, v in sorted(c['subs'].items(), key=lambda x: -x[1])] + [('API · ' + k, v) for k, v in sorted(c['api'].items(), key=lambda x: -x[1])]
    inc = ([('유튜브 예상 수익', c['yt_revenue'])] if c['yt_revenue'] is not None else []) + sorted(c['extra'].items(), key=lambda x: -x[1])
    lst = lambda rows, t, s: '<div><h3>%s <b>%s원</b></h3>%s</div>' % (t, n0(s or 0), ''.join('<p><span>%s</span><span>%s</span></p>' % (esc(k), n0(v)) for k, v in rows) or '<p><span>자료 없음</span></p>')
    out.append('<div class="ledger">%s%s</div>' % (lst(inc, '수익', c['revenue']), lst(bits, '원가', c['cost'])))
    return ''.join(out)


def headline(weeks, be):
    c, p = weeks[-1], weeks[-2] if len(weeks) > 1 else None
    a = ''
    if p and c['sessions'] and p['sessions']:
        g = c['sessions'] / p['sessions'] - 1
        a = '웹 방문이 지난주보다 %s' % ('그대로입니다' if abs(g) < .005 else '%s %s' % (pc(abs(g)), '늘었습니다' if g > 0 else '줄었습니다'))
    b = '' if be['ratio'] is None else '수익은 AI 원가의 %s입니다' % pc(be['ratio'])
    return '. '.join(x for x in (a, b) if x) + '.' if a or b else '넣은 자료만으로 만든 리포트입니다.'


def data_table(weeks):
    f = lambda v, s=n0: '–' if v is None else s(v)
    rows = ''.join('<tr><th>%s</th><td>%s</td><td>%s</td><td>%s</td><td>%s</td><td>%s</td><td>%s</td></tr>' % (w['lo'], f(w['sessions']), f(w['views']), f(w['conv'], lambda v: pc(v, 2)), f(w['completion'], lambda v: pc(v, 1)), f(w['revenue']), f(w['cost'])) for w in reversed(weeks[-8:]))
    return '<details><summary>주별 숫자 표로 보기</summary><div class="scroll"><table><tr><th>주 시작</th><th>웹 방문</th><th>조회수</th><th>전환율</th><th>완주율</th><th>수익(원)</th><th>원가(원)</th></tr>%s</table></div></details>' % rows


def render(weeks, acts, be, cfg, works, store, sample):
    c, p = weeks[-1], weeks[-2] if len(weeks) > 1 else None
    css, js = (HERE / 'report.css').read_text('utf-8'), (HERE / 'report.js').read_text('utf-8')
    cards = ''.join('<li><span class="no">%d</span><div><h3>%s</h3><p>%s</p><p class="fx">%s</p></div></li>' % (i + 1, esc(a['title']), esc(a['why']), esc(a['effect'])) for i, a in enumerate(acts)) or '<li><div><h3>자료가 더 쌓이면 추천이 나옵니다</h3></div></li>'
    here = [w for w in store.warn if not re.match(r'\d{4}-\d{2}-\d{2}', w) or w.startswith(str(c['lo']))]
    warn = '<div class="warn"><b>확인할 것</b> %s</div>' % ' / '.join(esc(w) for w in here[:4]) if here else ''
    sec = lambda cls, t, q, body: '<section class="%s"><h2>%s</h2><p class="q">%s</p>%s</section>' % (cls, t, q, body)
    return '''<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>주간 성장 리포트 %s</title><style>%s</style></head>
<body><main class="sheet">
<header><div><p class="site">usannote.com 주간 성장 리포트</p><h1>%s</h1></div><div class="when">%s<b>%s – %s</b></div></header>
%s<div class="kpis">%s</div>
<section class="acts"><h2>다음 주 추천 액션 Top 3</h2><ol>%s</ol></section>
<div class="grid">%s%s%s%s</div>
%s
<footer><p>환율 1달러 = %s원(config.json). 구독료는 월 요금 × 12 ÷ 365 × 7일. 손익분기 조회수는 이번 주의 조회당 수익이 그대로라고 보고 셈합니다. 예상 효과와 도달 시점은 추정입니다.</p><p>%s만듦</p></footer>
</main><div id="tip" role="status" hidden></div><script>%s</script></body></html>
''' % (c['lo'], css, esc(headline(weeks, be)), '<span class="sample">샘플 데이터 · 실제 실적 아님</span>' if sample else '', c['lo'].strftime('%Y.%m.%d'), c['hi'].strftime('%m.%d'),
       warn, kpis(weeks, be), cards,
       sec('p-lang', '5개국어 · 국가별 유입', '웹 방문(세션), 브라우저 언어 기준', panel_lang(c, p)),
       sec('p-conv', '조회수 → 웹 이동 전환율', '어느 영상이 사람을 웹으로 보내는가', panel_conv(c, works)),
       sec('p-drop', '작품별 완주율과 이탈 구간', '어느 장면에서 떠나는가', panel_drop(c, works)),
       sec('p-money', '수익과 AI 원가, 손익분기점', '수익이 AI 구독료와 API 비용의 몇 %인가', panel_money(weeks, be)),
       data_table(weeks), n0(float(cfg['usd_krw'])), datetime.now(timezone(timedelta(hours=9))).strftime('%Y-%m-%d %H:%M ') if not sample else '더미 데이터로 ', js)


def png(html, out):
    from playwright.sync_api import sync_playwright
    made = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        for tag, w, h in (('', 1240, 900), ('-mobile', 390, 844)):
            page = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2, color_scheme='light')
            page.goto(html.resolve().as_uri())
            page.screenshot(path=str(out.with_name(out.stem + tag + '.png')), full_page=True)
            made.append(out.with_name(out.stem + tag + '.png'))
        b.close()
    return made


def build(root, cfg, week=None):
    store, works = Store(root), Works(cfg)
    have = sorted(store.weeks)
    if not have:
        raise SystemExit('주 폴더를 찾지 못했습니다. %s/2027-01-04/ 처럼 월요일 날짜로 폴더를 만들고 파일을 넣어 주세요.\n%s' % (root, '\n'.join(store.warn)))
    last = week or have[-1]
    if last not in have:
        raise SystemExit('%s 폴더가 없습니다. 있는 주: %s' % (last, ', '.join(map(str, have))))
    # 빠진 주가 있으면 '지난주 대비'가 엉뚱한 주와 비교되지 않도록 빈 주로 채운다
    days = [have[0] + timedelta(7 * i) for i in range((last - have[0]).days // 7 + 1)]
    if last not in days:
        raise SystemExit('주 폴더의 시작 요일이 서로 다릅니다: %s' % ', '.join(map(str, have)))
    weeks = [analyze(store, d, cfg, works) for d in days[-9:]]
    be = breakeven(weeks)
    return store, works, weeks, be, actions(weeks, cfg, works, store)


def main():
    a = argparse.ArgumentParser(description='주간 성장 리포트를 만든다')
    a.add_argument('--data', default=HERE / 'data', type=Path, help='자료 폴더 (기본: tools/ceo-report/data)')
    a.add_argument('--out', default=HERE / 'out', type=Path, help='리포트를 둘 폴더')
    a.add_argument('--week', type=date.fromisoformat, help='주 시작일 (기본: 가장 최근 폴더)')
    a.add_argument('--config', default=HERE / 'config.json', type=Path)
    a.add_argument('--png', action='store_true', help='PNG 두 장(넓은 화면, 휴대폰)도 만든다')
    a.add_argument('--sample', action='store_true', help='sample/data 의 더미 데이터로 견본을 만든다')
    o = a.parse_args()
    if o.sample:
        o.data, o.out = HERE / 'sample' / 'data', HERE / 'sample'
    cfg = json.loads(o.config.read_text('utf-8'))
    store, works, weeks, be, acts = build(o.data, cfg, o.week)
    o.out.mkdir(parents=True, exist_ok=True)
    f = o.out / ('report.html' if o.sample else 'report-%s.html' % weeks[-1]['lo'])
    f.write_text(render(weeks, acts, be, cfg, works, store, o.sample or (o.data / 'SAMPLE').exists()), 'utf-8')
    for rel, kind in store.seen:
        if rel.startswith(str(weeks[-1]['lo'])) or not re.match(r'\d{4}-', rel):
            print('  %-44s %s' % (rel, kind))
    for w in store.warn:
        print('  [확인] ' + w)
    print('만듦: %s' % f)
    if o.png:
        try:
            print('만듦: ' + ', '.join(map(str, png(f, f))))
        except ImportError:
            sys.exit('PNG 는 playwright 가 필요합니다: pip install playwright && playwright install chromium (HTML 은 이미 만들었습니다)')


if __name__ == '__main__':
    main()
