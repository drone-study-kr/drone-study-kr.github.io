# -*- coding: utf-8 -*-
"""납품 파일의 글: SRT 5개국어, 업로드문구.txt, 납품요약.md, 원본목록"""
import time

from . import color
from .jsonline import FILM, LANGS, LN
from .rules import FPS, is_photo, lut_of, mmss


def stamp(t): ms = round(t * 1000); return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'


def write_srt(kind, film, out):
    F = {}
    for l in LANGS: F[l] = out / f'{FILM[kind]}.{l}.srt'; F[l].write_bytes('\n'.join(f'{i}\n{stamp(e["start"])} --> {stamp(e["end"])}\n{e["text"][l].strip()}\n' for i, e in enumerate(film['captions'], 1)).encode('utf8'))
    return F


def tags(K, limit=480):
    """유튜브 태그 칸은 영상 하나에 한 줄뿐이다. 언어마다 앞의 것부터 고르게 담는다"""
    o = []
    for i in range(max(len(K[l]) for l in LANGS)):
        for l in LANGS:
            if i < len(K[l]) and K[l][i].strip() not in o and len(', '.join(o + [K[l][i].strip()])) <= limit: o.append(K[l][i].strip())
    return ', '.join(o)


def write_copy(D, out):
    o = []
    for k in ('longform', 'shorts'):
        if k not in D: continue
        M = D[k]['meta']; o += ['=' * 32, FILM[k], '=' * 32, '']
        for l in LANGS:
            o += [f'[{LN[l]} {l} · 제목]', M['title'][l].strip(), '', f'[{LN[l]} {l} · 설명]', M['description'][l].strip()] + (['', *[f'{v["label"][l].strip()}\n{v["url"]}' for v in M['relatedVideos']]] if M['relatedVideos'] else []) + ['', f'[{LN[l]} {l} · 검색 키워드]', ', '.join(w.strip() for w in M['keywords'][l]), '', '']
        o += ['[태그 칸에 한 번에 붙일 줄 · 5개국어 섞음]', tags(M['keywords']), '', '[관련 동영상]', *([f'{v["label"]["ko"].strip()}  {v["url"]}' for v in M['relatedVideos']] or ['비어 있음. 올릴 때 골라 넣는다']), '', '']
    (out / '업로드문구.txt').write_bytes('\r\n'.join('\n'.join(o).split('\n')).encode('utf-8-sig'))


def table(head, rows): esc = lambda v: str(v).replace('|', '/').replace('\n', ' '); return '\n'.join(['| ' + ' | '.join(head) + ' |', '|' + '---|' * len(head), *['| ' + ' | '.join(map(esc, r)) + ' |' for r in rows]])


def write_summary(D, done, notes, enc, out, files):
    o = [f'# 납품요약 · {D["slug"]}', '', f'판정: **합격** · 검사 {sum(len(x["Q"].rows) for x in done.values())}항목 모두 통과 · {time.strftime("%Y-%m-%d %H:%M")} · {enc}', '', '## 사람이 볼 것', '', '- [ ] `모자이크검수.jpg`: 가려야 할 얼굴에 모두 초록 번호가 있고, 노란 네모(안 가림)와 회색 네모(얼굴 아님)가 맞는지', '- [ ] 차량 번호판, 유리에 비친 얼굴이 남지 않았는지(번호판은 자동으로 찾지 못한다)', '- [ ] 원본에 카메라 워터마크가 찍혀 있지 않은지', '- [ ] 자막의 사실과 번역이 맞는지', '- [ ] 배경 음악을 써도 되는지', '- [ ] 썸네일(최종본, 글자 없는 본)을 함께 냈는지. 이 도구는 만들지 않는다']
    if notes: o += ['', '## 알림(막지는 않음)', ''] + [f'- {n["line"]}번째 줄: {n["what"]}' + (f' → {n["fix"]}' if n['fix'] else '') for n in notes]
    for k, x in done.items():
        o += ['', f'## {FILM[k]} 실측', '', table(['항목', '잰 값', '기준'], [[r['item'], r['value'], r['rule']] for r in x['Q'].rows])]
        rows = [[i + 1, c['source'], c['type'], lut_of(c), ' '.join(f'{n}{I["look"][v]:+g}' for n, v in (('노출', 'exposure'), ('대비', 'contrast'), ('온도', 'temperature'), ('채도', 'saturation')) if I['look'][v]) or '그대로', *[f'{I["color"].get(v, 0):.1f}%' + (' ⚠' if I['color'].get(v, 0) > color.LIMIT[v] else '') for v in ('high', 'black', 'sat')], f'{I["faces"]}장' if c['blurFaces'] else '끔', '사진' if is_photo(c) else '소리 없음' if g is None else f'{g:+.1f} dB', I['fixed'] or '-'] for i, (c, I, g) in enumerate(zip(D[k]['clips'], x['G'], x['gain']))]
        o += ['', f'### {FILM[k]} 클립별 색·얼굴·소리', '', table(['#', '원본', '유형', 'LUT', '보정', '날림', '뭉개짐', '과채도', '모자이크', '소리 크기', '자동 보정'], rows)]
    Z = [[FILM[k], i + 1, c['source'], M['people'], f'{M["masked"]}장', f'{M["cover"] * 100:.1f}%(가장 낮은 곳 {M["low"] * 100:.0f}%)', f'{M["spill"] * 100:.1f}%', '0' if not M['miss'] else len(M['miss']), '0' if not M['stray'] else len(M['stray']), ' · '.join(([f'TV 속 얼굴 {len(M["tv"])}'] if M['tv'] else []) + ([f'직접 제외 {M["skipped"]}'] if M['skipped'] else []) + ([f'얼굴 아님 {len(M["ghost"])}'] if M['ghost'] else [])) or '-'] for k, x in done.items() for i, (c, I) in enumerate(zip(D[k]['clips'], x['G'])) for M in [I['mosaic']] if M]
    if Z: o += ['', '## 모자이크 검수', '', '원본과 결과를 모든 장에서 견준 값이다. 덮음은 얼굴 안쪽이 가려진 비율, 얼굴 밖은 모자이크가 얼굴을 벗어난 비율이다.', '', table(['편', '#', '원본', '얼굴', '가린 장', '덮음', '얼굴 밖', '놓침', '엉뚱한 자리', '가리지 않은 것'], Z)]
    o += ['', '## 파일', ''] + [f'- {n}' for n in files] + ['']
    (out / '납품요약.md').write_text('\n'.join(o), 'utf8')


def write_sheet(D, done, work, out):
    """모자이크검수.jpg: 클립마다 결과 장면 몇 장에 번호와 네모를 얹은 그림"""
    from PIL import Image, ImageDraw
    from . import draw
    L = [(f'{FILM[k]} {i + 1}번째 클립 · {c["source"]}', work[k] / f's_{I["key"]}.jpg', I['mosaic']) for k, x in done.items() for i, (c, I) in enumerate(zip(D[k]['clips'], x['G'])) if I['mosaic'] and (work[k] / f's_{I["key"]}.jpg').is_file()]
    if not L: return
    P = [Image.open(p) for _, p, _ in L]; W = max(p.width for p in P); o = Image.new('RGB', (W, sum(p.height + 52 for p in P)), '#15181c'); d, y, f = ImageDraw.Draw(o), 0, draw._load('ko', 26)
    for (s, _, M), p in zip(L, P): d.text((12, y + 9), f'{s} · 얼굴 {M["people"]}명 · 덮음 {M["cover"] * 100:.0f}% · 얼굴 밖 {M["spill"] * 100:.0f}%', font=f, fill='white'); o.paste(p, (0, y + 52)); y += p.height + 52
    if max(o.size) > 16000: o = o.resize((round(o.width * 16000 / max(o.size)), round(o.height * 16000 / max(o.size))))
    o.save(out / '모자이크검수.jpg', quality=86)


def inventory(rows): return '# 원본목록\n\n금강은 이 표의 파일 이름과 길이만 쓴다. 세로는 쇼츠, 가로는 롱폼에만 넣는다.\n\n' + table(['파일(source)', '길이(초)', '방향', '크기', '장/초', '비트', '소리', '쓸 곳'], rows) + '\n'
