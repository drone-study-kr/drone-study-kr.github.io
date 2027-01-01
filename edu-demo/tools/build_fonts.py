#!/usr/bin/env python3
"""화면에 쓰는 글자만 담은 글꼴과 css/fonts.css 를 만든다. 글을 고치면 다시 돌린다.
   python3 edu-demo/tools/build_fonts.py <PretendardVariable.ttf 또는 .woff2> <Hahmlet[wght].ttf> <Noto CJK 폴더>
   필요한 것: pip install fonttools brotli. 글꼴은 모두 SIL OFL 1.1"""
import json, re, subprocess, sys, pathlib
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
R = pathlib.Path(__file__).resolve().parents[1]; OUT = R / 'fonts'; OUT.mkdir(exist_ok=True)
pre, hah, noto = sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3])
js = """global.window={};for(const f of ['content','site-texts','i18n'])require(process.argv[1]+'/js/'+f+'.js');
const S=[[],[],[],[],[]],H=[[],[],[],[],[]];const walk=(o,k)=>{if(typeof o==='string'){S.forEach(s=>s.push(o));return}
if(Array.isArray(o)&&o.length===5&&o.every(x=>typeof x==='string')){o.forEach((x,i)=>{S[i].push(x);if(/^(title|h|pTitle|pLineT|pEmbT|pSpecT|pSrcT|qrTitle|lost1|lost2|sure|ago|about|course|base|top)$/.test(k))H[i].push(x)});return}
if(o&&typeof o==='object')for(const q in o)walk(o[q],Array.isArray(o)?k:q)};walk([window.EDU,window.EDU_SITE,window.EDU_UI],'');console.log(JSON.stringify([S.map(s=>s.join('')),H.map(s=>s.join(''))]))"""
body, head = json.loads(subprocess.check_output(['node', '-e', js, str(R)]))
ASCII = ''.join(map(chr, range(32, 127))) + '°±–—‘’“”…·×−「」『』《》（）？！，。、：；％'
for p in ('js/app.js', 'js/x-extinction.js', 'js/x-cheomseongdae.js', 'js/x-migration.js', 'index.html'): body[0] += ''.join(re.findall('[가-힣]', (R / p).read_text()))
def cut(src, text, out, num=-1, wght=None):
    f = TTFont(src, fontNumber=num) if num >= 0 else TTFont(src)
    if wght and 'fvar' in f: f = instancer.instantiateVariableFont(f, {'wght': wght})
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'calt', 'ccmp', 'locl', 'mark', 'palt'] if False else ['kern', 'ccmp', 'locl', 'mark']; o.name_IDs = [0, 1, 2, 5, 6, 13, 14]; o.notdef_outline = True; o.hinting = False
    s = subset.Subsetter(o); s.populate(text=text); s.subset(f); f.flavor = 'woff2'; f.save(OUT / out)
    miss = {c for c in text if ord(c) > 32 and ord(c) not in f.getBestCmap()}
    print(f'{out}: {(OUT/out).stat().st_size//1024} KB, 없는 글자 {"".join(sorted(miss)) or 0}')
css = ['/* tools/build_fonts.py 가 만든다. 화면에 쓰는 글자만 담았다. Pretendard, Hahmlet, Noto Sans/Serif CJK (SIL OFL 1.1) */']; files = []
def face(fam, file, w): files.append('fonts/' + file); css.append(f'@font-face{{font-family:"{fam}";src:url("../fonts/{file}?v=1.1") format("woff2");font-weight:{w};font-display:swap}}')
ALLNAMES = '한국어English日本語繁體中文简体中文'
cut(pre, ASCII + body[0] + body[1] + 'āĀ', 'sans-ko.woff2', wght=(400, 800)); face('Edu Ko', 'sans-ko.woff2', '400 800')
cut(hah, ASCII + head[0] + head[1], 'title-ko.woff2', wght=600); face('Edu Title Ko', 'title-ko.woff2', 600)
# 페이지 안의 언어 단추에는 다섯 언어의 이름이 함께 나온다
IDX = {'ja': (2, 0), 'tw': (3, 3), 'cn': (4, 2)}   # Noto CJK .ttc 안의 차례: JP 0, KR 1, SC 2, TC 3
for k, (i, n) in IDX.items():
    for w, name in ((400, 'Regular'), (700, 'Bold')):
        cut(noto / f'NotoSansCJK-{name}.ttc', ALLNAMES + ''.join(c for c in body[i] + '「」『』《》（）？！，。、：；・' if ord(c) > 0x2e7f or c in '・“”‘’…'), f'sans-{k}-{w}.woff2', num=n); face(f'Edu {k}', f'sans-{k}-{w}.woff2', '400 500' if w == 400 else '600 800')
    cut(noto / 'NotoSerifCJK-Bold.ttc', ''.join(c for c in head[i] + '，。、？！' if ord(c) > 0x2e7f), f'title-{k}.woff2', num=n); face(f'Edu Title {k}', f'title-{k}.woff2', 600)
css.append(':root{--sans:"Edu Ko","Edu ja","Edu tw","Edu cn",sans-serif;--disp:"Edu Title Ko","Edu Ko",serif}')
for l, k in (('ja', 'ja'), ('zh-TW', 'tw'), ('zh-CN', 'cn')): css.append(f':lang({l}){{--sans:"Edu Ko Latin","Edu {k}","Edu Ko",sans-serif;--disp:"Edu Title {k}","Edu Title Ko","Edu {k}",serif}}')
# 일본어·중국어 화면의 숫자와 라틴 글자는 한국어 화면과 같은 글꼴
css.insert(1, '@font-face{font-family:"Edu Ko Latin";src:url("../fonts/sans-ko.woff2?v=1.1") format("woff2");font-weight:400 800;font-display:swap;unicode-range:U+20-7E,U+B0,U+B1,U+D7,U+2212,U+100-17F}')
css.append('body,button,input,.btn[lang]{font-family:var(--sans)}')
(R / 'css/fonts.css').write_text('\n'.join(css) + '\n')
s = (R / 'sw.js').read_text(); s = re.sub(r'/\*FONTS\*/.*?\];', '/*FONTS*/ ' + ', '.join(f"'{f}'" for f in sorted(set(files))) + '];', s, flags=re.S); (R / 'sw.js').write_text(s)
