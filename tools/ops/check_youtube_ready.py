#!/usr/bin/env python3
"""유튜브 업로드 직전 검사기. 읽기만 하고 아무것도 올리거나 고치지 않는다.

  python tools/ops/check_youtube_ready.py 폴더              한 편 검사
  python tools/ops/check_youtube_ready.py 폴더1 폴더2 ...    여러 편을 한 번에
  python tools/ops/check_youtube_ready.py 폴더 --out 결과폴더  표(.md)와 .json 도 저장

폴더에 넣을 것(하위 폴더도 찾는다)
  *.mp4                          1개 이상(KO·EN 두 개여도 됨)
  <이름>.<언어>.srt               19개 언어. ko/subtitles.srt 모양도 됨
  meta.json                      언어별 title, description. 모양은 README.md
  *thumb*.jpg|png                1장 이상
파일이 흩어져 있으면 --video --srt-dir --meta --thumb 로 알려 준다.

기준값: ops_config.json    준비: Python 3.9 이상, ffmpeg(ffprobe 포함)
끝 번호: 0 전부 READY, 1 하나라도 BLOCKED, 2 설정·실행 문제"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import statistics
import struct
import subprocess
import sys
import unicodedata
from datetime import datetime, timezone
from fractions import Fraction
from pathlib import Path
from urllib.parse import unquote, urlsplit

from ops_common import HERE, Stop, canon, clock, lang_of, load_config, parse_srt, read_json, table, utf8_console, write_text

READY, WARN, BLOCKED = "READY", "WARN", "BLOCKED"


class Report:
    def __init__(self, name):
        self.name, self.rows = name, []

    def add(self, group, item, state, value, rule=""):
        self.rows.append({"group": group, "item": item, "state": state, "value": value, "rule": rule})

    def check(self, group, item, ok, value, rule, otherwise=BLOCKED):
        self.add(group, item, READY if ok else otherwise, value, rule)

    def count(self, state):
        return sum(r["state"] == state for r in self.rows)

    @property
    def state(self):
        return BLOCKED if self.count(BLOCKED) or not self.rows else READY

    def markdown(self):
        out = [f"## {self.name}: {self.state}", "",
               f"BLOCKED {self.count(BLOCKED)} · WARN {self.count(WARN)} · READY {self.count(READY)}", "",
               table(["판정", "분류", "항목", "실제", "기준"],
                     [[r["state"], r["group"], r["item"], r["value"], r["rule"]] for r in self.rows])]
        todo = [r for r in self.rows if r["state"] == BLOCKED]
        if todo:
            out += ["", "고칠 것", ""] + [f"{i}. {r['group']} · {r['item']}: {r['value']}" for i, r in enumerate(todo, 1)]
        return "\n".join(out)


# ───────────── 영상 ─────────────
def run(cmd):
    return subprocess.run([str(x) for x in cmd], stdin=subprocess.DEVNULL, capture_output=True)


def probe(path):
    p = run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", Path(path).resolve()])
    if p.returncode:
        return None
    return json.loads(p.stdout.decode("utf-8", "replace") or "{}")


def mp4_whole(path):
    """MP4 상자가 적어 둔 길이만큼 파일이 실제로 있는가. 내려받다 끊긴 파일도 ffprobe 는 멀쩡하다고 답한다"""
    end, at, kinds = path.stat().st_size, 0, set()
    with path.open("rb") as f:
        while at < end:
            f.seek(at)
            head = f.read(16)
            if len(head) < 8:
                return False
            size, kind = struct.unpack(">I4s", head[:8])
            if size == 1 and len(head) == 16:
                size = struct.unpack(">Q", head[8:])[0]
            elif size == 0:          # 파일 끝까지라는 뜻
                size = end - at
            if size < 8 or at + size > end:
                return False
            kinds.add(kind)
            at += size
    return {b"moov", b"mdat"} <= kinds


def parse_ebur128(log):
    """ffmpeg ebur128=peak=true 의 마지막 요약에서 (LUFS, dBTP)"""
    tail = log[log.rfind("Summary:"):] if "Summary:" in log else ""
    i = re.search(r"\bI:\s*(-?[\d.]+|-inf|nan)\s*LUFS", tail)
    tp = re.search(r"True peak:\s*Peak:\s*(-?[\d.]+|-inf|nan)\s*dBFS", tail)
    return (float(i.group(1)) if i else None, float(tp.group(1)) if tp else None)


def loudness(path):
    p = run(["ffmpeg", "-hide_banner", "-nostats", "-i", Path(path).resolve(), "-map", "0:a:0", "-vn",
             "-af", "ebur128=peak=true:framelog=verbose", "-f", "null", "-"])
    return parse_ebur128(p.stderr.decode("utf-8", "replace")) if p.returncode == 0 else (None, None)


def rate(s):
    try:
        return float(Fraction(s))
    except (ValueError, ZeroDivisionError, TypeError):
        return 0.0


def check_video(rep, path, cfg, info=None, loud=None):
    """검사하고 길이(ms)를 돌려준다. 읽지 못하면 None"""
    g = f"영상 {path.name}"
    info = info if info is not None else probe(path)
    streams = (info or {}).get("streams", [])
    v = next((s for s in streams if s.get("codec_type") == "video" and not s.get("disposition", {}).get("attached_pic")), None)
    a = next((s for s in streams if s.get("codec_type") == "audio"), None)
    if not v:
        rep.add(g, "파일", BLOCKED, "ffprobe 가 영상을 읽지 못함(잘렸거나 영상이 아님)", "재생되는 MP4")
        return None
    if path.is_file() and not mp4_whole(path):
        rep.add(g, "파일", BLOCKED, "파일이 중간에 끊겼음(다시 내려받거나 다시 내보내기)", "끝까지 온전한 MP4")
        return None
    dur = float(info.get("format", {}).get("duration") or v.get("duration") or 0)
    size, fps, base = f"{v.get('width')}x{v.get('height')}", rate(v.get("avg_frame_rate")), rate(v.get("r_frame_rate"))
    rep.check(g, "해상도", size in cfg["sizes"], size, " 또는 ".join(cfg["sizes"]))
    rep.check(g, "fps", any(abs(fps - x) <= cfg["fps_tolerance"] for x in cfg["fps"]), f"{fps:.3f}".rstrip("0").rstrip("."), " 또는 ".join(map(str, cfg["fps"])))
    if base and abs(fps - base) > cfg["fps_tolerance"]:
        rep.add(g, "프레임 간격", WARN, f"평균 {fps:.3f}, 기준 {base:.3f}", "고정 프레임(CFR)")
    rep.check(g, "영상 코덱", v.get("codec_name") == "h264" and v.get("pix_fmt") == "yuv420p", f"{v.get('codec_name')} {v.get('pix_fmt')}", "h264 yuv420p", WARN)
    if not a:
        rep.add(g, "오디오", BLOCKED, "소리 트랙이 없음", "AAC 48 kHz 스테레오")
        return round(dur * 1000)
    good = a.get("codec_name") == "aac" and str(a.get("sample_rate")) == str(cfg["sample_rate"]) and a.get("channels") == 2
    rep.check(g, "오디오", good, f"{a.get('codec_name')} {a.get('sample_rate')} Hz {a.get('channels')}ch", f"aac {cfg['sample_rate']} Hz 2ch", WARN)
    adur = float(a.get("duration") or dur)
    if dur - adur > 1:
        rep.add(g, "소리 길이", WARN, f"영상보다 {dur - adur:.1f}초 짧음", "차이 1초 이하")
    lufs, tp = loud if loud is not None else loudness(path)
    lo, hi = cfg["lufs"] - cfg["lufs_tolerance"], cfg["lufs"] + cfg["lufs_tolerance"]
    rep.check(g, "LUFS", lufs is not None and lo - 1e-6 <= lufs <= hi + 1e-6, "측정 실패" if lufs is None else f"{lufs:.1f}", f"{cfg['lufs']:g} ±{cfg['lufs_tolerance']:g}")
    rep.check(g, "TP", tp is not None and tp <= cfg["true_peak_max"] + 1e-6, "측정 실패" if tp is None else f"{tp:.1f} dBTP", f"{cfg['true_peak_max']:g} dBTP 이하")
    return round(dur * 1000)


# ───────────── 자막 ─────────────
HANGUL = re.compile(r"[\uac00-\ud7a3\u3131-\u318e]")
SCRIPT = {"ko": HANGUL, "ja": re.compile(r"[\u3040-\u30ff]"), "zh-TW": re.compile(r"[\u4e00-\u9fff]"), "zh-CN": re.compile(r"[\u4e00-\u9fff]"),
          "hi": re.compile(r"[\u0900-\u097f]"), "th": re.compile(r"[\u0e00-\u0e7f]"), "ar": re.compile(r"[\u0600-\u06ff]"), "ru": re.compile(r"[\u0400-\u04ff]")}
BROKEN = re.compile(r"[\ufffd\x00-\x08\x0b\x0c\x0e-\x1f]")


def inspect_srt(raw, lang, video_ms, cfg):
    """(막는 문제, 알림, 큐)"""
    bad, note = [], []
    if raw.startswith(b"\xef\xbb\xbf"):
        note.append("BOM 있음")
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        return ["UTF-8 이 아님"], note, []
    cues, broken = parse_srt(text)
    bad += broken[:3] + ([f"그 밖에 형식 오류 {len(broken) - 3}건"] if len(broken) > 3 else [])
    if not cues:
        return bad or ["자막이 비어 있음"], note, []

    def found(what, ids, box):
        if ids:
            box.append(f"{what} {len(ids)}건({', '.join(map(str, ids[:3]))}{'…' if len(ids) > 3 else ''}번)")

    N = list(enumerate(cues, 1))
    found("끝이 시작보다 빠름", [i for i, c in N if c["b"] <= c["a"]], bad)
    found("순서가 뒤바뀜", [i for i, c in N[1:] if c["a"] < cues[i - 2]["a"]], bad)
    found("앞 자막과 겹침", [i for i, c in N[1:] if cues[i - 2]["a"] <= c["a"] < cues[i - 2]["b"]], bad)
    found("빈 자막", [i for i, c in N if not c["t"]], bad)
    found("깨진 글자", [i for i, c in N if BROKEN.search(c["t"])], bad)
    if video_ms:
        found("영상 길이를 넘김", [i for i, c in N if c["b"] > video_ms], bad)
        if video_ms - cues[-1]["b"] > cfg["tail_warn_sec"] * 1000:
            note.append(f"마지막 자막 뒤 {(video_ms - cues[-1]['b']) / 1000:.0f}초 비어 있음")
    found("번호가 이어지지 않음", [i for i, c in N if c["n"] != i], note)
    found(f"{cfg['max_lines']}줄 초과", [i for i, c in N if c["t"].count("\n") >= cfg["max_lines"]], note)
    whole = "\n".join(c["t"] for c in cues)
    if lang != "ko" and HANGUL.search(whole):
        found("한글이 섞임", [i for i, c in N if HANGUL.search(c["t"])], bad)
    if lang in SCRIPT and not SCRIPT[lang].search(whole):
        bad.append(f"{lang} 글자가 하나도 없음(다른 언어 파일?)")
    return bad, note, cues


def check_subtitles(rep, files, video_ms, cfg):
    langs, by, unknown = cfg["languages"], {}, []
    for f in sorted(files):
        l = lang_of(f, langs)
        by.setdefault(l, []).append(f) if l else unknown.append(f.name)
    done = {}
    for l in langs:
        fs = by.get(l, [])
        if len(fs) != 1:
            done[l] = ([f"파일 {len(fs)}개: {', '.join(x.name for x in fs)}"] if fs else ["파일 없음"], [], [])
        else:
            done[l] = inspect_srt(fs[0].read_bytes(), l, video_ms, cfg)
    # 옛 시각표로 남은 파일: 첫 시작과 마지막 끝을 전체의 가운데값과 견준다
    have = {l: d[2] for l, d in done.items() if d[2]}
    if len(have) >= 3:
        tol = cfg["sync_tolerance_sec"] * 1000
        for what, pick in (("첫 시작", lambda c: c[0]["a"]), ("마지막 끝", lambda c: max(x["b"] for x in c))):
            mid = statistics.median(pick(c) for c in have.values())
            for l, c in have.items():
                if abs(pick(c) - mid) > tol:
                    done[l][0].append(f"{what}이 다른 언어와 {(pick(c) - mid) / 1000:+.2f}초 다름")
    seen = {}
    for l, c in have.items():
        key = "\n".join(x["t"] for x in c)
        if key in seen:
            done[l][0].append(f"{seen[key]} 파일과 글이 똑같음")
        seen.setdefault(key, l)
    for l in langs:
        bad, note, cues = done[l]
        span = f"{len(cues)}개, {clock(cues[0]['a'])} → {clock(max(c['b'] for c in cues))}" if cues else ""
        rep.add("자막", l, BLOCKED if bad else WARN if note else READY, "; ".join(bad + note + ([span] if span else [])), "형식·순서·겹침·길이·언어 오류 0")
    ok = sum(not done[l][0] for l in langs)
    rep.check("자막", "언어 수", ok == len(langs), f"{ok}/{len(langs)}", f"{len(langs)}개 언어 모두 통과")
    if unknown:
        rep.add("자막", "목록에 없는 파일", WARN, ", ".join(unknown), "파일 이름 끝이 언어 코드")


# ───────────── 제목·설명·링크 ─────────────
def localizations(meta, langs):
    """meta.json(localizations) 와 youtube-meta-5lang.json(data), {언어: {...}} 를 모두 읽는다"""
    if not isinstance(meta, dict):
        return {}
    box = next((meta[k] for k in ("localizations", "data") if isinstance(meta.get(k), dict)), meta)
    out = {}
    for k, v in box.items():
        l = canon(k, langs)
        if l and isinstance(v, dict):
            desc = str(v.get("description") or "").strip()
            chapters = [c for c in v.get("chapters") or [] if isinstance(c, dict)]
            if chapters:
                desc += "\n\n" + "\n".join(f"{c.get('time', '')} {c.get('title', '')}".strip() for c in chapters)
            # 맥에서 만든 파일은 한글이 자모로 풀려 있어 글자 수가 늘어난다. 합친 뒤 센다
            out[l] = {"title": unicodedata.normalize("NFC", str(v.get("title") or "").strip()), "description": unicodedata.normalize("NFC", desc)}
    return out


URL = re.compile(r"https?://[^\s<>\"'）)\]」』，。]+", re.I)


def site_links(text, host):
    """그 사이트로 가는 https 주소. usannote.com.example 같은 남의 주소는 세지 않는다"""
    out = []
    for u in URL.findall(text):
        u = u.rstrip(".,;:!?")
        try:
            h = (urlsplit(u).hostname or "").lower()
        except ValueError:
            continue
        if h in (host, "www." + host):
            out.append(u)
    return out


def page_exists(url, root, external):
    """주소의 쪽이 저장소에 있는가. 저장소를 모르거나 다른 저장소의 쪽이면 None"""
    path = unquote(urlsplit(url).path).strip("/")
    if root is None or path.split("/")[0] in external:
        return None
    target = (root / path).resolve()
    if root != target and root not in target.parents:
        return False
    return any(x.is_file() for x in (target, target / "index.html", target.with_name(target.name + ".html")))


def check_text(rep, meta, cfg, link, root):
    if str((meta or {}).get("status", "") if isinstance(meta, dict) else "").upper().startswith("DRAFT"):
        rep.add("제목·설명", "상태", WARN, "DRAFT 표시가 남아 있음", "확정본")
    loc = localizations(meta, cfg["languages"])
    for l in cfg["languages"]:
        g, d = f"제목·설명 {l.upper()}", loc.get(l, {"title": "", "description": ""})
        t, desc = d["title"], d["description"]
        rule = f"{cfg['title_min']}~{cfg['title_max']}자"
        bad = [] if t else ["없음"]
        if t and not cfg["title_min"] <= len(t) <= cfg["title_max"]:
            bad.append(f"{len(t)}자")
        if re.search(r"[<>]", t):
            bad.append("< > 는 쓸 수 없음")
        if t and (l == "ko") != bool(HANGUL.search(t)):
            bad.append("다른 언어 제목으로 보임")
        rep.add(g, "제목", BLOCKED if bad else READY, f"{'; '.join(bad) or str(len(t)) + '자'}{': ' + t if t else ''}", rule)
        bad = [] if desc else ["없음"]
        if len(desc) > cfg["description_max"]:
            bad.append("너무 긺")
        if re.search(r"[<>]", desc):
            bad.append("< > 는 쓸 수 없음")
        if desc and l == "ko" and not HANGUL.search(desc):
            bad.append("한글이 없음")
        size = len(desc.encode("utf-8"))
        state = BLOCKED if bad else WARN if size > cfg["description_max"] else READY
        rep.add(g, "설명", state, "; ".join(bad + [f"{len(desc):,}자 {size:,}바이트"]), f"{cfg['description_max']:,}자·바이트 이하")
        found = site_links(desc, link["host"])
        dead = [u for u in found if page_exists(u, root, link["external_paths"]) is False]
        if not found:
            why = "https:// 가 빠져 있음" if link["host"] in desc.lower() else "없음"
            rep.add(g, "링크", BLOCKED, why, f"https://{link['host']} 주소 1개 이상")
        elif dead:
            rep.add(g, "링크", BLOCKED, "사이트에 없는 쪽: " + ", ".join(dead), "저장소에 있는 쪽(최신 main 기준)")
        else:
            rep.add(g, "링크", READY, ", ".join(found) + ("" if root else " (쪽이 있는지는 확인 안 함)"), f"https://{link['host']} 주소 1개 이상")


# ───────────── 썸네일 ─────────────
def image_info(raw):
    """(형식, 가로, 세로). PNG 와 JPEG 만 읽는다"""
    if raw[:8] == b"\x89PNG\r\n\x1a\n" and raw[12:16] == b"IHDR" and len(raw) >= 24:
        return ("png", *struct.unpack(">II", raw[16:24]))
    if raw[:2] == b"\xff\xd8":
        i = 2
        while i + 9 <= len(raw) and raw[i] == 0xFF:
            m = raw[i + 1]
            if m == 0xFF:
                i += 1
                continue
            if 0xC0 <= m <= 0xCF and m not in (0xC4, 0xC8, 0xCC):
                h, w = struct.unpack(">HH", raw[i + 5:i + 9])
                return "jpg", w, h
            i += 2 + struct.unpack(">H", raw[i + 2:i + 4])[0]
    return None, 0, 0


def check_thumbs(rep, files, cfg):
    if not files:
        rep.add("썸네일", "파일", BLOCKED, "없음", "1장 이상, 이름에 thumb")
    for f in files:
        raw = f.read_bytes()
        kind, w, h = image_info(raw)
        bad = [] if kind else ["JPG·PNG 가 아니거나 깨짐"]
        if kind and f"{w}x{h}" != cfg["size"]:
            bad.append("크기 다름")
        if len(raw) > cfg["max_bytes"]:
            bad.append("용량 초과")
        facts = f"{kind or '?'} {w}x{h} {len(raw) / 1048576:.2f} MB"
        rep.add("썸네일", f.name, BLOCKED if bad else READY, "; ".join(bad + [facts]), f"{cfg['size']}, {cfg['max_bytes'] / 1048576:g} MB 이하")


# ───────────── 묶음 ─────────────
def site_root():
    """usannote.com 저장소 안에서 돌릴 때만 쪽이 있는지 확인한다"""
    for p in HERE.parents:
        if (p / "CNAME").is_file() and (p / "index.html").is_file():
            return p
    return None


def pick_meta(d):
    exact = [p for p in sorted(d.rglob("meta.json")) if p.is_file()]
    found = exact or [p for p in sorted(d.rglob("*meta*.json")) if p.is_file()]
    if len(found) > 1:
        raise Stop(f"{d.name}: 제목·설명 파일이 {len(found)}개입니다. --meta 로 하나를 고르세요: {', '.join(p.name for p in found)}")
    return found[0] if found else None


def check_package(d, cfg, video=None, srt_dir=None, meta=None, thumbs=None, root=None):
    d = Path(d)
    if not d.is_dir():
        raise Stop(f"폴더가 없습니다: {d}")
    files = [p for p in sorted(d.rglob("*")) if p.is_file() and not p.name.startswith(".")]
    videos = [Path(v) for v in video] if video else [p for p in files if p.suffix.lower() == ".mp4"]
    srts = [p for p in (sorted(Path(srt_dir).rglob("*")) if srt_dir else files) if p.suffix.lower() == ".srt" and p.is_file()]
    images = [Path(t) for t in thumbs] if thumbs else [p for p in files if "thumb" in p.name.lower() and p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp")]
    for p in [*videos, *images, *([Path(meta)] if meta else [])]:
        if not p.is_file():
            raise Stop(f"파일이 없습니다: {p}")
    rep = Report(d.resolve().name)
    lengths = [check_video(rep, v, cfg["video"]) for v in videos]
    if not videos:
        rep.add("영상", "파일", BLOCKED, "MP4 없음", "1개 이상")
    known = [x for x in lengths if x]
    check_subtitles(rep, srts, min(known) if known else None, cfg["subtitles"])
    meta = Path(meta) if meta else pick_meta(d)
    if meta:
        check_text(rep, read_json(meta), cfg["text"], cfg["link"], root)
    else:
        rep.add("제목·설명", "파일", BLOCKED, "meta.json 없음", "EN·KO 제목과 설명")
    check_thumbs(rep, images, cfg["thumbnail"])
    return rep


def main(argv=None):
    utf8_console()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("folder", nargs="+")
    ap.add_argument("--video", action="append", help="여러 번 쓸 수 있다")
    ap.add_argument("--srt-dir")
    ap.add_argument("--meta")
    ap.add_argument("--thumb", action="append", help="여러 번 쓸 수 있다")
    ap.add_argument("--config", help="ops_config.json 위에 덮어쓸 설정")
    ap.add_argument("--out", help="youtube_ready.md 와 youtube_ready.json 을 저장할 폴더")
    a = ap.parse_args(argv)
    try:
        if len(a.folder) > 1 and (a.video or a.srt_dir or a.meta or a.thumb):
            raise Stop("--video --srt-dir --meta --thumb 는 폴더가 하나일 때만 쓸 수 있습니다")
        lost = [x for x in ("ffprobe", "ffmpeg") if not shutil.which(x)]
        if lost:
            raise Stop(f"{', '.join(lost)} 이(가) 없습니다. ffmpeg 를 설치한 뒤 다시 실행하세요")
        cfg, root = load_config(a.config), site_root()
        reps = [check_package(f, cfg, a.video, a.srt_dir, a.meta, a.thumb, root) for f in a.folder]
        whole = BLOCKED if any(r.state == BLOCKED for r in reps) else READY
        md = ["# 유튜브 업로드 준비 검사", "", table(["편", "판정", "BLOCKED", "WARN", "READY"], [[r.name, r.state, r.count(BLOCKED), r.count(WARN), r.count(READY)] for r in reps]), ""]
        text = "\n".join(md) + "\n" + "\n\n".join(r.markdown() for r in reps) + "\n"
        print(text)
        if a.out:
            write_text(Path(a.out) / "youtube_ready.md", text)
            write_text(Path(a.out) / "youtube_ready.json", json.dumps({
                "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"), "state": whole,
                "packages": [{"name": r.name, "state": r.state, "rows": r.rows} for r in reps]}, ensure_ascii=False, indent=2) + "\n")
        return 1 if whole == BLOCKED else 0
    except Stop as e:
        print(f"[중단] {e}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
