#!/usr/bin/env python3
"""신화·중세 아이콘의 원본. 그림은 이 파일에만 적는다.  python3 assets/myth-icons/build.py [--check]

만드는 것: sprite.svg(<use> 용) · myth-icons.js(스크립트 용) · svg/<이름>.svg · svg/<이름>-s.svg(파일로 쓸 때)
색은 두 가지다. 선은 currentColor, 금빛은 --mi-gold(없으면 #D6B674). 아이콘마다 금빛은 '이야기가 깃든 한 곳'에만 쓴다.
큰 그림은 64칸(28px 이상), 작은 그림(-s)은 24칸(27px 이하)이다.
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
G = 'var(--mi-gold,#D6B674)'
ICONS = {
    # 물에서 솟는 검. 금빛 = 칼끝의 빛
    'excalibur': (
        '<path d="M32 2.500 28.600 9.500V41h6.800V9.500Z"/><path d="M32 12v23" opacity=".5"/>'
        '<path d="M16 37.500c1.600 3 5 3.800 9 3.800h14c4 0 7.400-.8 9-3.800"/><path d="M30 41.300V51M34 41.300V51M30 46.200h4"/>'
        '<path d="M22.500 53.600c3-2.600 6-2.600 9.500 0s6.500 2.600 9.500 0"/><path d="M10 53.600c2.400-1.900 4.800-2.400 7.400-1.400M54 53.600c-2.400-1.900-4.800-2.400-7.400-1.400M15.500 59.800c5.500-2.800 11-2.800 16.500 0s11 2.800 16.500 0" opacity=".7"/>'
        '<path data-g d="M45 8.500c.7 4.300 2.200 5.800 6.500 6.500-4.300.7-5.800 2.200-6.500 6.500-.7-4.300-2.200-5.800-6.500-6.500 4.300-.7 5.800-2.200 6.500-6.500Z"/>',
        '<path d="M12 1.500 10.500 4.300v10.900h3V4.300Z"/><path d="M6 13.600c.7 1.200 2 1.600 3.600 1.600h4.800c1.600 0 2.900-.4 3.600-1.600M12 15.400v4"/><path d="M5 21.200c2.300-1.700 4.700-1.700 7 0s4.700 1.700 7 0"/>'
        '<path data-g d="M18 3c.35 1.900 1.100 2.650 3 3-1.900.35-2.650 1.100-3 3-.35-1.900-1.100-2.650-3-3 1.900-.35 2.650-1.100 3-3Z"/>'),
    # 위에서 본 원탁과 열두 자리. 금빛 = 비워 둔 자리
    'round-table': (
        '<circle cx="32" cy="32" r="18"/><circle cx="32" cy="32" r="13.500" opacity=".5"/>'
        '<path d="M32 25.500c1.100 3.900 2.600 5.400 6.500 6.500-3.900 1.100-5.400 2.600-6.500 6.500-1.100-3.900-2.600-5.400-6.500-6.500 3.900-1.100 5.400-2.600 6.500-6.500Z"/>{seats12}',
        '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.300" data-f/>{seats8}'),
    # 벼랑 위의 성. 금빛 = 불 켜진 창
    'citadel': (
        '<path d="M24 45V17.500h-2v-5h4v2.600h4v-2.600h4v2.600h4v-2.600h4v5h-2V45"/><path d="M24 32h-1.500v-3h-3.200v3h-3.200v-3h-3.200v5.500h1.600V45M41.500 25.500 47 17l5.500 8.500ZM43.300 25.500V45M50.700 25.500V45M40 33.500h3.300"/>'
        '<path d="M28.400 45v-6.200a3.600 3.600 0 0 1 7.200 0V45"/><path d="M8 45h48"/><path d="M10.500 45.500l4 7 5.500-1.500 4 7.500 8-4 7 4.500 4-7.500 6 1.500 4.500-7.500" opacity=".65"/><path d="M47 17V8.500l6 2.300-6 2.300"/>'
        '<path data-g d="M29.800 30v-3.800a2.200 2.200 0 0 1 4.400 0V30Z"/>',
        '<path d="M8 17V6.500h2.200V8h1.600V6.500h1.600V8H15V6.500h1.600V17" /><path d="M8 11.500H4.500V17M16.600 11h3V17M3 17h18M5 17l1.800 3.500L10 19l2.500 2.500L15 19l3 1.500L19.500 17"/>'
        '<path data-g d="M11 13.800v-1.900a1.300 1.300 0 0 1 2.600 0v1.900Z"/>'),
    # 기사의 방패. 금빛 = 길잡이별. 실제 가문의 문장은 쓰지 않는다
    'knight-shield': (
        '<path d="M32 6.500c6.500 3.800 13 5.300 20 5.300v17.700c0 13.300-7.500 22.300-20 28-12.500-5.700-20-14.700-20-28V11.800c7 0 13.500-1.500 20-5.300Z"/>'
        '<path d="M32 11.700c5 2.700 10 4.100 15.600 4.400v13.400c0 10.700-5.700 18-15.600 22.900-9.900-4.900-15.600-12.200-15.600-22.900V16.100C22 15.800 27 14.400 32 11.700Z" opacity=".5"/>'
        '<path d="M17.300 36.500 32 27.800l14.700 8.700M19.800 42.200 32 35l12.200 7.200"/>'
        '<path data-g d="M32 15.200c.6 3.300 1.700 4.400 5 5-3.300.6-4.400 1.700-5 5-.6-3.300-1.700-4.400-5-5 3.300-.6 4.400-1.700 5-5Z"/>',
        '<path d="M12 2.500c2.400 1.400 4.900 2 7.500 2v6.700c0 5-2.800 8.300-7.500 10.300-4.700-2-7.500-5.300-7.500-10.300V4.500c2.600 0 5.100-.6 7.500-2Z"/><path d="M5.400 14.400 12 10.700l6.600 3.700"/>'
        '<path data-g d="M12 5.200c.25 1.250.75 1.750 2 2-1.250.25-1.750.75-2 2-.25-1.250-.75-1.750-2-2 1.250-.25 1.750-.75 2-2Z"/>'),
    # 성배. 금빛 = 잔 위의 빛
    'grail': (
        '<path d="M17 23.500h30c0 10.800-5.200 17.500-15 17.500s-15-6.700-15-17.500Z"/><path d="M18.200 29.800c8.900 2.700 18.700 2.700 27.600 0" opacity=".6"/>'
        '<path d="M30 41v3.400M34 41v3.400"/><path d="M27.400 46.900c0-1.700 2-2.500 4.600-2.500s4.600.8 4.600 2.500-2 2.500-4.600 2.500-4.600-.8-4.600-2.500Z"/>'
        '<path d="M30 49.400c-.4 3.400-3 5.100-8.500 6.400V58.500h21v-2.700c-5.500-1.300-8.100-3-8.500-6.400"/><path data-f d="M32 33.200l1.900 1.900-1.900 1.900-1.900-1.900Z"/>'
        '<path data-g data-l d="M32 17V6.500M22.800 17.600l-4.300-7.300M41.200 17.600l4.300-7.300"/>',
        '<path d="M6 9.500h12c0 4.400-2.100 6.800-6 6.800s-6-2.400-6-6.800ZM12 16.300v3M7.800 21.300c.4-1.500 1.900-2 4.200-2s3.800.5 4.200 2Z"/>'
        '<path data-g data-l d="M12 6.500v-4M8 6.600 6.300 3.700M16 6.600l1.700-2.900"/>'),
}


def seats(n, c, r, s, skip):
    """자리 n 개. 맨 위 하나가 금빛이다"""
    import math
    o = ''
    for i in range(n):
        a = 2 * math.pi * i / n
        x, y = c + r * math.sin(a), c - r * math.cos(a)
        o += '<circle cx="%.2f" cy="%.2f" r="%s"%s/>' % (x, y, s + (.5 if i == 0 else 0), ' data-g' if i == 0 else skip)
    return o


def body(s):
    s = s.replace('{seats12}', seats(12, 32, 25, 2.5, '')).replace('{seats8}', seats(8, 12, 9.400, 1.2, ' data-f'))
    s = s.replace('data-g data-l', 'stroke="%s"' % G).replace('data-g', 'fill="%s" stroke="none"' % G).replace('data-f', 'fill="currentColor" stroke="none"')
    return s.replace('" />', '"/>')


def files():
    A = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"'
    out, sym, js = {}, '', []
    for k, v in ICONS.items():
        for i, (box, w) in enumerate(((64, 2.2), (24, 1.5))):
            n, b = k + ('-s' if i else ''), body(v[i])
            sym += '<symbol id="%s" viewBox="0 0 %d %d"><g %s stroke-width="%s">%s</g></symbol>\n' % (n, box, box, A, w, b)
            out['svg/%s.svg' % n] = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" color="#F1F0EB"><g %s stroke-width="%s">%s</g></svg>\n' % (box, box, A, w, b)
            js.append("'%s':[%d,%s,'%s']" % (n, box, w, b))
    out['sprite.svg'] = '<svg xmlns="http://www.w3.org/2000/svg">\n' + sym + '</svg>\n'
    out['myth-icons.js'] = """/* 신화·중세 아이콘 v1.0. build.py 가 만든 파일이라 손으로 고치지 않는다
   USAN_MYTH_ICON('excalibur',{size:40})            → <svg> 글자열. 27px 이하면 작은 그림을 저절로 고른다
   USAN_MYTH_ICON('grail',{size:20,title:'성배'})   → 읽어 주는 이름을 붙인다(없으면 장식으로 숨긴다)
   USAN_MYTH_ICON.names                             → 이름 다섯 개
   색: 선은 글자색(color), 금빛은 CSS 변수 --mi-gold */
(function(w){
'use strict';
var D={
""" + ',\n'.join(js) + """
};
function esc(s){ return String(s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function icon(n,o){ o=o||{}; var s=o.size||32,d=D[s<28?n+'-s':n]; if(!d) return ''; return '<svg class="mi'+(o.cls?' '+esc(o.cls):'')+'" viewBox="0 0 '+d[0]+' '+d[0]+'" width="'+s+'" height="'+s+'" '+(o.title?'role="img" aria-label="'+esc(o.title)+'"':'aria-hidden="true" focusable="false"')+'><g fill="none" stroke="currentColor" stroke-width="'+d[1]+'" stroke-linecap="round" stroke-linejoin="round">'+d[2]+'</g></svg>'; }
icon.names=Object.keys(D).filter(function(k){ return !/-s$/.test(k); });
w.USAN_MYTH_ICON=icon;
})(window);
"""
    return out


if __name__ == '__main__':
    bad = 0
    os.makedirs(os.path.join(HERE, 'svg'), exist_ok=True)
    for f, s in files().items():
        p = os.path.join(HERE, f)
        if '--check' in sys.argv:
            if not os.path.exists(p) or open(p, encoding='utf-8').read() != s:
                bad += 1; print('🔴 원본과 다름', f)
        else:
            open(p, 'w', encoding='utf-8').write(s)
    print('아이콘 %d종 × 2크기' % len(ICONS), '다름 %d' % bad if '--check' in sys.argv else '만듦')
    sys.exit(bad > 0)
