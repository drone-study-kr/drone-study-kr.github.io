#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""다음 추천작 카드(assets/shell/usn-next.js, 규격 S36)의 작품 목록 assets/shell/next-works.json 을 만든다

  python3 scripts/build_next.py            다시 만든다
  python3 scripts/build_next.py --check    원본과 어긋났는지만 본다

차례는 assets/theme-map.json 의 works 순서 그대로다. 같은 장르의 다음 편을 먼저, 그 장르가 끝나면 다음 장르의 첫 편을 권한다.
지도는 그 편의 episode.json 에 사람이 정해 둔 관련 지도(quiz.next)에서 2~3편을 권하고, n 에 적는다.
한 바퀴를 돌면 모든 작품이 한 번씩 나온다. 본 작품을 따로 기록하지 않는다. 새 작품은 theme-map.json 에 적고 이 파일을 다시 돌린다.
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets/shell/next-works.json')
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']
SKIP = {'storm-sea-showcase-3d'}                      # 끝이 없는 바다 전시. 권하지도 않는다
THUMB = {'chibi-battle-3d': 'specials/img/chibi-card.webp', 'divine-comedy-3d': 'specials/img/comedy-card.webp', 'journey-to-the-west-3d': 'specials/img/xiyouji-card.webp', '20000-leagues-3d': 'specials/img/nautilus-card.webp'}


def load(p):
    return json.load(open(os.path.join(ROOT, p), encoding='utf-8'))


def build():
    home = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    maps = load('assets/wordbook/maps.json')['maps']
    out = []
    for key, c in load('assets/theme-map.json')['categories'].items():
        for w in c['works']:
            if w in SKIP:
                continue
            if w.endswith('-map'):
                path, thumb = w + '.html', 'assets/thumbs/%s.webp' % w
                t = maps.get(w[:-4]) or [load('episodes/%s/episode.json' % w[:-4])['title'][l] for l in LANGS]
            else:
                path = next(d + w + '.html' for d in ('museum/', 'specials/') if os.path.exists(os.path.join(ROOT, d + w + '.html')))
                thumb = THUMB.get(w) or next(p for p in ('museum/img/%s-thumb.webp' % w, 'specials/img/%s-thumb.webp' % w[:-3]) if os.path.exists(os.path.join(ROOT, p)))
                m = re.search(r'data-bm="%s"><a [^>]*><img [^>]*>\s*<h3>(.*?)</h3>' % re.escape(w), home, re.S)
                t = re.findall(r'<span[^>]*>(.*?)</span>', m[1]) if m else []
                if len(t) != 5:
                    t = load('assets/wordbook/%s.json' % w)['title']
            assert len(t) == 5 and all(t) and os.path.exists(os.path.join(ROOT, path)) and os.path.exists(os.path.join(ROOT, thumb)), w
            out.append(dict(w=w, p=path, i=thumb, t=t, c=c['color'], b=c['band']))
            if w.endswith('-map'):
                out[-1]['n'] = load('episodes/%s/episode.json' % w[:-4])['quiz']['next'][:3]
    names = {x['w'] for x in out}
    for x in out:                                     # 없는 작품, 자기 자신, 같은 작품 두 번은 권하지 않는다
        n = x.get('n')
        assert n is None or 2 <= len(n) == len(set(n)) and x['w'] not in n and set(n) <= names, x['w']
    return json.dumps(dict(_='scripts/build_next.py 가 만든다. 손으로 고치지 않는다', works=out), ensure_ascii=False, separators=(',', ':')) + '\n'


if __name__ == '__main__':
    s = build()
    if '--check' in sys.argv:
        same = os.path.exists(OUT) and open(OUT, encoding='utf-8').read() == s
        print('next-works.json ' + ('원본과 같음' if same else '원본과 다름: python3 scripts/build_next.py'))
        sys.exit(0 if same else 1)
    open(OUT, 'w', encoding='utf-8').write(s)
    print('작품 %d편' % len(json.loads(s)['works']))
