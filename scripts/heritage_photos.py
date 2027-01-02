#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""유물 팝업의 실물 사진. 라이선스를 확인한 사진만 저장소에 넣고 출처를 함께 적는다

  python3 scripts/heritage_photos.py --check                           적힌 사진의 라이선스 · 출처 · 파일을 확인한다
  python3 scripts/heritage_photos.py --list                            아직 사진이 없는 유물
  python3 scripts/heritage_photos.py --suggest colosseum               Wikimedia Commons 에서 쓸 수 있는 사진 후보를 찾아 보여 준다(넣지 않는다)
  python3 scripts/heritage_photos.py --add colosseum "File:….jpg"      Commons 의 그 파일을 확인하고 넣는다
  python3 scripts/heritage_photos.py --add-local sungnyemun 사진.jpg --title "숭례문" --author "국가유산청" --license KOGL-1 --source https://…
                                                                       공공누리처럼 직접 받은 사진을 넣는다. 출처 쪽을 사람이 열어 유형을 확인한 뒤에만 쓴다

받는 것   PD · CC0 · CC BY · CC BY-SA · 공공누리 제1유형(KOGL-1)
받지 않는 것   비영리(NC) · 변경 금지(ND) · 공공누리 제2~4유형 · GFDL 만 붙은 것 · 라이선스를 읽지 못한 것
사진은 저장소에 담아 보여 준다. 방문자의 브라우저가 바깥 주소를 부르지 않는다
넣은 사진이 그 유물이 맞는지는 기계가 알 수 없으므로 사람이 눈으로 확인한다
"""
import argparse, datetime, html, io, json, os, re, sys, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REL = 'assets/heritage/photos.json'
API = 'https://commons.wikimedia.org/w/api.php'
AGENT = 'UsanNoteHeritage/1.0 (https://usannote.com)'
WIDTH = 960
KOGL = 'https://www.kogl.or.kr/info/license.do'
ABOUT = '유물 팝업의 실물 사진. scripts/heritage_photos.py 가 라이선스를 확인해 적는다. 사진이 없는 유물은 도해만 보여 준다'
NEED = ('src', 'w', 'h', 'title', 'author', 'license', 'licenseUrl', 'source', 'changes', 'verified')


def norm(s):
    """라이선스 이름을 화면에 적을 모양으로. 받지 않는 것이면 None"""
    t = re.sub(r'[\s_-]+', ' ', str(s or '')).strip().lower()
    if re.search(r'\b(nc|nd)\b|noncommercial|noderiv', t):
        return None
    if re.match(r'(pd\b|public domain)', t):
        return 'PD'
    if re.match(r'cc ?0\b|cc zero', t):
        return 'CC0'
    m = re.match(r'cc by( sa)? (\d\.\d)(?: ([a-z]{2,5}))?$', t)
    if m:
        return 'CC BY%s %s%s' % ('-SA' if m[1] else '', m[2], ' ' + m[3].upper() if m[3] else '')
    if re.match(r'(kogl|공공누리) ?(type |제)?1(유형)?$', t):
        return 'KOGL-1'
    return None


def read(root=ROOT):
    f = os.path.join(root, REL)
    return json.load(open(f, encoding='utf-8')) if os.path.exists(f) else dict(about=ABOUT, items={})


def verify(root, ids):
    """(잘못된 것 목록, 사진 수). build_heritage.py --check 가 함께 부른다"""
    bad, J = [], read(root)['items']
    for k, x in J.items():
        miss = [n for n in NEED if not x.get(n)]
        if k not in ids:
            bad.append('%s: 그런 유물이 없음' % k)
        if miss:
            bad.append('%s: 빈 항목 %s' % (k, ', '.join(miss)))
            continue
        if norm(x['license']) != x['license']:
            bad.append('%s: 쓸 수 없는 라이선스 %s' % (k, x['license']))
        bad += ['%s: %s 는 https 주소여야 함' % (k, n) for n in ('licenseUrl', 'source') if not x[n].startswith('https://')]
        if not re.fullmatch(r'photo/[\w-]+\.webp', x['src']) or not os.path.exists(os.path.join(root, 'assets/heritage', x['src'])):
            bad.append('%s: 사진 파일이 저장소에 없음 %s' % (k, x['src']))
    return bad, len(J)


def api(**q):
    q.update(format='json', formatversion='2', action='query')
    r = urllib.request.Request(API + '?' + urllib.parse.urlencode(q), headers={'User-Agent': AGENT})
    return json.load(urllib.request.urlopen(r, timeout=30))


def plain(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', str(s or '')))).strip()


def info(page):
    """Commons 파일 하나 -> 적을 내용. 쓸 수 없으면 None"""
    i = (page.get('imageinfo') or [None])[0]
    if not i:
        return None
    m = {k: v.get('value') for k, v in (i.get('extmetadata') or {}).items()}
    lic, by = norm(m.get('LicenseShortName')), plain(m.get('Artist'))
    if not lic or (not by and lic not in ('PD', 'CC0')) or not re.match(r'image/(jpeg|png|webp)', i.get('mime', '')):
        return None
    url = (m.get('LicenseUrl') or '').replace('http://', 'https://') or ('https://creativecommons.org/publicdomain/mark/1.0/' if lic == 'PD' else '')
    return dict(title=re.sub(r'^File:|\.\w+$', '', page['title']), author=by or 'Unknown', license=lic, licenseUrl=url, source=i['descriptionurl'], _get=i.get('thumburl') or i['url'])


PROP = dict(prop='imageinfo', iiprop='url|mime|size|extmetadata', iiurlwidth=str(WIDTH))


def put(k, x, data):
    from PIL import Image, ImageOps
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert('RGB')
    im.thumbnail((WIDTH, WIDTH))
    f = 'photo/%s.webp' % k
    os.makedirs(os.path.join(ROOT, 'assets/heritage/photo'), exist_ok=True)
    im.save(os.path.join(ROOT, 'assets/heritage', f), 'WEBP', quality=80, method=6)
    J = read()
    J['about'] = ABOUT
    J['items'][k] = dict(src=f, w=im.width, h=im.height, title=x['title'], author=x['author'], license=x['license'], licenseUrl=x['licenseUrl'], source=x['source'], changes='resized, WebP', verified=datetime.date.today().isoformat())
    J['items'] = dict(sorted(J['items'].items()))
    with open(os.path.join(ROOT, REL), 'w', encoding='utf-8') as g:
        g.write(json.dumps(J, ensure_ascii=False, indent=1) + '\n')
    print('넣음: %s · %s · %s · %d×%d' % (k, x['author'], x['license'], im.width, im.height))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--list', action='store_true')
    ap.add_argument('--suggest', default='')
    ap.add_argument('--add', nargs=2, metavar=('ID', 'FILE'))
    ap.add_argument('--add-local', nargs=2, metavar=('ID', 'PATH'))
    for n in ('title', 'author', 'license', 'source'):
        ap.add_argument('--' + n, default='')
    a = ap.parse_args()
    H = json.load(open(os.path.join(ROOT, 'assets/heritage/heritage.json'), encoding='utf-8'))['items']
    k = a.suggest or (a.add or a.add_local or [''])[0]
    if k and k not in H:
        sys.exit('그런 유물이 없습니다: ' + k)
    if a.list:
        J = read()['items']
        print('\n'.join('%-22s %s / %s' % (i, e['n'][0], e['n'][1]) for i, e in H.items() if i not in J))
    elif a.suggest:
        R = api(generator='search', gsrsearch='filetype:bitmap ' + H[k]['n'][1], gsrnamespace='6', gsrlimit='30', **PROP)
        for p in sorted((R.get('query') or {}).get('pages', []), key=lambda p: p.get('index', 99)):
            x = info(p)
            if x:
                print('%s\n   %s · %s\n   %s' % (p['title'], x['author'][:60], x['license'], x['source']))
    elif a.add:
        t = a.add[1] if a.add[1].startswith('File:') else 'File:' + a.add[1]
        x = info(api(titles=t, **PROP)['query']['pages'][0])
        if not x:
            sys.exit('쓸 수 없습니다(파일이 없거나, 라이선스나 작가를 확인하지 못했거나, 받지 않는 라이선스): ' + t)
        put(k, x, urllib.request.urlopen(urllib.request.Request(x['_get'], headers={'User-Agent': AGENT}), timeout=60).read())
    elif a.add_local:
        lic = norm(a.license)
        if not lic or not (a.title and a.author and a.source.startswith('https://')):
            sys.exit('--title --author --license --source(https) 가 모두 있어야 하고, 라이선스는 PD · CC0 · CC BY · CC BY-SA · KOGL-1 만 받습니다')
        m = re.match(r'CC BY(-SA)? (\d\.\d)', lic)
        url = KOGL if lic == 'KOGL-1' else 'https://creativecommons.org/licenses/by%s/%s/' % ('-sa' if m[1] else '', m[2]) if m else 'https://creativecommons.org/publicdomain/%s/1.0/' % ('zero' if lic == 'CC0' else 'mark')
        put(k, dict(title=a.title, author=a.author, license=lic, licenseUrl=url, source=a.source), open(a.add_local[1], 'rb').read())
    else:
        bad, n = verify(ROOT, set(H))
        print('실물 사진 %d장 · %s' % (n, '이상 없음' if not bad else '고칠 것 %d건\n  ' % len(bad) + '\n  '.join(bad)))
        sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
