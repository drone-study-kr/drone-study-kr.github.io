"""글꼴 묶음 만들기. 자주 쓰는 글자까지 넣어 문구를 바꿔도 대부분 그대로 쓸 수 있다. 없는 글자는 검사(QA-04)가 잡는다.
  pip install fonttools brotli && python3 bake/build_fonts.py <NotoSerifCJK-Bold.ttc> <source-serif-4-latin-700-normal.woff2> <Pretendard-Bold.woff2> <jetbrains-mono-latin-800-normal.woff2>
원본은 모두 SIL Open Font License 1.1 (fonts/OFL.txt)."""
import os, shutil, sys
from fontTools import subset
from fontTools.ttLib import TTCollection, TTFont

TTC, SS4, PRE, JBM = sys.argv[1:5]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fonts')


def enc(codec, rows, cols):
    o = set()
    for a in rows:
        for b in cols:
            try: o.add(ord(bytes([a, b]).decode(codec)))
            except (UnicodeDecodeError, TypeError): pass
    return o


def cut(f, uni, path):
    o = subset.Options(); o.layout_features = ['kern', 'liga', 'locl', 'palt']; o.hinting = False; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    s = subset.Subsetter(o); s.populate(unicodes=uni); s.subset(f); f.flavor = 'woff2'; f.save(path); print(os.path.basename(path), os.path.getsize(path) // 1024, 'KB')


ASC = set(range(0x20, 0x7f)) | set(map(ord, '·–—‘’“”…×°「」『』、。，！？：；・ー（）'))
HI = range(0xA1, 0xFF)
SETS = {'KR': enc('euc_kr', range(0xB0, 0xC9), HI), 'JP': enc('euc_jp', range(0xB0, 0xD0), HI) | set(range(0x3040, 0x3100)),
        'TC': enc('big5', range(0xA4, 0xC7), list(range(0x40, 0x7F)) + list(HI)), 'SC': enc('gb2312', range(0xB0, 0xD8), HI)}
names = [f['name'].getDebugName(1) for f in TTCollection(TTC).fonts]
for r, u in SETS.items():
    cut(TTFont(TTC, fontNumber=[i for i, n in enumerate(names) if n.endswith(r)][0]), u | ASC, os.path.join(OUT, f'NotoSerif{r}-Bold.woff2'))
cut(TTFont(PRE), set(range(0x20, 0x7f)), os.path.join(OUT, 'Pretendard-Bold-latin.woff2'))
cut(TTFont(JBM), {0x30, 0x31}, os.path.join(OUT, 'JetBrainsMono-ExtraBold-01.woff2'))
shutil.copy(SS4, os.path.join(OUT, 'SourceSerif4-Bold-latin.woff2'))
