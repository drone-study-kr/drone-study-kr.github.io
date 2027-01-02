"""tools/ops 의 두 도구가 함께 쓰는 부분: 설정, 자막 읽기, 언어 이름, 표. 표준 라이브러리만 쓴다."""
from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


class Stop(Exception):
    """사람이 고칠 수 있는 설정·입력 문제. 끝 번호 2"""


def utf8_console():
    """윈도 콘솔(cp949)에서도 한글 표가 깨지지 않게 한다"""
    for s in (sys.stdout, sys.stderr):
        if hasattr(s, "reconfigure"):
            s.reconfigure(encoding="utf-8", errors="replace")


def read_json(path):
    try:
        return json.loads(Path(path).read_text("utf-8-sig"))
    except OSError as e:
        raise Stop(f"{path} 을(를) 열 수 없습니다: {e.strerror}") from None
    except ValueError as e:
        raise Stop(f"{path} 의 JSON 을 읽을 수 없습니다: {e}") from None


def merge(base, extra):
    out = dict(base)
    for k, v in extra.items():
        out[k] = merge(out[k], v) if isinstance(v, dict) and isinstance(out.get(k), dict) else v
    return out


def load_config(path=None):
    cfg = read_json(HERE / "ops_config.json")
    extra = Path(path) if path else HERE / "ops_config.local.json"
    if path or extra.exists():
        cfg = merge(cfg, read_json(extra))
    return cfg


def write_text(path, text):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_bytes(text.encode("utf-8"))
    os.replace(tmp, path)


def table(head, rows):
    """Markdown 표"""
    cell = lambda x: str(x).replace("|", "\\|").replace("\r", "").replace("\n", " ")
    return "\n".join(["| " + " | ".join(map(cell, r)) + " |" for r in [head, ["---"] * len(head), *rows]])


# ───────────── 언어 이름 ─────────────
ALIAS = {
    "pt-br": "pt", "zh-hant": "zh-TW", "zh-hans": "zh-CN", "zh-hk": "zh-TW", "es-419": "es", "es-es": "es",
    "en-us": "en", "en-gb": "en", "ko-kr": "ko", "ja-jp": "ja", "fr-fr": "fr", "de-de": "de", "nl-nl": "nl",
    "hi-in": "hi", "id-id": "id", "vi-vn": "vi", "th-th": "th", "ru-ru": "ru", "it-it": "it", "tr-tr": "tr", "pl-pl": "pl",
}


def canon(code, langs):
    """'pt-BR', 'zh_tw' 처럼 적힌 이름을 목록의 이름으로. 없으면 None"""
    k = str(code).strip().lower().replace("_", "-")
    known = {x.lower(): x for x in langs}
    return known.get(k) or known.get(ALIAS.get(k, "").lower())


def lang_of(path, langs):
    """02_rome.zh-TW.srt, ko.srt, film_ko.srt, ko/subtitles.srt 에서 언어를 찾는다"""
    path = Path(path)
    stem = path.stem.lower().replace("_", "-")
    names = sorted({x.lower() for x in langs} | set(ALIAS), key=len, reverse=True)
    m = re.search(r"(?:^|[.\- ])(%s)$" % "|".join(map(re.escape, names)), stem)
    return canon(m.group(1), langs) if m else canon(path.parent.name, langs)


# ───────────── 자막 ─────────────
TIME = re.compile(r"^(\d{2,}):([0-5]\d):([0-5]\d),(\d{3}) --> (\d{2,}):([0-5]\d):([0-5]\d),(\d{3})[ \t]*$")


def parse_srt(text):
    """(큐 목록, 문제 목록). 큐 = {n, a, b, t}, a·b 는 밀리초"""
    cues, bad = [], []
    body = text.lstrip("\ufeff").replace("\r\n", "\n").replace("\r", "\n").strip()
    for k, block in enumerate(re.split(r"\n[ \t]*\n+", body) if body else [], 1):
        lines = block.strip("\n").split("\n")
        at = next((i for i, x in enumerate(lines[:2]) if "-->" in x), None)
        m = TIME.match(lines[at]) if at is not None else None
        if not m:
            bad.append(f"{k}번째 묶음의 시각 형식이 잘못됨")
            continue
        v = list(map(int, m.groups()))
        num = lines[0].strip() if at == 1 else ""
        cues.append({
            "n": int(num) if num.isdecimal() else None,
            "a": ((v[0] * 60 + v[1]) * 60 + v[2]) * 1000 + v[3],
            "b": ((v[4] * 60 + v[5]) * 60 + v[6]) * 1000 + v[7],
            "t": "\n".join(lines[at + 1:]).strip(),
        })
        if any("-->" in x for x in lines[at + 1:]):
            bad.append(f"{k}번째 묶음에 시각 줄이 둘(빈 줄이 빠짐)")
    return cues, bad


def clock(ms):
    return "%02d:%02d:%02d,%03d" % (ms // 3600000, ms // 60000 % 60, ms // 1000 % 60, ms % 1000)
