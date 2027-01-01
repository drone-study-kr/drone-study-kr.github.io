"""완성 mp4 실측: python3 verify.py <폴더> [결과.json]
   규격(1080×1920 · 60fps · 900장 · 소리 없음)과 이음매(899→0 차이가 앞뒤 걸음과 같은 크기인지), 번개 횟수, 갑자기 튄 장"""
import sys, os, json, subprocess as sp, statistics as st
import numpy as np
W, H = 270, 480
FILMS = ['sail-hard', 'sail-soft', 'rome', 'mongol', 'normandy', 'stardust']
def probe(f):
    q = json.loads(sp.check_output(['ffprobe', '-v', 'error', '-count_packets', '-show_entries', 'stream=codec_type,width,height,r_frame_rate,nb_read_packets,pix_fmt:format=duration,size', '-of', 'json', f]))
    v = [s for s in q['streams'] if s['codec_type'] == 'video'][0]
    return dict(size=f"{v['width']}x{v['height']}", fps=v['r_frame_rate'], frames=int(v['nb_read_packets']), audio=sum(s['codec_type'] == 'audio' for s in q['streams']), sec=float(q['format']['duration']), MB=round(int(q['format']['size']) / 1e6, 1))
def scan(f):
    p = sp.Popen(['ffmpeg', '-v', 'error', '-i', f, '-vf', f'scale={W}:{H}:flags=area,format=gray', '-f', 'rawvideo', '-'], stdout=sp.PIPE); A = []
    while True:
        b = p.stdout.read(W * H)
        if len(b) < W * H: break
        A.append(np.frombuffer(b, 'u1'))
    A = np.array(A, dtype=np.int16); d = np.abs(np.roll(A, -1, 0) - A).mean(1); L = A.mean(1); n = len(A)
    near = [d[n - 3], d[n - 2], d[0], d[1]]; seam = d[n - 1]
    # 번쩍임: 평균 밝기가 20(255 기준) 넘게 오르는 묶음을 세어 1초 안에 가장 많은 수
    up = [i for i in range(n) if L[(i + 2) % n] - L[i] > 20 and L[i % n] - L[i - 1] < 8]; up = [i for i in up if not any(j in up for j in ((i - 1) % n, (i - 2) % n, (i - 3) % n))]; worst = max([sum(0 <= (b - a) % n < 60 for b in up) for a in up] or [0])
    med = [st.median(d[[(i + k) % n for k in range(-6, 7)]]) for i in range(n)]; pops = [i for i in range(n) if d[i] > med[i] * 2 + 4 and not any(0 <= (i - u) % n < 30 or (u - i) % n < 3 for u in up)]
    return dict(seam=round(float(seam), 2), around=[round(float(x), 2) for x in near], seam_ratio=round(float(seam / np.mean(near)), 2), luma_899_0=[round(float(L[-1]), 1), round(float(L[0]), 1)], luma_range=[round(float(L.min()), 1), round(float(L.max()), 1)], black=int((L < 8).sum()), flashes_per_sec=worst, pops=pops)
if __name__ == '__main__':
    d = sys.argv[1]; R = {}
    for f in FILMS:
        p = os.path.join(d, f'fpv_{f}_9x16_1080p60.mp4')
        if os.path.exists(p): R[f] = {**probe(p), **scan(p)}; print(f, json.dumps(R[f], ensure_ascii=False))
    if len(sys.argv) > 2: json.dump(R, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
