"""대표 프레임 비교 시트: python3 sheet.py <mp4 폴더> <경로 실측 폴더> <나올 그림.jpg> [글꼴]
   줄마다 한 편, 칸마다 그 시각의 장면. 흰 점선은 가운데 가로 480px 안전영역. 마지막 두 칸은 899번과 0번"""
import sys, os, json, subprocess as sp
from PIL import Image, ImageDraw, ImageFont
D, CK, OUT = sys.argv[1:4]; FONT = sys.argv[4] if len(sys.argv) > 4 else None
ROWS = [('sail-hard', '대항해시대 · 과격', [.0, 1.7, 2.6, 3.3, 3.55, 3.85, 6.9, 10.5]), ('sail-soft', '대항해시대 · 완만', [.0, 1.7, 2.6, 3.3, 3.55, 3.85, 6.9, 10.5]), ('rome', '로마 제국', [.0, 1.8, 3.4, 4.0, 5.6, 6.8, 8.3, 10.3]), ('mongol', '몽골 제국', [.0, 1.5, 3.0, 4.3, 6.3, 8.6, 11.5, 13.0]), ('normandy', '노르망디', [.0, 1.0, 2.8, 4.4, 5.6, 7.7, 11.0, 13.6]), ('stardust', '별의 먼지', [.0, 2.2, 2.75, 5.3, 8.6, 12.4, 13.5, 14.3])]
w, h, g, L, T = 216, 384, 8, 232, 96; f = lambda s: ImageFont.truetype(FONT, s) if FONT else ImageFont.load_default(s)
S = Image.new('RGB', (L + 10 * (w + g) + 36, T + len(ROWS) * (h + 34) + 14), (14, 17, 22)); d = ImageDraw.Draw(S); d.text((24, 22), 'FPV 시리즈 · 세로 9:16 · 15초 무한 루프 · 대표 프레임 비교', font=f(32), fill=(232, 234, 238)); d.text((24, 62), '흰 점선 = 가운데 가로 480px 안전영역(영상에는 없음) · 오른쪽 두 칸 = 마지막 899번과 처음 0번 프레임', font=f(18), fill=(160, 168, 178))
def frame(p, n): b = sp.check_output(['ffmpeg', '-v', 'error', '-ss', f'{max(0, n / 60 - .004):.4f}', '-i', p, '-frames:v', '1', '-vf', f'scale={w}:{h}:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']); return Image.frombytes('RGB', (w, h), b)
for r, (k, name, ts) in enumerate(ROWS):
    p = os.path.join(D, f'fpv_{k}_9x16_1080p60.mp4'); y = T + r * (h + 34); c = json.load(open(os.path.join(CK, f'check_{k}.json'))); a, _, b = name.partition(' · ')
    d.text((24, y + 6), a, font=f(26), fill=(240, 240, 240)); d.text((24, y + 40), b, font=f(22), fill=(240, 196, 110)); info = [f"관통 {c['cross']}", f"가장 가까운 거리 {c['clear']:.2f}" + ('' if k == 'stardust' else 'm'), f"안전영역 {c['safeIn']}/{c['safeN']}", f"중심 최대 ±{c['safeMax']:.0f}px"]
    for i, s in enumerate(info): d.text((24, y + 84 + i * 28), s, font=f(18), fill=(176, 184, 194))
    for i, n in enumerate([round(t * 60) for t in ts] + [899, 0]):
        x = L + i * (w + g) + (28 if i > 7 else 0); m = frame(p, n); q = ImageDraw.Draw(m)
        for X in (w * 300 // 1080, w * 780 // 1080):
            for Y in range(0, h, 12): q.line([(X, Y), (X, Y + 4)], fill=(255, 255, 255))
        S.paste(m, (x, y)); d.text((x + 2, y + h + 3), f'{n / 60:.2f}초' if i < 8 else f'{n}번 프레임', font=f(16), fill=(150, 158, 168))
S.save(OUT, quality=90); print(OUT, S.size)
