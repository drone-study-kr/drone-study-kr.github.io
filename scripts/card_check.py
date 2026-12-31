#!/usr/bin/env python3
"""홈 목록 카드 공통 규격 검사. 카드를 추가하거나 고친 뒤, 푸시 전에 실행한다.

  python3 scripts/card_check.py              전체 검사 (통과 0 · 불합격 1)
  python3 scripts/card_check.py --selftest   일부러 어긋난 카드를 넣어 검사기가 잡는지 확인

규격 값은 index.html 의 <style id="usan-card-spec"> 한 곳에만 있다. 이 파일은 그 값을 읽어 비교한다.
필요: pip install playwright, 크롬(USAN_QA_CHROME 또는 playwright install chromium)
"""
import argparse, functools, http.server, os, shutil, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
VIEWS = [(360, 780), (390, 844), (844, 390), (1440, 900)]
THEMES = ['navy', 'light', 'dark', 'pink', 'orange']
LANGS = ['ko', 'en', 'ja', 'zh-TW', 'zh-CN']

JS = r'''() => {
  const E = 0.6, bad = [], root = getComputedStyle(document.documentElement);
  const v = n => parseFloat(root.getPropertyValue(n)), BAR = v('--cs-bar'), GAP = v('--cs-gap'), RAD = v('--cs-rad'), TH = v('--mo-th');
  if (![BAR, GAP, RAD, TH].every(isFinite)) return {n: 0, bad: ['usan-card-spec 규격 값을 읽지 못함']};
  const cards = [...document.querySelectorAll('.card.acc')].filter(c => c.getClientRects().length && c.closest('#panel-history,#panel-economy,main'));
  let n = 0;
  for (const c of cards) {
    n++;
    const id = c.dataset.bm || c.id || '(이름 없음)', say = m => bad.push(id + ': ' + m);
    const eq = (k, a, b) => { if (!(Math.abs(a - b) <= E)) say(k + ' ' + a.toFixed(1) + 'px (규격 ' + b + 'px)'); };
    if (!c.classList.contains('c34')) { say('c34 클래스 없음'); continue; }
    if (!c.dataset.topic) say('data-topic 없음 (카테고리 색을 정할 수 없음)');
    const q = s => c.querySelector(s), t = q('.c34-thumb'), m = q('.c34-head .meta'), o = q('.c34-open'), h = q('h3');
    if (!t || !m || !o || !h) { say('썸네일·연도 칩·열기·제목 가운데 빠진 것이 있음'); continue; }
    const R = e => e.getBoundingClientRect(), r = R(c), a = R(t), y = R(m), z = R(o), s = getComputedStyle(c), b = getComputedStyle(c, '::before');
    const px = x => parseFloat(x) || 0;
    eq('띠→썸네일', a.left - r.left - BAR, GAP); eq('위 여백', a.top - r.top, GAP); eq('오른쪽 여백', r.right - z.right, GAP);
    if (!q('.card-detail:not([hidden])')) eq('아래 여백', r.bottom - y.bottom, GAP);
    eq('썸네일 폭', a.width, TH); eq('썸네일 높이', a.height, TH * 3 / 4); eq('연도 칩 폭', y.width, a.width); eq('연도 칩 왼쪽', y.left, +a.left.toFixed(1));
    eq('열기 높이', z.height, +y.height.toFixed(1));
    for (const k of ['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight']) {
      eq('카드 모서리', px(s['border' + k + 'Radius']), RAD); eq('띠 모서리', px(b['border' + k + 'Radius']), RAD);
    }
    eq('띠가 왼쪽 테두리에서 벗어남', px(b.left) + px(s.borderLeftWidth), 0); eq('띠가 위 테두리에서 벗어남', px(b.top) + px(s.borderTopWidth), 0);
    eq('띠가 아래 테두리에서 벗어남', px(b.bottom) + px(s.borderBottomWidth), 0);
    eq('띠 폭', px(b.backgroundSize), BAR);
    if (h.scrollWidth > h.clientWidth + 1) say('제목 잘림');
    if (r.right > document.documentElement.clientWidth + E) say('화면 밖으로 넘침');
  }
  for (const c of document.querySelectorAll(':is(#mw3,#sci3,#mus3) li')) {
    if (!c.getClientRects().length) continue;
    n++;
    const say = m => bad.push((c.dataset.bm || '(이름 없음)') + ': ' + m), l = c.querySelector('a'), i = c.querySelector('img');
    const eq = (k, a, b) => { if (!(Math.abs(a - b) <= E)) say(k + ' ' + a.toFixed(1) + 'px (규격 ' + b + 'px)'); };
    if (!c.dataset.topic) say('data-topic 없음 (카테고리 색을 정할 수 없음)');
    if (!l || !i || !c.querySelector('h3')) { say('링크·사진·제목 가운데 빠진 것이 있음'); continue; }
    const r = l.getBoundingClientRect(), a = i.getBoundingClientRect(), b = getComputedStyle(l, '::before');
    eq('띠→사진', a.left - r.left - BAR, 8); eq('사진 위', a.top - r.top, 0); eq('사진 오른쪽', r.right - a.right, 0);
    eq('사진 높이', a.height, +(a.width * 9 / 16).toFixed(1)); eq('사진 모서리', parseFloat(getComputedStyle(i).borderTopLeftRadius), RAD);
    eq('띠 폭', parseFloat(b.backgroundSize), BAR); eq('띠 모서리', parseFloat(b.borderTopLeftRadius), RAD); eq('띠 왼쪽', parseFloat(b.left), 0);
  }
  if (document.documentElement.scrollWidth > innerWidth) bad.push('가로 넘침');
  return {n, bad};
}'''

BREAK = '''() => { const c = document.querySelector('.card.acc.c34'), d = c.cloneNode(true);
  d.dataset.bm = 'selftest'; d.removeAttribute('data-topic'); d.style.setProperty('padding', '3px', 'important');
  d.style.setProperty('border-radius', '4px', 'important'); c.after(d); }'''


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    ap = argparse.ArgumentParser(description='홈 목록 카드 공통 규격 검사')
    ap.add_argument('--selftest', action='store_true')
    args = ap.parse_args()
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{srv.server_port}/'
    chrome = os.environ.get('USAN_QA_CHROME') or shutil.which('google-chrome')
    fails, seen, errs = {}, 0, []
    views, themes, langs = (VIEWS[1:2], ['navy'], ['ko']) if args.selftest else (VIEWS, THEMES, LANGS)
    with sync_playwright() as p:
        br = p.chromium.launch(**({'executable_path': chrome} if chrome else {}))
        for w, h in views:
            for lang in langs:
                pg = br.new_context(viewport={'width': w, 'height': h}, locale=lang).new_page()
                pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
                pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
                pg.goto(base + 'index.html', wait_until='load')
                pg.wait_for_function("document.querySelector('.card.acc.c34 .c34-thumb')")
                pg.wait_for_timeout(1200)
                got = pg.evaluate('document.documentElement.dataset.lang')
                if got != lang:
                    fails.setdefault(f'언어가 {lang} 로 열리지 않음 ({got})', []).append(f'{w}×{h}')
                if args.selftest:
                    pg.evaluate(BREAK)
                tabs = pg.locator('[role=tablist] [role=tab]')
                for th in themes:
                    pg.evaluate('t => { document.documentElement.dataset.theme = t }', th)
                    for i in range(tabs.count()):
                        if not tabs.nth(i).is_visible():
                            continue
                        tabs.nth(i).evaluate('e => e.click()')
                        for fav in (False, True):
                            pg.evaluate("f => document.querySelectorAll('.card.acc.c34').forEach(c => c.classList.toggle('is-fav', f))", fav)
                            pg.wait_for_timeout(30)
                            res = pg.evaluate(JS)
                            seen += res['n']
                            for b in res['bad']:
                                fails.setdefault(b, []).append(f'{w}×{h} {lang} {th}' + (' 즐겨찾기' if fav else ''))
                pg.context.close()
        br.close()
    if args.selftest:
        hit = [k for k in fails if k.startswith('selftest')]
        other = [k for k in fails if not k.startswith('selftest')]
        ok = any('data-topic' in k for k in hit) and any('여백' in k for k in hit) and any('모서리' in k for k in hit) and not other
        print('\n'.join(hit + other)); print('자가 점검', '통과' if ok else '실패')
        return 0 if ok else 1
    for k, where in fails.items():
        print(f'✗ {k}  [{len(where)}곳 · 예: {where[0]}]')
    for e in sorted(set(errs)):
        print('✗ pageerror', e)
    if not seen:
        print('✗ 카드를 하나도 찾지 못함')
    ok = seen and not fails and not errs
    print(f'카드 {seen:,}회 검사 · 규격 위반 {len(fails)}종 · pageerror {len(errs)} →', '통과' if ok else '불합격')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
