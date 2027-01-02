#!/usr/bin/env python3
"""견본 리포트용 더미 데이터. 모든 숫자는 지어낸 것이며 실제 실적·실제 요금이 아니다.
파일 모양은 GA4 탐색 CSV, 유튜브 스튜디오 CSV, Claude·OpenAI·ElevenLabs 응답과 같게 만든다."""
import csv
import json
import random
import shutil
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

R, D = random.Random(7), Path(__file__).resolve().parent / 'data'
WEEKS = [date(2026, 11, 2) + timedelta(7 * i) for i in range(8)]
# 작품: (제목, 마지막 주 조회수, 웹 전환율, 노출 클릭률, 평균 조회율, 장면마다 남는 비율)
V = {'roman-empire-map': ('로마 제국: 작은 도시는 어떻게 지중해를 품었나', 6200, .031, .061, 47, [.93, .94, .92, .93, .95, .94, .93, .95, .96]),
     'exploration-map': ('대항해시대, 바다가 세계를 묶다', 5400, .012, .054, 42, [.92, .93, .71, .94, .95, .94, .95]),
     'ww2-map': ('2차 세계대전 6년을 지도로', 4300, .024, .057, 44, [.90, .91, .92, .90, .93, .92, .94, .93, .95]),
     'stardust-3d': ('별의 먼지, 빅뱅에서 당신의 손끝까지', 3100, .019, .083, 58, None),
     'world-civ-map': ('세계 4대 문명은 왜 강에서 시작했나', 2300, .027, .049, 40, [.91, .90, .93, .94, .92, .95, .95]),
     'crusades-map': ('십자군 전쟁 200년', 1700, .022, .046, 38, [.89, .84, .92, .93, .94, .95, .93]),
     'history-map': ('한국사 지도, 고조선에서 오늘까지', 1500, .034, .052, 41, [.95, .96, .95, .96, .97, .96, .95, .97, .96, .90] + [.97] * 14),
     'money-power-map': ('돈의 권력 이동사', 900, .029, .044, 39, [.92, .93, .94, .90, .95, .96, .95])}
PLACES = [('ko-kr', 'South Korea', 46), ('en-us', 'United States', 11), ('en-gb', 'United Kingdom', 3.5), ('en-in', 'India', 3), ('ja-jp', 'Japan', 13), ('zh-tw', 'Taiwan', 8.5),
          ('zh-hk', 'Hong Kong', 2.5), ('zh-cn', 'Singapore', 1.6), ('zh-cn', 'China', .8), ('ko-kr', 'United States', 2.4), ('en-au', 'Australia', 1.4), ('es-es', 'Spain', 1.1), ('vi-vn', 'Vietnam', .9)]


def put(path, head, rows, note=''):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('w', encoding='utf-8-sig', newline='') as f:
        f.write(note)
        w = csv.writer(f, lineterminator='\n')
        w.writerow(head)
        w.writerows(rows)


def main():
    shutil.rmtree(D, ignore_errors=True)
    D.mkdir(parents=True)
    (D / 'SAMPLE').write_text('더미 데이터 표시. 이 파일이 있으면 리포트에 "샘플 데이터" 표가 붙는다.\n', 'utf-8')
    for k, mon in enumerate(WEEKS):
        grow, out = .50 + .5 * (k / 7) ** 1.15, D / str(mon)
        note = '# ----------------------------------------\n# 샘플 데이터 (지어낸 숫자)\n# %s-%s\n# ----------------------------------------\n\n' % (mon.strftime('%Y%m%d'), (mon + timedelta(6)).strftime('%Y%m%d'))
        views = {i: int(v[1] * grow * R.uniform(.93, 1.07)) for i, v in V.items()}
        # GA4 유입
        boost = [n * (1.0 if c != 'Japan' else .62 + .38 * (k / 7) ** 3) for _, c, n in PLACES]
        rows, total = [], 0
        for src, camp, n in [('youtube', i, views[i] * V[i][2] * R.uniform(.94, 1.06)) for i in V] + [('youtube.com', '(referral)', 46 * grow), ('google', '(organic)', 420 * grow), ('(direct)', '(not set)', 260 * grow), ('threads', 'social', 70 * grow)]:
            for (lg, co, _), b in zip(PLACES, boost):
                s = round(n * b / 95.7 * R.uniform(.85, 1.15))
                if s:
                    rows.append([co, lg, src, camp, s])
                    total += s
        rows.sort(key=lambda r: -r[4])
        put(out / 'ga4_traffic.csv', ['국가', '언어 코드', '세션 소스', '세션 캠페인', '세션수'], [['', '', '', '', total]] + rows, note)
        # GA4 완주 이벤트
        rows = []
        for i, v in V.items():
            if v[5]:
                n = max(40, int(views[i] * v[2] * 1.9 + 60 * grow))
                rows.append(['scene_ready', i, 1, n])
                here = n
                for s, keep in enumerate(v[5], 2):
                    rows.append(['scene_complete', i, s - 1, int(here * min(.99, keep + .02))])
                    here = int(here * max(.5, min(.985, keep + R.uniform(-.012, .012) - (1 - grow) * .02)))
                    rows.append(['timeline_change', i, s, here])
                rows.append(['scene_complete', i, len(v[5]) + 1, int(here * .93)])
        put(out / 'ga4_events.csv', ['이벤트 이름', 'map', 'scene', '활성 사용자'], rows, note)
        # 유튜브 스튜디오
        rows = []
        for i, v in V.items():
            shown = int(views[i] / v[3] * R.uniform(.6, .7))
            rows.append(['SAMPLE_' + i[:6], v[0], views[i], round(views[i] * v[4] / 100 * 9 / 60, 1), round(views[i] * 2.05 * R.uniform(.9, 1.1)), shown, round(v[3] * 100 * R.uniform(.97, 1.03), 2), round(v[4] * R.uniform(.97, 1.03), 2)])
        tot = [sum(r[c] for r in rows) for c in range(2, 6)]
        put(out / 'youtube_table.csv', ['콘텐츠', '동영상 제목', '조회수', '시청 시간(단위: 시간)', '예상 수익 (KRW)', '노출수', '노출 클릭률 (%)', '평균 조회율 (%)'], [['합계', '', tot[0], round(tot[1], 1), tot[2], tot[3], '', '']] + rows)
    # 비용 로그: 날짜가 들어 있으므로 한 파일에 몰아 두어도 된다
    days = [WEEKS[0] + timedelta(i) for i in range(56)]
    sec = lambda d: int(datetime(d.year, d.month, d.day, tzinfo=timezone.utc).timestamp())
    dump = lambda name, v: (D / name).write_text(json.dumps(v, ensure_ascii=False, indent=1), 'utf-8')
    dump('claude_cost_report.json', {'data': [{'starting_at': '%sT00:00:00Z' % d, 'ending_at': '%sT00:00:00Z' % (d + timedelta(1)), 'results': [{'currency': 'USD', 'amount': '%.3f' % (R.uniform(60, 120) * (1.5 if d >= WEEKS[-1] else 1))}]} for d in days], 'has_more': False, 'next_page': None})
    dump('openai_costs.json', {'object': 'page', 'data': [{'object': 'bucket', 'start_time': sec(d), 'end_time': sec(d) + 86400, 'results': [{'object': 'organization.costs.result', 'amount': {'value': round(R.uniform(.15, .5), 4), 'currency': 'usd'}, 'line_item': None}]} for d in days], 'has_more': False})
    dump('elevenlabs_usage.json', {'time': [sec(d) * 1000 for d in days], 'usage': {'All': [round(R.uniform(500, 2300)) for _ in days]}})
    put(D / 'subscriptions.csv', ['service', 'monthly_price', 'currency', 'start', 'end', 'included_credits'], [['ElevenLabs', 30, 'USD', '2026-10-01', '', 100000], ['Claude', 100, 'USD', '2026-10-01', '', ''], ['ChatGPT', 25, 'USD', '2026-10-01', '', '']])
    put(D / 'revenue.csv', ['date', 'revenue_source', 'amount', 'currency'], [[w + timedelta(6), 'PDF 판매', R.choice([0, 3000, 4500, 6000]), 'KRW'] for w in WEEKS])


if __name__ == '__main__':
    main()
    print('만듦: %s' % D)
