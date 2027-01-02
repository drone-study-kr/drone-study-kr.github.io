#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""scripts/register_work.py 검사. 저장소를 임시 폴더에 옮겨 놓고 거기서만 돌린다(공개 파일은 읽기만 한다)

  python scripts/test_register_work.py
"""
import contextlib, copy, glob, hashlib, io, json, os, shutil, sys, tempfile, unittest

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
REAL = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import register_work as RW

L = RW.LANGS
five = lambda *v: dict(zip(L, v))
SLUG, NOVEL = 'roman-empire-map', 'test-novel-3d'


def synthetic():
    """one-earth.json 이 아직 없는 브랜치에서 쓰는 작은 자료"""
    e = lambda i, l, y, t: dict(id=i, l=l, hist_year=y, x=12.5, y=41.9, o='S', t={k.lower(): [v, v + '.'] for k, v in t.items()})
    ui = lambda n: dict(doc=n, title=n, count='{n}/2', rome='Rome', voyage='Age of Sail', night='Night')
    d = dict(cat=[['soc', 'S', ['rome']], ['eco', 'E', ['voyage']], ['cul', 'C', []]], ui={l.lower(): ui('2') for l in L},
             events=[e('r-753', 'rome', -753, five('건국 전승', 'Founding legend', '建国伝承', '建城傳說', '建城传说')), e('r1a', 'rome', -509, five('공화정', 'Republic', '共和政', '共和政', '共和政')),
                     e('d1453', 'voyage', 1453, five('함락', 'Fall', '陥落', '陷落', '陷落'))])
    return json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n'


def make_base(to):
    """필요한 파일만. 작품 HTML 은 머리 부분만 있으면 된다"""
    def put(rel, cut=False):
        dst = os.path.join(to, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        if cut:
            with open(os.path.join(REAL, rel), encoding='utf-8') as f, open(dst, 'w', encoding='utf-8', newline='\n') as g:
                g.write(f.read(24000))
        else:
            shutil.copy(os.path.join(REAL, rel), dst)
    for g in ('*.html', 'assets/*.js*', 'assets/*/*.js*', 'episodes/*/episode.json', 'scripts/*.py', 'scripts/*.json', 'scripts/qa_rules/*.json', 'specials/index.html',
              'assets/thumbs/*', 'museum/img/*-thumb.webp', 'specials/img/*', 'museum/silkroad/*.js', 'scripts/llms/*', 'blog/*/index.html', 'museum-lobby/*', 'assets/relics/*.html'):
        for p in glob.glob(os.path.join(REAL, g)):
            if os.path.isfile(p):
                put(os.path.relpath(p, REAL))
    for g in ('museum/*.html', 'specials/*-3d.html'):
        for p in glob.glob(os.path.join(REAL, g)):
            put(os.path.relpath(p, REAL), cut=True)
    if not os.path.exists(os.path.join(to, RW.EARTH)):
        with open(os.path.join(to, RW.EARTH), 'w', encoding='utf-8', newline='\n') as f:
            f.write(synthetic())
    RW.Repo(to).tool('build_llms').sync()                                       # 머리만 옮긴 쪽에 맞춘 llms.txt 에서 시작한다


def novel():
    """지어낸 소설. 실제 작품의 사실을 적지 않는다"""
    return {
        'schema': RW.SCHEMA, 'slug': NOVEL, 'status': 'public', 'category': 'museum',
        'title': five('시험용 소설', 'Test Novel', 'テスト小説', '測試小說', '测试小说'),
        'timeline': None, 'noTimeline': '소설 속 이야기',
        'oneEarth': {'layer': 'testnovel', 'group': 'cul', 'name': five('시험 소설', 'Test Novel', 'テスト小説', '測試小說', '测试小说')},
        'literature': {'text': 'S1', 'unit': five('장', 'chapter', '章', '章', '章'), 'count': 12},
        'sources': [{'id': 'S1', 'type': 'text', 'title': '시험용 소설', 'author': '아무개', 'year': '1900'}],
        'facts': [{'id': 'F1', 'claim': '주인공은 항구에서 떠난다', 'sources': [{'ref': 'S1', 'at': '1장'}], 'status': 'confirmed'},
                  {'id': 'F2', 'claim': '배는 이름 없는 섬에서 가라앉는다', 'sources': [{'ref': 'S1', 'at': '9장'}], 'status': 'confirmed'}],
        'events': [
            {'id': 'tn1', 'year': 1890, 'll': [-1.55, 47.21], 'certainty': 'real', 'place': five('낭트', 'Nantes', 'ナント', '南特', '南特'),
             'title': five('출항', 'Departure', '出航', '啟航', '启航'), 'text': five('배가 항구를 떠났다.', 'The ship left port.', '船が港を出た。', '船離開港口。', '船离开港口。'), 'facts': ['F1'], 'fog': {'at': 0}},
            {'id': 'tn2', 'year': 1891, 'll': [-20.0, 30.0], 'certainty': 'estimated', 'place': five('대서양', 'Atlantic', '大西洋', '大西洋', '大西洋'),
             'title': five('폭풍', 'Storm', '嵐', '風暴', '风暴'), 'text': five('돛대가 부러졌다.', 'The mast broke.', '帆柱が折れた。', '桅杆折斷。', '桅杆折断。'), 'facts': ['F1'], 'fog': {'at': 0}},
            {'id': 'tn3', 'year': 1892, 'll': [-30.0, 20.0], 'certainty': 'imagined', 'place': five('이름 없는 섬', 'Nameless island', '名もなき島', '無名島', '无名岛'),
             'title': five('침몰', 'Sinking', '沈没', '沉沒', '沉没'), 'text': five('배가 가라앉았다.', 'The ship went down.', '船が沈んだ。', '船沉了。', '船沉了。'), 'facts': ['F2'],
             'fog': {'at': 9, 'teaser': {'title': five('9장에서 열림', 'Opens at chapter 9', '第9章で開く', '第9章開啟', '第9章开启'), 'text': five('더 읽으면 보입니다.', 'Read on to see it.', '読み進めると見えます。', '繼續閱讀即可看到。', '继续阅读即可看到。')}}}]}


class Base(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.seed = tempfile.mkdtemp(prefix='rw-seed-')
        make_base(cls.seed)

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.seed)

    def setUp(self):
        self.root = tempfile.mkdtemp(prefix='rw-')
        shutil.rmtree(self.root)
        shutil.copytree(self.seed, self.root)
        self.addCleanup(shutil.rmtree, self.root)

    def run_(self, *a):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = RW.main([*a, '--root', self.root])
        self.out = out.getvalue() + err.getvalue()
        return code

    def p(self, rel):
        return os.path.join(self.root, *rel.split('/'))

    def load(self, rel):
        with open(self.p(rel), encoding='utf-8') as f:
            return json.load(f)

    def save(self, rel, o):
        os.makedirs(os.path.dirname(self.p(rel)), exist_ok=True)
        with open(self.p(rel), 'w', encoding='utf-8', newline='\n') as f:
            f.write(o if isinstance(o, str) else json.dumps(o, ensure_ascii=False, indent=1))

    def tree(self):
        r = {}
        for d, _, fs in os.walk(self.root):
            for f in fs:
                with open(os.path.join(d, f), 'rb') as h:
                    r[os.path.relpath(os.path.join(d, f), self.root).replace(os.sep, '/')] = hashlib.md5(h.read()).hexdigest()
        return r

    def diff(self, before):
        now = self.tree()
        return sorted(k for k in {*before, *now} if before.get(k) != now.get(k))

    def rome(self):
        self.assertEqual(self.run_('--slug', SLUG, '--init', '--layer', 'rome'), 0, self.out)
        return self.load(RW.meta_path(SLUG))

    def add_novel(self, m=None):
        """작품 파일 · 대표 그림 · 홈 카드는 사람이 만든다. 여기서는 흉내만 낸다"""
        m = m or novel()
        self.save('specials/%s.html' % NOVEL, '<!doctype html><title>t</title>')
        shutil.copy(glob.glob(self.p('specials/img/*'))[0], self.p('specials/img/test-novel-thumb.webp'))
        with open(self.p('index.html'), encoding='utf-8', newline='') as f:
            h = f.read()
        sp = ''.join('<span data-l="%s">%s</span>' % (l, m['title'].get(l, '')) for l in L)
        card = '<li data-topic="masterworks" data-bm="%s"><a href="./specials/%s.html"><img src="x"> <h3>%s</h3><p>%s</p></a></li>' % (NOVEL, NOVEL, sp, sp)
        at = h.index('<li data-topic="', h.index('id="mw3"'))
        with open(self.p('index.html'), 'w', encoding='utf-8', newline='') as f:
            f.write(h[:at] + card + h[at:])
        self.save(RW.meta_path(NOVEL), m)


class Existing(Base):
    def test_import_equals_live(self):
        self.rome()
        before = self.tree()
        self.assertEqual(self.run_('--slug', SLUG, '--check'), 0, self.out)
        self.assertEqual(self.run_('--slug', SLUG), 0, self.out)
        self.assertEqual(self.diff(before), [])

    def test_init_never_overwrites(self):
        self.rome()
        before = self.tree()
        self.assertEqual(self.run_('--slug', SLUG, '--init', '--layer', 'rome'), 2)
        self.assertEqual(self.diff(before), [])

    def test_one_edit_reaches_all(self):
        m = self.rome()
        live = self.load(RW.EARTH)
        m['title']['ko'], m['timeline']['start'], m['oneEarth']['name']['en'] = '로마 제국사', -753, 'Roman world'
        m['category'] = 'world_history'
        m['events'][0]['text']['en'] = 'Edited once.'
        m.pop('short', None)
        self.save(RW.meta_path(SLUG), m)
        before = self.tree()
        self.assertEqual(self.run_('--slug', SLUG, '--dry-run'), 0, self.out)
        self.assertEqual(self.run_('--slug', SLUG, '--check'), 1, self.out)
        self.assertEqual(self.diff(before), [], '--dry-run 과 --check 는 아무것도 쓰지 않는다')
        self.assertEqual(self.run_('--slug', SLUG), 0, self.out)
        changed = self.diff(before)
        for f in (RW.EARTH, RW.THEME, RW.HOMELINE, RW.HOME, 'assets/shell/next-works.json', 'assets/search/search-index.json', 'llms-full.txt'):
            self.assertIn(f, changed)
        self.assertFalse([f for f in changed if f.endswith('.html') and f != RW.HOME or f.endswith('.js') and f != 'assets/search/search-engine.js'], changed)
        now = self.load(RW.EARTH)
        self.assertEqual(now['ui']['en']['rome'], 'Roman world')
        self.assertEqual([a['id'] for a, b in zip(live['events'], now['events']) if a != b], [m['events'][0]['id']])
        row = next(w for w in self.load(RW.HOMELINE)['works'] if w['id'] == SLUG)
        self.assertEqual((row['a'], row['t'][0], row['cat'], row['y'][0]), (-753, '로마 제국사', 'world_history', 'BC 753–AD 476'))
        where = [k for k, c in self.load(RW.THEME)['categories'].items() if SLUG in c['works']]
        self.assertEqual(where, ['world_history'])
        self.assertEqual(self.run_('--slug', SLUG, '--check'), 0, self.out)
        before = self.tree()
        self.assertEqual(self.run_('--all'), 0, self.out)
        self.assertEqual(self.diff(before), [], '두 번 돌려도 같다')
        for s in ('build_home_timeline', 'build_next', 'build_search', 'build_llms'):          # 저장소에 원래 있던 검사도 통과
            self.assertEqual(os.system('"%s" -B "%s" --check > %s' % (sys.executable, self.p('scripts/%s.py' % s), os.devnull)), 0, s)

    def test_year_change_keeps_order(self):
        m = self.rome()
        m['events'][0]['year'] = -400
        self.save(RW.meta_path(SLUG), m)
        self.assertEqual(self.run_('--slug', SLUG), 0, self.out)
        y = [e['hist_year'] for e in self.load(RW.EARTH)['events']]
        self.assertEqual(y, sorted(y))

    def test_published_id_cannot_vanish(self):
        m = self.rome()
        gone = m['events'].pop()['id']
        self.save(RW.meta_path(SLUG), m)
        before = self.tree()
        self.assertEqual(self.run_('--slug', SLUG), 2)
        self.assertIn(gone, self.out)
        self.assertEqual(self.diff(before), [])
        m['retired'] = [gone]
        self.save(RW.meta_path(SLUG), m)
        self.assertEqual(self.run_('--slug', SLUG), 0, self.out)
        self.assertNotIn(gone, [e['id'] for e in self.load(RW.EARTH)['events']])

    def test_failed_write_is_undone(self):
        m = self.rome()
        m['timeline']['start'], m['events'][0]['text']['en'] = -753, 'Edited once.'
        self.save(RW.meta_path(SLUG), m)
        before, real, n = self.tree(), RW.put_bytes, []
        def broken(path, data):
            n.append(path)
            if len(n) == 2:
                raise OSError('disk full')
            real(path, data)
        RW.put_bytes = broken
        try:
            self.assertEqual(self.run_('--slug', SLUG), 2)
        finally:
            RW.put_bytes = real
        self.assertEqual(self.diff(before), [])

    def test_crlf_checkout(self):
        m = self.rome()
        with open(self.p(RW.THEME), 'rb') as f:
            t = f.read()
        with open(self.p(RW.THEME), 'wb') as f:
            f.write(t.replace(b'\n', b'\r\n'))
        m['category'] = 'world_history'
        self.save(RW.meta_path(SLUG), m)
        self.assertEqual(self.run_('--slug', SLUG), 0, self.out)
        with open(self.p(RW.THEME), 'rb') as f:
            t = f.read()
        self.assertEqual(t.count(b'\n'), t.count(b'\r\n'))

    def test_without_one_earth(self):
        m = self.rome()
        os.remove(self.p(RW.EARTH))
        self.assertEqual(self.run_('--slug', SLUG, '--dry-run'), 2)
        self.assertEqual(self.run_('--slug', SLUG, '--dry-run', '--without-one-earth'), 0, self.out)
        self.assertIn('건너뜀', self.out)


class Literary(Base):
    def test_new_work(self):
        n = sum(len(c[2]) for c in self.load(RW.EARTH)['cat'])
        self.add_novel()
        self.assertEqual(self.run_('--slug', NOVEL), 0, self.out)
        d = self.load(RW.EARTH)
        e = {x['id']: x for x in d['events'] if x['l'] == 'testnovel'}
        self.assertEqual(len(e), 3)
        self.assertEqual((e['tn1'].get('np'), e['tn1']['m']['ko'], e['tn1'].get('uncertainty')), (None, '낭트', None))
        self.assertEqual((e['tn2']['m']['ko'], e['tn2']['m']['zh-cn'], e['tn2']['uncertainty']), ('대서양 (추정)', '大西洋（推定）', 'estimated'))
        self.assertEqual((e['tn3']['np'], e['tn3']['uncertainty'], e['tn3']['fog']), (1, 'imagined', {'at': 9, 'of': 12}))
        leak = json.dumps(e['tn3'], ensure_ascii=False)
        for w in ('침몰', '가라앉', 'Sinking', 'went down', '沈', '沉', '이름 없는 섬', 'Nameless'):
            self.assertNotIn(w, leak, '안개 뒤의 글이 새면 안 된다')
        for l in L:
            self.assertEqual(d['ui'][l.lower()]['testnovel'], novel()['oneEarth']['name'][l])
            self.assertIn('/%d' % (n + 1), d['ui'][l.lower()]['count'])
        self.assertIn(NOVEL, self.load(RW.THEME)['categories']['museum']['works'])
        self.assertNotIn(NOVEL, [w['id'] for w in self.load(RW.HOMELINE)['works']])
        self.assertIn(NOVEL, [w['w'] for w in self.load('assets/shell/next-works.json')['works']])
        self.assertIn("CLIP['gold']", self.out)
        for f in ('llms.txt', 'llms-full.txt'):                                  # 새 작품이 AI 안내에도 저절로 실린다
            with open(self.p(f), encoding='utf-8') as h:
                s = h.read()
            self.assertTrue('`%s`' % NOVEL in s and 'https://usannote.com/specials/%s.html' % NOVEL in s, f)
        mine = s.split('- ID: `%s`' % NOVEL)[1].split('\n### ')[0]
        self.assertIn('아무개, 시험용 소설, 1900', mine)
        for w in ('침몰', 'Sinking', '이름 없는 섬'):
            self.assertNotIn(w, mine, '안개 뒤의 글이 새면 안 된다')
        self.assertEqual(self.run_('--slug', NOVEL, '--check'), 0, self.out)

    def test_draft_is_never_written(self):
        m = novel()
        m['status'] = 'draft'
        self.save(RW.meta_path(NOVEL), m)
        before = self.tree()
        self.assertEqual(self.run_('--slug', NOVEL, '--dry-run'), 0, self.out)
        self.assertEqual(self.run_('--slug', NOVEL), 2)
        self.assertEqual(self.run_('--all', '--check'), 0, self.out)
        self.assertEqual(self.diff(before), [])

    def test_bad_sources_stop_everything(self):
        ev = lambda k: (lambda m: m['events'][k])
        mytl = next(iter(self.load(RW.MYTL)['ev']))
        other = next(e['id'] for e in self.load(RW.EARTH)['events'] if e['l'] == 'rome')
        cases = {
            '빠진 언어': lambda m: m['title'].pop('ja'),
            '빈 글': lambda m: ev(0)(m)['text'].update(en=' '),
            '외국어 칸의 한글': lambda m: ev(0)(m)['text'].update(en='The ship 배'),
            '번체 칸의 간체': lambda m: ev(0)(m)['title'].update({'zh-TW': '启航'}),
            '영문 숫자 축약': lambda m: ev(0)(m)['text'].update(en='It cost 5M francs.'),
            '0년': lambda m: ev(0)(m).update(year=0),
            '경위도 뒤바뀜': lambda m: ev(0)(m).update(ll=[10, 120]),
            '번호 겹침': lambda m: ev(0)(m).update(id='tn2'),
            '내 연표와 겹침': lambda m: ev(0)(m).update(id=mytl),
            '다른 작품과 겹침': lambda m: ev(0)(m).update(id=other),
            '없는 팩트': lambda m: ev(0)(m).update(facts=['F9']),
            '팩트 없음': lambda m: ev(0)(m).pop('facts'),
            '없는 출처': lambda m: m['facts'][0]['sources'][0].update(ref='S9'),
            '출처 없는 팩트': lambda m: m['facts'][0].update(sources=[]),
            '확인하지 않은 팩트': lambda m: m['facts'][0].update(status='unverified'),
            '실제/추정/상상 없음': lambda m: ev(0)(m).pop('certainty'),
            '안개 밖의 장': lambda m: ev(2)(m)['fog'].update(at=13),
            '안개 글 없음': lambda m: ev(2)(m)['fog'].pop('teaser'),
            '안개 글에 답이 샘': lambda m: ev(2)(m)['fog']['teaser']['text'].update(en='Sinking ahead'),
            '오타 난 칸': lambda m: ev(0)(m).update(certainity='real'),
            '없는 분류': lambda m: m.update(category='novel'),
            '화면 글과 겹치는 이름': lambda m: m['oneEarth'].update(layer='title'),
        }
        self.add_novel()
        for name, f in cases.items():
            with self.subTest(name):
                m = copy.deepcopy(novel())
                f(m)
                self.save(RW.meta_path(NOVEL), m)
                before = self.tree()
                self.assertEqual(self.run_('--slug', NOVEL), 2, name + '\n' + self.out)
                self.assertEqual(self.diff(before), [])


if __name__ == '__main__':
    unittest.main()
