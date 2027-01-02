#!/usr/bin/env python3
"""python3 tools/ceo-report/test_ceo_report.py : 읽기와 셈이 맞는지 본다. 바깥으로 나가는 통신은 없다"""
import json
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path

import ceo_report as R

CFG = json.loads((R.HERE / 'config.json').read_text('utf-8'))
MON = date(2027, 1, 4)


class Case(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.addCleanup(self.tmp.cleanup)

    def put(self, rel, text, enc='utf-8'):
        f = self.root / rel
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_bytes((text if isinstance(text, str) else json.dumps(text)).encode(enc))

    def run_(self, **cfg):
        store, works, weeks, be, acts = R.build(self.root, {**CFG, 'usd_krw': 1000, **cfg})
        return store, weeks, be, acts, R.render(weeks, acts, be, CFG, works, store, False)

    YT = '콘텐츠,동영상 제목,조회수,예상 수익 (USD),노출수,노출 클릭률 (%),평균 조회율 (%)\n합계,,"1,100",5.5,,,\nV11OQj2r8Fk,x,"1,000",5,10000,6,50\nzzz,모르는 영상,100,0.5,1000,5,30\n'
    GA = '# 20270104-20270110\n\n국가,언어 코드,세션 소스,세션 캠페인,세션수\n,,,,100\n대한민국,ko-kr,youtube,roman-empire-map,30\nTaiwan,zh-tw,m.youtube.com,(referral),10\nUnited States,en-us,google,(organic),60\n'

    def test_basic(self):
        self.put('2027-01-04/a.csv', self.GA)
        self.put('2027-01-04/b.csv', self.YT)
        _, w, _, _, _ = self.run_()
        w = w[-1]
        self.assertEqual((w['sessions'], w['yt_sessions'], w['views']), (100, 40, 1100))       # 합계 줄을 두 번 세지 않는다
        self.assertAlmostEqual(w['conv'], 40 / 1100)
        self.assertEqual(w['langs'], {'ko': 30, 'zh-TW': 10, 'en': 60})
        self.assertEqual(w['countries'], {'대한민국': 30, '대만': 10, '미국': 60})
        self.assertAlmostEqual(w['works']['roman-empire-map']['conv'], .03)
        self.assertAlmostEqual(w['yt_revenue'], 5500)                                          # 5.5달러 × 1000원

    def test_encodings_and_english(self):
        en = 'Country\tLanguage\tSession source / medium\tSessions\nJapan\tJapanese\tyoutube.com / referral\t7\nHong Kong\tChinese\t(direct) / (none)\t3\nChina\tChinese\t(direct) / (none)\t2\n'
        for enc in ('utf-8-sig', 'utf-16'):
            self.put('2027-01-04/a.csv', en, enc)
            w = self.run_()[1][-1]
            self.assertEqual(w['langs'], {'ja': 7, 'zh-TW': 3, 'zh-CN': 2})
            self.assertEqual(w['yt_sessions'], 7)
        self.put('2027-01-04/a.csv', self.GA, 'cp949')
        self.assertEqual(self.run_()[1][-1]['sessions'], 100)

    def test_ga4_api_json(self):
        self.put('2027-01-04/r.json', {'dimensionHeaders': [{'name': 'eventName'}, {'name': 'customEvent:map'}, {'name': 'customEvent:scene'}], 'metricHeaders': [{'name': 'activeUsers', 'type': 'TYPE_INTEGER'}],
                 'rows': [{'dimensionValues': [{'value': a}, {'value': 'ww2-map'}, {'value': str(s)}], 'metricValues': [{'value': str(n)}]} for a, s, n in
                          [('scene_ready', 1, 100)] + [('timeline_change', s, 100 - 5 * s) for s in range(2, 11)] + [('scene_complete', 10, 40)]]})
        x = self.run_()[1][-1]['works']['ww2-map']
        self.assertEqual((x['reach'][0], x['reach'][-1], len(x['reach'])), (100, 50, 10))
        self.assertAlmostEqual(x['completion'], .4)
        self.assertEqual(x['drop'], (1, .1))

    def test_costs(self):
        self.put('2027-01-04/b.csv', self.YT)
        self.put('c.json', {'data': [{'starting_at': '2027-01-05T00:00:00Z', 'results': [{'amount': '123.78912', 'currency': 'USD'}]}, {'starting_at': '2027-01-11T00:00:00Z', 'results': [{'amount': '999', 'currency': 'USD'}]}]})
        self.put('o.json', {'data': [{'start_time': 1799107200, 'results': [{'amount': {'value': .5, 'currency': 'usd'}}]}]})     # 2027-01-05
        self.put('subscriptions.csv', 'service,monthly_price,currency,start,end\nClaude,36.5,USD,2027-01-08,\nOld,100,USD,2026-01-01,2026-12-31\n')
        _, w, be, _, _ = self.run_()
        w = w[-1]
        self.assertAlmostEqual(w['api']['Claude API'], 1237.8912)        # 센트 → 달러, 다음 주 것은 빼기
        self.assertAlmostEqual(w['api']['OpenAI API'], 500)
        self.assertAlmostEqual(w['subs']['Claude'], 36.5 * 1000 * 12 / 365 * 3)     # 1/8 부터 사흘
        self.assertNotIn('Old', w['subs'])
        self.assertAlmostEqual(be['need'] * be['rpv'], w['cost'])

    def test_same_log_twice(self):
        self.put('2027-01-04/b.csv', self.YT)
        for n in ('x.csv', '2027-01-04/y.csv'):
            self.put(n, 'date,service,amount,currency\n2027-01-05,Claude API,2,USD\n2027-01-05,Claude API,3,USD\n')
        store, w, *_ = self.run_()
        self.assertEqual(w[-1]['api'], {'Claude API': 5000})
        self.assertTrue(any('한 번만' in x for x in store.warn))

    def test_holes(self):
        """자료가 비면 지어내지 않고 '없음'으로 두고, 추천 1순위가 측정 연결이 된다"""
        self.put('2027-01-04/b.csv', self.YT)
        _, w, be, acts, html = self.run_()
        self.assertIsNone(w[-1]['completion'])
        self.assertIsNone(be['ratio'])
        self.assertEqual([a['kind'] for a in acts], ['measure'] * 3)
        self.assertNotIn('class="legend"', html)
        self.assertIn('완주 이벤트', html)

    def test_zero_revenue(self):
        self.put('2027-01-04/b.csv', '콘텐츠,동영상 제목,조회수\nV11OQj2r8Fk,x,10\n')
        self.put('revenue.csv', 'date,revenue_source,amount,currency\n2027-01-10,아직 없음,0,KRW\n')
        self.put('subscriptions.csv', 'service,monthly_price,currency\nClaude,20,USD\n')
        _, _, be, _, html = self.run_()
        self.assertEqual(be['ratio'], 0)
        self.assertIn('아직 0원', html)

    def test_gap_week_and_wrong_period(self):
        self.put('2026-12-21/a.csv', self.GA)
        self.put('2027-01-04/a.csv', self.GA)
        store, w, _, _, html = self.run_()
        self.assertEqual([x['sessions'] for x in w], [100, None, 100])   # 빠진 주를 건너뛰어 비교하지 않는다
        self.assertIn('지난주 값 없음', html)
        self.assertEqual(sum('기간' in x for x in store.warn), 1)

    def test_breakeven_eta(self):
        mk = lambda r, c: {'revenue': r, 'cost': c, 'views': 100}
        self.assertEqual(R.breakeven([mk(r, 100) for r in (50, 60, 70, 80)])['eta'], 2)
        self.assertEqual(R.breakeven([mk(r, 100) for r in (80, 70, 60, 50)])['eta'], -1)
        self.assertIsNone(R.breakeven([mk(r, 100) for r in (80, 90)])['eta'])

    def test_escape(self):
        self.put('2027-01-04/a.csv', '국가,언어,세션수\n<script>alert(1)</script>,ko,5\n')
        self.put('revenue.csv', 'date,revenue_source,amount\n2027-01-05,"<img src=x onerror=alert(1)>",5\n')
        html = self.run_()[4]
        self.assertNotIn('<script>alert', html)
        self.assertNotIn('<img', html)


if __name__ == '__main__':
    unittest.main()
