#!/usr/bin/env python3
"""크레딧·비용 집계기. ElevenLabs 잔액은 조회만 하고 음성은 만들지 않는다(크레딧 사용 0).

  python tools/ops/sync_credits.py                          집계표(.md)와 .json 을 tools/ops/out/ 에 저장
  python tools/ops/sync_credits.py --month 2027-01           그 달 기록만
  python tools/ops/sync_credits.py --scripts 자막폴더         이 대본의 5개국어 예상 소모량(여러 번 쓸 수 있다)
  python tools/ops/sync_credits.py add --provider claude --episode rome --cost 12.5 --currency USD
  python tools/ops/sync_credits.py add --provider elevenlabs --episode rome --quantity 5200 --unit credits --chars 5200 --model eleven_v4

키: 환경 변수 ELEVENLABS_API_KEY 에서만 읽는다. 옵션이나 파일로는 받지 않고, 화면과 결과에 남기지 않는다.
  PowerShell: $env:ELEVENLABS_API_KEY="키"     맥·리눅스: export ELEVENLABS_API_KEY="키"
기록: tools/ops/credits_log.csv (깃에 올라가지 않음). 엑셀로 직접 고쳐도 된다. 편을 비우면 공용 비용이다.
끝 번호: 0 완료, 2 설정·입력 문제, 3 표는 만들었지만 ElevenLabs 잔액을 확인하지 못함"""
from __future__ import annotations

import argparse
import csv
import json
import math
import os
import re
import sys
import urllib.error
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from ops_common import HERE, Stop, lang_of, load_config, parse_srt, read_json, table, utf8_console, write_text

KEY_ENV = "ELEVENLABS_API_KEY"
URL = "https://api.elevenlabs.io/v1/user/subscription"
KST = timezone(timedelta(hours=9))
FIELDS = ["date", "provider", "episode", "quantity", "unit", "chars", "model", "cost", "currency", "note"]
PROVIDERS = ["elevenlabs", "claude", "gpt", "other"]
MIN_MEASURED_CHARS = 1000     # 이보다 적은 기록으로는 글자당 크레딧을 추정하지 않는다


# ───────────── ElevenLabs 잔액 ─────────────
class NoRedirect(urllib.request.HTTPRedirectHandler):
    """다른 주소로 넘겨질 때 키가 따라가지 않게 한다"""

    def redirect_request(self, *a, **k):
        return None


def fetch_subscription(key, opener=None):
    if not re.fullmatch(r"[\x21-\x7e]+", key):
        raise Stop(f"{KEY_ENV} 에 빈칸이나 줄바꿈, 한글이 섞여 있습니다")
    opener = opener or urllib.request.build_opener(NoRedirect)
    try:
        with opener.open(urllib.request.Request(URL, headers={"xi-api-key": key, "Accept": "application/json"}), timeout=20) as r:
            return json.loads(r.read().decode("utf-8")), None
    except urllib.error.HTTPError as e:
        why = {401: "키가 틀렸거나 사용자 정보 읽기 권한이 없음", 403: "권한 없음", 429: "요청이 너무 많음"}.get(e.code, "서버 응답 오류")
        return None, f"HTTP {e.code}: {why}"
    except (OSError, ValueError) as e:      # 오류 글에는 키가 섞일 수 있어 종류만 적는다
        return None, f"연결하지 못함({type(e).__name__})"


def balance(raw, source):
    used, limit = (raw or {}).get("character_count"), (raw or {}).get("character_limit")
    if not isinstance(used, int) or not isinstance(limit, int):
        return {"status": "미확인: 응답에 사용량이 없음", "source": source, "remaining": None}
    reset = raw.get("next_character_count_reset_unix")
    return {"status": "확인", "source": source, "tier": raw.get("tier"), "used": used, "limit": limit, "remaining": max(0, limit - used),
            "resets_at": datetime.fromtimestamp(reset, KST).isoformat(timespec="minutes") if isinstance(reset, int) else None}


def get_balance(a):
    if a.subscription:
        return balance(read_json(a.subscription), f"파일 {Path(a.subscription).name}")
    none = {"source": None, "remaining": None}
    if a.offline:
        return {"status": "미확인: --offline", **none}
    key = os.environ.get(KEY_ENV, "").strip()
    if not key:
        return {"status": f"미확인: 환경 변수 {KEY_ENV} 없음", **none}
    raw, why = fetch_subscription(key)
    return balance(raw, "ElevenLabs API") if raw is not None else {"status": f"미확인: {why}", **none}


# ───────────── 수동 기록 ─────────────
def number(text, name, where):
    text = str(text or "").strip().replace(",", "")
    if not text:
        return None
    try:
        v = float(text)
    except ValueError:
        v = math.nan
    if not math.isfinite(v) or v < 0:
        raise Stop(f"{where}: {name} 은(는) 0 이상의 숫자여야 합니다")
    return v


def clean(row, where):
    row = {k: str(row.get(k) or "").strip() for k in FIELDS}
    try:
        date.fromisoformat(row["date"])
    except ValueError:
        raise Stop(f"{where}: 날짜는 2027-01-02 모양이어야 합니다") from None
    row["provider"] = row["provider"].lower()
    if row["provider"] not in PROVIDERS:
        raise Stop(f"{where}: provider 는 {', '.join(PROVIDERS)} 중 하나여야 합니다")
    row["unit"], row["currency"] = row["unit"].lower(), row["currency"].upper()
    for k in ("quantity", "chars", "cost"):
        row[k] = number(row[k], k, where)
    if row["quantity"] is None and row["cost"] is None:
        raise Stop(f"{where}: quantity 와 cost 중 하나는 있어야 합니다")
    if row["quantity"] is not None and not row["unit"]:
        raise Stop(f"{where}: quantity 를 적으면 unit(credits, tokens, messages 등)도 적어야 합니다")
    if row["cost"] is not None and not re.fullmatch(r"[A-Z]{3}", row["currency"]):
        raise Stop(f"{where}: cost 를 적으면 currency(USD, KRW 등)도 적어야 합니다")
    return row


def read_log(path):
    path = Path(path)
    if not path.exists():
        return []
    try:
        with path.open(encoding="utf-8-sig", newline="") as f:
            r = csv.DictReader(f)
            lost = [x for x in ("date", "provider") if x not in (r.fieldnames or [])]
            if lost:
                raise Stop(f"{path.name}: 첫 줄에 {', '.join(lost)} 칸이 없습니다")
            return [clean(x, f"{path.name} {r.line_num}번째 줄") for x in r if any(str(v or "").strip() for v in x.values())]
    except UnicodeDecodeError:
        raise Stop(f"{path.name}: UTF-8 이 아닙니다. 엑셀에서 'CSV UTF-8' 로 저장하세요") from None


def add_row(path, row):
    path = Path(path)
    row = clean(row, "입력")
    read_log(path)      # 이미 깨진 파일에는 덧붙이지 않는다
    new = not path.exists() or path.stat().st_size == 0
    if not new:
        with path.open(encoding="utf-8-sig", newline="") as f:
            head = next(csv.reader(f))
        if head != FIELDS:
            raise Stop(f"{path.name}: 첫 줄이 {','.join(FIELDS)} 와 다릅니다")
    path.parent.mkdir(parents=True, exist_ok=True)
    if not new and not path.read_bytes().endswith(b"\n"):
        with path.open("ab") as f:
            f.write(b"\n")
    with path.open("a", encoding="utf-8-sig" if new else "utf-8", newline="") as f:
        w = csv.writer(f)
        if new:
            w.writerow(FIELDS)
        w.writerow(["" if row[k] is None else f"{row[k]:.15g}" if isinstance(row[k], float) else row[k] for k in FIELDS])
    return row


# ───────────── 집계 ─────────────
def put(box, k, v):
    box[k] = round(box.get(k, 0) + v, 6)


def krw(costs, rate):
    """원화 합계. 환율을 적지 않았거나 모르는 통화가 있으면 None"""
    if not costs or any(c not in ("KRW", "USD") for c in costs) or ("USD" in costs and not rate):
        return None
    return round(costs.get("KRW", 0) + costs.get("USD", 0) * (rate or 0))


def summarize(rows, cfg, bal):
    price, credits = cfg["plan_price"], cfg["plan_credits"] or bal.get("limit")
    each = price / credits if price and credits else None
    providers, episodes, shared, shared_missing = {}, {}, {}, 0
    for r in rows:
        p = providers.setdefault(r["provider"], {"entries": 0, "quantity": {}, "cost": {}, "missing_cost": 0})
        p["entries"] += 1
        cost, cur = r["cost"], r["currency"]
        if cost is None and each is not None and r["provider"] == "elevenlabs" and r["unit"] == "credits":
            cost, cur = r["quantity"] * each, cfg["plan_currency"]
        if r["quantity"] is not None:
            put(p["quantity"], r["unit"], r["quantity"])
        if cost is None:
            p["missing_cost"] += 1
        else:
            put(p["cost"], cur, cost)
        if not r["episode"]:
            shared_missing += cost is None
            if cost is not None:
                put(shared, cur, cost)
            continue
        e = episodes.setdefault(r["episode"], {"elevenlabs_credits": 0, "direct_cost": {}, "missing_cost": 0})
        if r["provider"] == "elevenlabs" and r["unit"] == "credits":
            put(e, "elevenlabs_credits", r["quantity"])
        if cost is None:
            e["missing_cost"] += 1
        else:
            put(e["direct_cost"], cur, cost)
    part = {c: round(v / len(episodes), 6) for c, v in shared.items()} if episodes else {}
    for e in episodes.values():
        total = dict(e["direct_cost"])
        for c, v in part.items():
            put(total, c, v)
        e["unit_cost"], e["unit_cost_krw"] = total, krw(total, cfg["usd_krw"])
    return {"providers": providers, "episodes": episodes,
            "shared": {"cost": shared, "per_episode": part, "missing_cost": shared_missing}, "elevenlabs_cost_per_credit": each}


# ───────────── 5개국어 예상량 ─────────────
def spoken(text, lang, swap):
    """scripts/build_narration.py 와 같은 방식: 줄을 잇고 say.json 의 읽는 말로 바꾼다"""
    cjk = lang in ("ja", "zh-TW", "zh-CN")
    text = re.sub(r"\s*\n\s*", "" if cjk else " ", re.sub(r"</?[a-zA-Z][^>]*>", "", text)).strip()
    for a, b in swap:
        text = text.replace(a, b)
    return text


def credits_per_char(rows, cfg, model):
    """기록에 실제 글자 수와 크레딧이 있으면 그 값을, 없으면 설정값을 쓴다"""
    used = [r for r in rows if r["provider"] == "elevenlabs" and r["unit"] == "credits" and r["model"] == model and r["chars"] and r["quantity"]]
    chars = sum(r["chars"] for r in used)
    if chars >= MIN_MEASURED_CHARS:
        return sum(r["quantity"] for r in used) / chars, f"실측({len(used)}건, {chars:,.0f}자)"
    if model not in cfg["credits_per_char"]:
        raise Stop(f"ops_config.json 의 credits_per_char 에 {model} 이(가) 없습니다")
    return cfg["credits_per_char"][model], "설정값(실제 청구로 확인 전)"


def estimate(folders, cfg, all_langs, per_char, retake, remaining):
    works = []
    for d in map(Path, folders):
        if not d.is_dir():
            raise Stop(f"대본 폴더가 없습니다: {d}")
        say = read_json(d / "say.json") if (d / "say.json").exists() else {}
        found = {}
        for f in sorted(d.glob("*.srt")):
            l = lang_of(f, all_langs)
            if l in cfg["languages"]:
                if l in found:
                    raise Stop(f"{d.name}: {l} 자막이 둘입니다({found[l].name}, {f.name})")
                found[l] = f
        langs = {}
        for l, f in found.items():
            try:
                cues, bad = parse_srt(f.read_text("utf-8-sig"))
            except UnicodeDecodeError:
                raise Stop(f"{f.name}: UTF-8 이 아닙니다") from None
            if bad or not cues:
                raise Stop(f"{d.name}/{f.name}: {bad[0] if bad else '자막이 비어 있음'}")
            n = sum(len(spoken(c["t"], l, say.get(l) or [])) for c in cues)
            langs[l] = {"chars": n, "credits": math.ceil(round(n * per_char * retake, 6))}
        lost = [l for l in cfg["languages"] if l not in langs]
        total = sum(x["credits"] for x in langs.values())
        works.append({"name": d.resolve().name, "languages": langs, "missing": lost, "chars": sum(x["chars"] for x in langs.values()), "credits": total,
                      "possible": remaining // total if remaining is not None and total and not lost else None})
    return works


# ───────────── 표 ─────────────
def num(v):
    return "" if v is None else f"{v:,.2f}".rstrip("0").rstrip(".")


def money(box):
    return " + ".join(f"{num(v)} {k}" for k, v in sorted(box.items())) or "미입력"


def markdown(rep):
    b, u, e = rep["elevenlabs"], rep["usage"], rep["estimate"]
    out = ["# 크레딧·비용 집계", "", f"{rep['generated_at']} · 기간 {rep['month'] or '전체'} · 기록 {rep['entries']}건", "", "## ElevenLabs 잔액", ""]
    if b["remaining"] is None:
        out.append(b["status"])
    else:
        out.append(table(["남음", "사용", "한도", "초기화(KST)", "출처"], [[num(b["remaining"]), num(b["used"]), num(b["limit"]), b["resets_at"] or "", b["source"]]]))
    out += ["", "## 서비스별 기록", ""]
    out.append(table(["서비스", "기록", "사용량", "비용", "비용 미입력"], [[k, v["entries"], " + ".join(f"{num(q)} {x}" for x, q in sorted(v["quantity"].items())), money(v["cost"]), v["missing_cost"]]
                     for k, v in sorted(u["providers"].items())]) if u["providers"] else "기록 없음")
    out += ["", "## 편당 단가", ""]
    if u["episodes"]:
        out.append(table(["편", "ElevenLabs 크레딧", "직접 비용", "공용 배분", "편당 단가", "원화", "비용 미입력"],
                         [[k, num(v["elevenlabs_credits"]), money(v["direct_cost"]), money(u["shared"]["per_episode"]) if u["shared"]["per_episode"] else "0", money(v["unit_cost"]),
                           f"{v['unit_cost_krw']:,}원" if v["unit_cost_krw"] is not None else "환율 미입력" if "USD" in v["unit_cost"] else "", v["missing_cost"]] for k, v in sorted(u["episodes"].items())]))
        out += ["", "공용 비용은 기간 안에 기록된 편 수로 똑같이 나눴다. 비용 미입력이 있으면 실제 단가는 이보다 크다."]
        if u["shared"]["missing_cost"]:
            out.append(f"공용 기록 가운데 비용 미입력 {u['shared']['missing_cost']}건.")
    else:
        out.append("편 이름이 적힌 기록이 없음")
    out += ["", "## 5개국어 예상 소모량", ""]
    if e["works"]:
        L = e["languages"]
        out.append(table(["편", *L, "합계 크레딧", "남은 크레딧으로"], [[w["name"], *[num(w["languages"][l]["credits"]) if l in w["languages"] else "대본 없음" for l in L], num(w["credits"]),
                          "일부 언어 없음" if w["missing"] else "잔액 미확인" if w["possible"] is None else f"{w['possible']}편" if w["possible"] else f"부족 {num(w['credits'] - b['remaining'])}"] for w in e["works"]]))
        out += ["", f"{e['model']} · 글자당 {e['credits_per_char']:.4g} 크레딧, {e['basis']} · 재녹음 배수 {e['retake']:g}"]
    else:
        out.append("대본 폴더 없음(--scripts 로 지정)")
    return "\n".join(out) + "\n"


def default_scripts(all_langs, langs):
    """저장소의 specials/ 가운데 5개국어 자막이 모두 있는 작품"""
    base = HERE.parents[1] / "specials"
    return [d for d in sorted(base.glob("*")) if d.is_dir() and set(langs) <= {lang_of(f, all_langs) for f in d.glob("*.srt")}]


def report(a):
    whole = load_config(a.config)
    cfg, all_langs = whole["credits"], whole["subtitles"]["languages"]
    if a.month and not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])", a.month):
        raise Stop("--month 는 2027-01 모양이어야 합니다")
    if a.log != str(DEFAULT_LOG) and not Path(a.log).exists():
        raise Stop(f"기록 파일이 없습니다: {a.log}")
    rows = read_log(a.log)
    bal = get_balance(a)
    model, retake = a.model or cfg["model"], a.retake or cfg["retake"]
    per_char, basis = credits_per_char(rows, cfg, model)
    picked = [r for r in rows if not a.month or r["date"].startswith(a.month)]
    rep = {"generated_at": datetime.now(KST).isoformat(timespec="minutes"), "month": a.month, "entries": len(picked), "elevenlabs": bal, "usage": summarize(picked, cfg, bal),
           "estimate": {"model": model, "credits_per_char": per_char, "basis": basis, "retake": retake, "languages": cfg["languages"],
                        "works": estimate(a.scripts or default_scripts(all_langs, cfg["languages"]), cfg, all_langs, per_char, retake, bal["remaining"])}}
    md = markdown(rep)
    print(md)
    write_text(Path(a.out) / "credits_report.md", md)
    write_text(Path(a.out) / "credits_report.json", json.dumps(rep, ensure_ascii=False, indent=2) + "\n")
    return 0 if bal["remaining"] is not None else 3


DEFAULT_LOG = HERE / "credits_log.csv"


def main(argv=None):
    utf8_console()
    argv = list(sys.argv[1:] if argv is None else argv)
    adding = argv[:1] == ["add"]
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--log", default=str(DEFAULT_LOG))
    if adding:
        ap.add_argument("--date", default=datetime.now(KST).date().isoformat())
        ap.add_argument("--provider", required=True, choices=PROVIDERS)
        for x in ("episode", "quantity", "unit", "chars", "model", "cost", "currency", "note"):
            ap.add_argument("--" + x, default="")
    else:
        def positive(s):
            v = float(s)
            if not (math.isfinite(v) and v > 0):
                raise ValueError
            return v
        ap.add_argument("--month", help="2027-01 모양")
        ap.add_argument("--scripts", action="append", help="<언어>.srt 가 든 폴더. 없으면 specials/ 의 5개국어 작품")
        ap.add_argument("--model")
        ap.add_argument("--retake", type=positive, help="재녹음 여유. 1.2 = 20%% 더")
        ap.add_argument("--offline", action="store_true", help="잔액을 조회하지 않는다")
        ap.add_argument("--subscription", help="API 대신 읽을 구독 응답 JSON(샘플·시험용)")
        ap.add_argument("--config", help="ops_config.json 위에 덮어쓸 설정")
        ap.add_argument("--out", default=str(HERE / "out"))
    a = ap.parse_args(argv[1:] if adding else argv)
    try:
        if adding:
            r = add_row(a.log, {k: getattr(a, k) for k in FIELDS})
            print(f"기록함: {r['date']} {r['provider']} {r['episode'] or '공용'}")
            return 0
        return report(a)
    except Stop as e:
        print(f"[중단] {e}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
