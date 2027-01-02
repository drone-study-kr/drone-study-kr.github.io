#!/usr/bin/env python3
"""검사기를 시험할 가짜 업로드 묶음을 만든다. 영상은 ffmpeg 시험 화면, 자막과 제목은 예시 글이다.

  python tools/ops/samples/make_package.py 새폴더     새폴더/sample_ready 와 새폴더/sample_blocked"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path

LINES = {
    "en": "This is sample line", "ko": "예시 자막입니다", "ja": "これは見本の字幕です", "zh-TW": "這是範例字幕", "zh-CN": "这是示例字幕",
    "es": "Esta es una línea de ejemplo", "fr": "Ceci est une ligne d'exemple", "de": "Dies ist eine Beispielzeile", "pt": "Esta é uma linha de exemplo",
    "hi": "यह एक नमूना पंक्ति है", "id": "Ini adalah baris contoh", "vi": "Đây là dòng ví dụ", "th": "นี่คือบรรทัดตัวอย่าง", "ar": "هذا سطر تجريبي",
    "ru": "Это пример строки", "it": "Questa è una riga di esempio", "tr": "Bu bir örnek satırdır", "nl": "Dit is een voorbeeldregel", "pl": "To jest przykładowy wiersz",
}
META = {"localizations": {
    "en": {"title": "Sample Title for the Upload Checker: Roman Empire Map in Eight Scenes",
           "description": "Sample description for testing.\n\nExplore the map: https://usannote.com/roman-empire-map.html"},
    "ko": {"title": "업로드 검사기를 시험하기 위한 예시 제목입니다: 로마 제국 지도를 여덟 장면으로 따라가며 처음부터 끝까지 살펴보기",
           "description": "시험용 예시 설명입니다.\n\n지도에서 직접 보기: https://usannote.com/roman-empire-map.html"},
}}


def ff(*args):
    subprocess.run(["ffmpeg", "-hide_banner", "-v", "error", "-y", *map(str, args)], check=True, stdin=subprocess.DEVNULL)


def video(path, size="1920x1080", fps=30, gain=0.0, sec=12):
    """1 kHz 사인파. 스테레오에서 -14 LUFS 가 되는 크기를 기준으로 gain(dB)만큼 키우거나 줄인다"""
    ff("-f", "lavfi", "-i", f"testsrc2=size={size}:rate={fps}:duration={sec}",
       "-f", "lavfi", "-i", f"sine=frequency=1000:sample_rate=48000:duration={sec}",
       "-af", f"volume={4.0 + gain}dB,pan=stereo|c0=c0|c1=c0", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", path)


def srt(text, shift=0):
    t = lambda ms: "%02d:%02d:%02d,%03d" % (ms // 3600000, ms // 60000 % 60, ms // 1000 % 60, ms % 1000)
    return "\n".join(f"{i}\n{t(s + shift)} --> {t(s + 2800 + shift)}\n{text} {i}\n" for i, s in enumerate((400, 3400, 6400), 1))


def ready(d):
    d.mkdir(parents=True)
    video(d / "sample-en-1080p30.mp4")
    for l, text in LINES.items():
        (d / f"sample.{l}.srt").write_bytes(srt(text).encode("utf-8"))
    (d / "meta.json").write_bytes(json.dumps(META, ensure_ascii=False, indent=2).encode("utf-8"))
    ff("-f", "lavfi", "-i", "testsrc2=size=1280x720", "-frames:v", 1, "-q:v", 3, d / "thumb-sample-en-1280x720.jpg")


def blocked(d, good):
    """실제로 생길 만한 실수를 하나씩 넣는다"""
    shutil.copytree(good, d)
    video(d / "sample-en-1080p30.mp4", size="1280x720", gain=9)                                # 작은 해상도, 큰 소리
    (d / "sample.pl.srt").unlink()                                                             # 빠진 언어
    (d / "sample.de.srt").write_bytes(srt(LINES["de"], 1500).encode("utf-8"))                  # 옛 시각표
    (d / "sample.fr.srt").write_bytes(srt(LINES["en"]).encode("utf-8"))                        # 영어 글이 든 프랑스어 파일
    (d / "sample.it.srt").write_bytes(srt(LINES["it"]).replace("00:00:03,400", "00:00:02,000").encode("utf-8"))   # 겹침
    meta = json.loads(json.dumps(META))
    meta["localizations"]["en"]["title"] = "Roman Empire"                                      # 60자 미만
    meta["localizations"]["en"]["description"] = "Map: https://usannote.com/no-such-map.html"  # 없는 쪽
    meta["localizations"]["ko"]["description"] = "지도: usannote.com"                           # https:// 빠짐
    (d / "meta.json").write_bytes(json.dumps(meta, ensure_ascii=False, indent=2).encode("utf-8"))
    ff("-f", "lavfi", "-i", "testsrc2=size=1920x1080", "-frames:v", 1, "-q:v", 3, d / "thumb-sample-en-1280x720.jpg")


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    out = Path(sys.argv[1])
    if out.exists() and any(out.iterdir()):
        sys.exit(f"비어 있는 새 폴더를 지정하세요: {out}")
    ready(out / "sample_ready")
    blocked(out / "sample_blocked", out / "sample_ready")


if __name__ == "__main__":
    main()
