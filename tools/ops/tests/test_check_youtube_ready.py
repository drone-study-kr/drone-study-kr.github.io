import contextlib
import io
import json
import shutil
import struct
import sys
import tempfile
import unicodedata
import unittest
from pathlib import Path

OPS = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(OPS), str(OPS / "samples")]
import check_youtube_ready as c      # noqa: E402
import make_package as mk            # noqa: E402
from ops_common import HERE, Stop, lang_of, merge, parse_srt, read_json     # noqa: E402

CFG = read_json(HERE / "ops_config.json")      # 내 컴퓨터의 ops_config.local.json 에 흔들리지 않게
LANGS = CFG["subtitles"]["languages"]


def states(rep):
    return {(r["group"], r["item"]): r["state"] for r in rep.rows}


def srt(*cues):
    return "\n".join(f"{i}\n{a} --> {b}\n{t}\n" for i, (a, b, t) in enumerate(cues, 1)).encode("utf-8")


class Names(unittest.TestCase):
    def test_language_list_is_19(self):
        self.assertEqual(len(LANGS), 19)
        self.assertEqual(len(set(LANGS)), 19)

    def test_file_names(self):
        for name, want in {"02_rome.pl.srt": "pl", "02_rome.zh-TW.srt": "zh-TW", "02_rome.zh_CN.srt": "zh-CN", "film_ko.srt": "ko", "x.pt-BR.srt": "pt",
                           "x.zh-Hant.srt": "zh-TW", "en.srt": "en", "ja/subtitles.srt": "ja", "latin.srt": None, "x.sv.srt": None}.items():
            self.assertEqual(lang_of(Path("pkg") / name, LANGS), want, name)


class Subtitles(unittest.TestCase):
    def bad(self, raw, lang="en", ms=60000):
        return " / ".join(c.inspect_srt(raw, lang, ms, CFG["subtitles"])[0])

    def test_good(self):
        raw = srt(("00:00:01,000", "00:00:02,000", "Hello"), ("00:00:02,000", "00:00:03,000", "World"))
        self.assertEqual(self.bad(raw), "")
        self.assertEqual(self.bad(raw.replace(b"\n", b"\r\n")), "")

    def test_each_fault(self):
        ok = ("00:00:01,000", "00:00:02,000", "Hello")
        for want, raw in {
            "끝이 시작보다": srt(("00:00:02,000", "00:00:01,000", "x")),
            "겹침": srt(ok, ("00:00:01,500", "00:00:03,000", "x")),
            "뒤바뀜": srt(("00:00:05,000", "00:00:06,000", "x"), ok),
            "빈 자막": srt(ok, ("00:00:03,000", "00:00:04,000", "")),
            "길이를 넘김": srt(("00:00:59,000", "00:01:00,001", "x")),
            "깨진 글자": srt(("00:00:01,000", "00:00:02,000", "a\ufffdb")),
            "한글이 섞임": srt(("00:00:01,000", "00:00:02,000", "Hello 안녕")),
            "UTF-8": "한글".encode("cp949"),
            "비어 있음": b"",
            "시각 형식": srt(("00:00:01.000", "00:00:02.000", "x")),
            "시각 줄이 둘": b"1\n00:00:01,000 --> 00:00:02,000\na\n2\n00:00:03,000 --> 00:00:04,000\nb\n",
        }.items():
            self.assertIn(want, self.bad(raw), want)

    def test_impossible_minute(self):
        self.assertTrue(parse_srt("1\n00:61:00,000 --> 00:62:00,000\nx")[1])

    def test_wrong_script(self):
        raw = srt(("00:00:01,000", "00:00:02,000", "Hello"))
        for l in c.SCRIPT:
            self.assertIn("글자가 하나도 없음", self.bad(raw, l), l)

    def test_end_equal_to_video_is_fine(self):
        self.assertEqual(self.bad(srt(("00:00:59,000", "00:01:00,000", "x"))), "")


class Text(unittest.TestCase):
    def rows(self, title, desc, lang="en", root=None):
        rep = c.Report("t")
        c.check_text(rep, {"localizations": {lang: {"title": title, "description": desc}}}, CFG["text"], CFG["link"], root)
        return {r["item"]: r["state"] for r in rep.rows if r["group"].endswith(lang.upper())}

    def test_title_bounds(self):
        for n, want in {59: "BLOCKED", 60: "READY", 100: "READY", 101: "BLOCKED"}.items():
            self.assertEqual(self.rows("a" * n, "x")["제목"], want, n)
            self.assertEqual(self.rows("가" * n, "가", "ko")["제목"], want, n)

    def test_decomposed_hangul_counts_as_written(self):
        self.assertEqual(self.rows(unicodedata.normalize("NFD", "각" * 60), "가", "ko")["제목"], "READY")

    def test_swapped_language(self):
        self.assertEqual(self.rows("가" * 70, "x")["제목"], "BLOCKED")
        self.assertEqual(self.rows("a" * 70, "x", "ko")["제목"], "BLOCKED")

    def test_links(self):
        for desc, want in {
            "see https://usannote.com": "READY", "see https://www.usannote.com/a.html.": "READY", "지도(https://usannote.com/a.html)": "READY",
            "see usannote.com": "BLOCKED", "see https://usannote.com.evil.example/": "BLOCKED", "see https://notusannote.com": "BLOCKED",
            "https://example.com/?u=usannote.com": "BLOCKED", "none": "BLOCKED",
        }.items():
            self.assertEqual(self.rows("a" * 70, desc)["링크"], want, desc)

    def test_page_must_exist(self):
        with tempfile.TemporaryDirectory() as t:
            root = Path(t).resolve()
            (root / "index.html").touch()
            (root / "map.html").touch()
            (root / "museum").mkdir()
            (root / "museum" / "index.html").touch()
            ok = lambda u: c.page_exists("https://usannote.com" + u, root, ["usanspec"])
            for u in ("", "/", "/map.html", "/map", "/map.html?lang=en#x", "/museum/"):
                self.assertTrue(ok(u), u)
            self.assertFalse(ok("/gone.html"))
            self.assertFalse(ok("/../etc/passwd"))
            self.assertIsNone(ok("/usanspec/cert/"))

    def test_meta_shapes(self):
        one = {"en": {"title": "T", "description": "D"}}
        for m in ({"localizations": one}, {"data": one}, one):
            self.assertEqual(c.localizations(m, ["en", "ko"]), {"en": {"title": "T", "description": "D"}})
        self.assertEqual(c.localizations([], ["en"]), {})


class Thumbnail(unittest.TestCase):
    def test_headers(self):
        self.assertEqual(c.image_info(b"\x89PNG\r\n\x1a\n" + struct.pack(">I", 13) + b"IHDR" + struct.pack(">II", 1280, 720)), ("png", 1280, 720))
        jpg = b"\xff\xd8\xff\xe0\x00\x04ab\xff\xc2\x00\x11\x08" + struct.pack(">HH", 720, 1280) + b"\x03"
        self.assertEqual(c.image_info(jpg), ("jpg", 1280, 720))
        for junk in (b"", b"RIFF....WEBP", b"\xff\xd8", b"\xff\xd8\xff"):
            self.assertIsNone(c.image_info(junk)[0])

    def test_size_limit(self):
        head = b"\x89PNG\r\n\x1a\n" + struct.pack(">I", 13) + b"IHDR" + struct.pack(">II", 1280, 720)
        with tempfile.TemporaryDirectory() as t:
            f = Path(t) / "thumb.png"
            for n, want in {2097152: "READY", 2097153: "BLOCKED"}.items():
                f.write_bytes(head.ljust(n, b"\0"))
                rep = c.Report("t")
                c.check_thumbs(rep, [f], CFG["thumbnail"])
                self.assertEqual(rep.rows[0]["state"], want, n)


class Video(unittest.TestCase):
    def run_one(self, loud=(-14.0, -1.8), audio=True, **v):
        video = {"codec_type": "video", "codec_name": "h264", "pix_fmt": "yuv420p", "width": 1920, "height": 1080, "avg_frame_rate": "30/1", "r_frame_rate": "30/1", **v}
        info = {"streams": [video] + ([{"codec_type": "audio", "codec_name": "aac", "sample_rate": "48000", "channels": 2}] if audio else []), "format": {"duration": "10"}}
        rep = c.Report("t")
        ms = c.check_video(rep, Path("a.mp4"), CFG["video"], info, loud)
        return ms, {r["item"]: r["state"] for r in rep.rows}

    def test_loudness_limits(self):
        for lufs, want in {-14.5: "READY", -13.5: "READY", -14.6: "BLOCKED", -13.4: "BLOCKED", float("-inf"): "BLOCKED", float("nan"): "BLOCKED", None: "BLOCKED"}.items():
            self.assertEqual(self.run_one((lufs, -2.0))[1]["LUFS"], want, lufs)
        for tp, want in {-1.5: "READY", -1.4: "BLOCKED", float("nan"): "BLOCKED", None: "BLOCKED"}.items():
            self.assertEqual(self.run_one((-14.0, tp))[1]["TP"], want, tp)

    def test_shape(self):
        self.assertEqual(self.run_one()[0], 10000)
        for fps, want in {"60/1": "READY", "30000/1001": "READY", "60000/1001": "READY", "25/1": "BLOCKED", "0/0": "BLOCKED"}.items():
            self.assertEqual(self.run_one(avg_frame_rate=fps, r_frame_rate=fps)[1]["fps"], want, fps)
        self.assertEqual(self.run_one(width=1080, height=1920)[1]["해상도"], "BLOCKED")
        self.assertEqual(self.run_one(audio=False)[1]["오디오"], "BLOCKED")

    def test_parse_uses_last_summary(self):
        log = "I: -70.0 LUFS\nSummary:\n\n  Integrated loudness:\n    I:         -14.0 LUFS\n    Threshold: -24.1 LUFS\n\n  True peak:\n    Peak:       -1.8 dBFS\n"
        self.assertEqual(c.parse_ebur128(log), (-14.0, -1.8))
        self.assertEqual(c.parse_ebur128("nothing"), (None, None))


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "ffmpeg 없음")
class EndToEnd(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.dir = Path(cls.tmp.name)
        mk.ready(cls.dir / "ok")
        mk.blocked(cls.dir / "no", cls.dir / "ok")

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_ready(self):
        rep = c.check_package(self.dir / "ok", CFG)
        self.assertEqual([r for r in rep.rows if r["state"] != "READY"], [])

    def test_blocked_finds_every_planted_fault(self):
        rep = c.check_package(self.dir / "no", CFG)
        got = {k for k, v in states(rep).items() if v == "BLOCKED"}
        v = "영상 sample-en-1080p30.mp4"
        want = {(v, "해상도"), (v, "LUFS"), ("자막", "fr"), ("자막", "de"), ("자막", "it"), ("자막", "pl"), ("자막", "언어 수"),
                ("제목·설명 EN", "제목"), ("제목·설명 KO", "링크"), ("썸네일", "thumb-sample-en-1280x720.jpg")}
        self.assertEqual(got, want)      # 없는 쪽 검사는 저장소 안에서만 하므로 여기서는 빠진다

    def test_exit_codes_and_files(self):
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            out = self.dir / "out"
            self.assertEqual(c.main([str(self.dir / "ok"), "--out", str(out)]), 0)
            self.assertEqual(json.loads((out / "youtube_ready.json").read_text("utf-8"))["state"], "READY")
            self.assertEqual(c.main([str(self.dir / "ok"), str(self.dir / "no")]), 1)
            self.assertEqual(c.main([str(self.dir / "missing")]), 2)

    def test_broken_mp4_and_empty_folder(self):
        d = self.dir / "broken"
        d.mkdir()
        self.assertEqual(c.check_package(d, CFG).state, "BLOCKED")
        good = self.dir / "ok" / "sample-en-1080p30.mp4"
        fast = self.dir / "fast.mp4"
        mk.ff("-i", good, "-c", "copy", "-movflags", "+faststart", fast)      # 목차가 앞에 있어 잘려도 ffprobe 는 통과시킨다
        for src in (good, fast):
            raw = src.read_bytes()
            self.assertTrue(c.mp4_whole(src))
            for n in (len(raw) // 2, len(raw) - 1):
                (d / "cut.mp4").write_bytes(raw[:n])
                self.assertEqual(states(c.check_package(d, CFG))[("영상 cut.mp4", "파일")], "BLOCKED", (src.name, n))
        (d / "cut.mp4").write_bytes(b"not a video")
        self.assertEqual(states(c.check_package(d, CFG))[("영상 cut.mp4", "파일")], "BLOCKED")

    def test_two_meta_files_need_a_choice(self):
        d = self.dir / "two"
        for x in "ab":
            (d / x).mkdir(parents=True)
            (d / x / "meta.json").write_text("{}", "utf-8")
        with self.assertRaises(Stop):
            c.check_package(d, CFG)


class Config(unittest.TestCase):
    def test_merge_keeps_the_rest(self):
        self.assertEqual(merge({"a": {"b": 1, "c": 2}}, {"a": {"b": 9}}), {"a": {"b": 9, "c": 2}})


if __name__ == "__main__":
    unittest.main()
