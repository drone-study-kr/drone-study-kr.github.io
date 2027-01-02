import contextlib
import http.server
import io
import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.error
from pathlib import Path
from unittest import mock

OPS = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(OPS))
import sync_credits as s      # noqa: E402
from ops_common import HERE, Stop, read_json     # noqa: E402

WHOLE = read_json(HERE / "ops_config.json")
CFG, LANGS = WHOLE["credits"], WHOLE["subtitles"]["languages"]
KEY = "test-only-not-a-real-key"
SUB = {"tier": "x", "character_count": 300, "character_limit": 1000, "next_character_count_reset_unix": 0}


def row(**k):
    return s.clean({"date": "2027-01-01", "provider": "claude", **k}, "시험")


class Base(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.dir = Path(t.name)

    def run_main(self, *argv, env=None):
        out, err = io.StringIO(), io.StringIO()
        clean = {k: v for k, v in os.environ.items() if k != s.KEY_ENV}
        with mock.patch.dict(os.environ, {**clean, **(env or {})}, clear=True), contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = s.main([str(x) for x in argv])
        return code, out.getvalue() + err.getvalue()


class Balance(Base):
    def serve(self, code, body=b"", to=None):
        seen = []

        class H(http.server.BaseHTTPRequestHandler):
            def do_GET(self):
                seen.append((self.path, self.headers.get("xi-api-key")))
                self.send_response(code if self.path == "/" else 200)
                if to and self.path == "/":
                    self.send_header("Location", to)
                self.end_headers()
                self.wfile.write(body)

            def log_message(self, *a):
                pass

        srv = http.server.HTTPServer(("127.0.0.1", 0), H)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        self.addCleanup(srv.server_close)
        self.addCleanup(srv.shutdown)
        for m in (mock.patch.object(s, "URL", f"http://127.0.0.1:{srv.server_port}/"), mock.patch.dict(os.environ, {"no_proxy": "127.0.0.1", "NO_PROXY": "127.0.0.1"})):
            m.start()
            self.addCleanup(m.stop)
        return seen

    def test_reads_remaining_and_hides_key(self):
        seen = self.serve(200, json.dumps(SUB).encode())
        code, text = self.run_main("--log", s.DEFAULT_LOG, "--out", self.dir, env={s.KEY_ENV: KEY})
        self.assertEqual(code, 0)
        self.assertEqual(seen, [("/", KEY)])
        self.assertEqual(json.loads((self.dir / "credits_report.json").read_text("utf-8"))["elevenlabs"]["remaining"], 700)
        for x in [text, *(f.read_text("utf-8") for f in self.dir.iterdir())]:
            self.assertNotIn(KEY, x)

    def test_redirect_does_not_carry_key(self):
        seen = self.serve(302, to="/elsewhere")
        raw, why = s.fetch_subscription(KEY)
        self.assertIsNone(raw)
        self.assertIn("302", why)
        self.assertEqual(len(seen), 1)

    def test_http_errors(self):
        self.serve(401)
        self.assertIn("401", s.fetch_subscription(KEY)[1])

    def test_network_error_hides_details(self):
        opener = mock.Mock()
        opener.open.side_effect = urllib.error.URLError(f"failed with {KEY}")
        raw, why = s.fetch_subscription(KEY, opener)
        self.assertIsNone(raw)
        self.assertNotIn(KEY, why)

    def test_malformed_key_is_not_echoed(self):
        with self.assertRaises(Stop) as e:
            s.fetch_subscription("bad\nkey")
        self.assertNotIn("bad", str(e.exception))

    def test_without_key_report_is_partial(self):
        code, text = self.run_main("--out", self.dir)
        self.assertEqual(code, 3)
        self.assertIn(s.KEY_ENV, text)
        self.assertIsNone(json.loads((self.dir / "credits_report.json").read_text("utf-8"))["elevenlabs"]["remaining"])

    def test_odd_answers(self):
        self.assertIsNone(s.balance({}, "x")["remaining"])
        self.assertEqual(s.balance({"character_count": 12, "character_limit": 10}, "x")["remaining"], 0)

    def test_no_key_option(self):
        with self.assertRaises(SystemExit):
            self.run_main("--api-key", KEY)


class Log(Base):
    def test_add_then_read(self):
        f = self.dir / "log.csv"
        self.assertEqual(self.run_main("add", "--log", f, "--provider", "claude", "--episode", "로마", "--cost", "1,234.5", "--currency", "krw", "--note", "쉼표, 포함")[0], 0)
        self.assertEqual(self.run_main("add", "--log", f, "--provider", "gpt", "--quantity", "3", "--unit", "messages")[0], 0)
        rows = s.read_log(f)
        self.assertEqual([(r["provider"], r["episode"], r["cost"], r["quantity"]) for r in rows], [("claude", "로마", 1234.5, None), ("gpt", "", None, 3.0)])
        self.assertEqual(f.read_bytes().count(b"\xef\xbb\xbf"), 1)

    def test_add_after_missing_last_newline(self):
        f = self.dir / "log.csv"
        f.write_text(",".join(s.FIELDS) + "\n2027-01-01,claude,a,,,,,1,USD,", "utf-8")
        self.run_main("add", "--log", f, "--provider", "gpt", "--cost", "2", "--currency", "USD")
        self.assertEqual([r["cost"] for r in s.read_log(f)], [1, 2])

    def test_bad_rows(self):
        for k in ({"date": "1/2"}, {"provider": "x"}, {}, {"cost": "3"}, {"cost": "-1", "currency": "USD"}, {"cost": "nan", "currency": "USD"}, {"quantity": "5"}, {"cost": "a", "currency": "USD"}):
            with self.assertRaises(Stop, msg=k):
                row(**k)

    def test_bad_line_number_is_shown(self):
        f = self.dir / "log.csv"
        f.write_text(",".join(s.FIELDS) + "\n2027-01-01,claude,a,,,,,1,USD,\n2027-01-01,claude,a,,,,,x,USD,\n", "utf-8")
        with self.assertRaisesRegex(Stop, "3번째 줄"):
            s.read_log(f)

    def test_named_log_must_exist(self):
        self.assertEqual(self.run_main("--log", self.dir / "typo.csv", "--out", self.dir)[0], 2)


class Summary(unittest.TestCase):
    ROWS = [row(provider="elevenlabs", episode="a", quantity="1000", unit="credits"), row(episode="a", cost="10", currency="USD"),
            row(provider="gpt", episode="b", cost="5000", currency="KRW"), row(episode="b", quantity="9", unit="messages"), row(cost="20", currency="USD")]

    def test_unit_cost(self):
        u = s.summarize(self.ROWS, {**CFG, "plan_price": 22, "plan_credits": 100000, "usd_krw": 1000}, {})
        self.assertEqual(u["episodes"]["a"]["unit_cost"], {"USD": 20.22})      # 10 + 1000 × 0.00022 + 공용 20/2
        self.assertEqual(u["episodes"]["a"]["unit_cost_krw"], 20220)
        self.assertEqual(u["episodes"]["b"]["unit_cost"], {"KRW": 5000, "USD": 10})
        self.assertEqual(u["episodes"]["b"]["unit_cost_krw"], 15000)
        self.assertEqual(u["episodes"]["b"]["missing_cost"], 1)

    def test_nothing_is_invented(self):
        u = s.summarize(self.ROWS, CFG, {})
        self.assertIsNone(u["elevenlabs_cost_per_credit"])
        self.assertEqual(u["episodes"]["a"]["missing_cost"], 1)
        self.assertIsNone(u["episodes"]["a"]["unit_cost_krw"])

    def test_plan_credits_fall_back_to_api_limit(self):
        self.assertEqual(s.summarize([], {**CFG, "plan_price": 10}, {"limit": 1000})["elevenlabs_cost_per_credit"], 0.01)

    def test_shared_only(self):
        u = s.summarize([row(cost="20", currency="USD")], CFG, {})
        self.assertEqual((u["episodes"], u["shared"]["cost"]), ({}, {"USD": 20}))


class Estimate(Base):
    def work(self, langs=("ko", "en", "ja", "zh-TW", "zh-CN"), text="가나\n다라"):
        for l in langs:
            (self.dir / f"x.{l}.srt").write_text(f"1\n00:00:01,000 --> 00:00:02,000\n{text}\n", "utf-8")
        return s.estimate([self.dir], CFG, LANGS, 1.0, 1.0, 50)[0]

    def test_counts(self):
        w = self.work()
        self.assertEqual({l: x["chars"] for l, x in w["languages"].items()}, {"ko": 5, "en": 5, "ja": 4, "zh-TW": 4, "zh-CN": 4})
        self.assertEqual((w["credits"], w["possible"]), (22, 2))

    def test_other_languages_are_not_counted(self):
        self.work(("fr", "pl"))
        self.assertEqual(self.work()["credits"], 22)

    def test_missing_language(self):
        w = self.work(("ko", "en"))
        self.assertEqual((w["missing"], w["possible"]), (["ja", "zh-TW", "zh-CN"], None))

    def test_say_rules_tags_and_rounding(self):
        (self.dir / "say.json").write_text(json.dumps({"ko": [["13,800,000,000", "138억"]]}), "utf-8")
        self.work(("ko",), "<i>13,800,000,000</i>")
        w = s.estimate([self.dir], CFG, LANGS, 0.5, 1.0, None)[0]
        self.assertEqual(w["languages"]["ko"], {"chars": 4, "credits": 2})

    def test_measured_rate_wins_over_setting(self):
        log = [row(provider="elevenlabs", episode="a", quantity="3000", unit="credits", chars="2000", model="eleven_v4"),
               row(provider="elevenlabs", episode="a", quantity="1", unit="credits", chars="9000", model="eleven_flash_v2_5")]
        self.assertEqual(s.credits_per_char(log, CFG, "eleven_v4")[0], 1.5)
        self.assertEqual(s.credits_per_char([], CFG, "eleven_flash_v2_5")[0], 0.5)
        with self.assertRaises(Stop):
            s.credits_per_char([], CFG, "unknown")

    def test_broken_script_stops(self):
        (self.dir / "x.ko.srt").write_text("no timecode", "utf-8")
        with self.assertRaises(Stop):
            s.estimate([self.dir], CFG, LANGS, 1, 1, None)


class Repository(unittest.TestCase):
    def test_no_secret_and_private_files_ignored(self):
        import re
        for f in OPS.rglob("*"):
            if f.is_file() and f.suffix in (".py", ".json", ".md", ".csv") and "out" not in f.parts and not f.name.endswith(".local.json"):
                self.assertIsNone(re.search(r"\b(sk[-_][A-Za-z0-9_-]{16,}|[0-9a-f]{32})\b", f.read_text("utf-8-sig")), f.name)
        rules = (OPS / ".gitignore").read_text("utf-8").split()
        self.assertTrue({"out/", "credits_log.csv", "*.local.json"} <= set(rules))


if __name__ == "__main__":
    unittest.main()
