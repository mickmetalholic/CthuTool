# /// script
# requires-python = ">=3.11"
# dependencies = ["mutagen>=1.47,<2", "pillow>=11,<14"]
# ///
"""Offline, synthetic round trips. Run with uv run --script <this file>."""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from mutagen import id3
from PIL import Image

sys.dont_write_bytecode = True
scripts = Path(__file__).resolve().parents[4] / "cthuagent/skills/nas-library/scripts"
sys.path.insert(0, str(scripts))
import audiobooks as ab


class TestBook(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.src = self.root / "input"
        self.src.mkdir()
        self.dst = self.root / "output"
        self.meta = {
            "title": "新书",
            "authors": ["作者"],
            "narrators": ["读者"],
            "language": "Chinese",
            "genres": ["小说"],
            "description": "故事",
            "series": ["系列 #0"],
            "publishedYear": 2020,
        }
        self.save()
        Image.new("RGB", (800, 700), "blue").save(self.src / "cover.jpg")

    def save(self):
        (self.src / "metadata.json").write_text(json.dumps(self.meta))

    def make(self, name, hz=500):
        p = self.src / name
        subprocess.run(
            [
                "ffmpeg",
                "-v",
                "error",
                "-nostdin",
                "-f",
                "lavfi",
                "-i",
                f"sine=frequency={hz}:duration=2",
                "-c:a",
                "libmp3lame" if p.suffix == ".mp3" else "aac",
                str(p),
            ],
            check=True,
        )
        return p

    def test_single(self):
        self.meta["chapters"] = [
            {"start": 0, "end": 1, "title": "01 非常长的第一章"},
            {"start": 1, "end": 2, "title": "02"},
        ]
        self.save()
        p = self.make("作品.mp3")
        t = id3.ID3(p)
        t.add(id3.COMM(encoding=1, desc="iTunNORM", lang="eng", text=["keep"]))
        t.add(
            id3.APIC(
                mime="image/jpeg",
                type=3,
                desc="old",
                data=(self.src / "cover.jpg").read_bytes(),
            )
        )
        t.save(p)
        original = ab.digest(p)
        manifest, cover = ab.prepare(self.src, self.dst, None)
        ab.process(manifest, cover, True)
        self.assertEqual(ab.digest(p), original)
        self.assertEqual(str(id3.ID3(self.dst / p.name)["COMM:iTunNORM:eng"]), "keep")
        self.assertEqual(
            ab.prepare(self.dst, self.root / "next", None)[0]["tracks"][0]["action"],
            "copy",
        )
        (self.dst / "cover.jpg").write_bytes(b"changed")
        with self.assertRaises(ValueError):
            ab.process(manifest, cover, False)

    def test_split(self):
        p = self.make("10.m4a")
        q = self.make("2.m4b", 400)
        order = self.root / "order.json"
        with self.assertRaises(ValueError):
            ab.prepare(self.src, self.dst, None)
        order.write_text(json.dumps([q.name, p.name]))
        m, c = ab.prepare(self.src, self.dst, order)
        ab.process(m, c, True)
        self.assertEqual(ab.tags(self.dst / q.name)["trkn"], [(1, 2)])
        self.assertEqual(len(ab.process(m, c, False)), 4)
        self.assertEqual(
            [
                r["action"]
                for r in ab.prepare(self.dst, self.root / "next", order)[0]["tracks"]
            ],
            ["copy", "copy"],
        )
        self.assertTrue(ab.audit([self.src, self.dst], False)["sharedArtwork"])

    def test_cli_binding(self):
        p = self.make("a.mp3")

        def call(mode, *args):
            return subprocess.run(
                [
                    sys.executable,
                    str(ab.__file__),
                    mode,
                    str(self.src),
                    str(self.dst),
                    *args,
                ],
                check=False,
                capture_output=True,
            )

        plan = call("plan")
        self.assertEqual(plan.returncode, 0, plan.stderr)
        sha = json.loads(plan.stdout)["PlanSha256"]
        self.meta["title"] = "Changed"
        self.save()
        self.assertNotEqual(call("stage", "--confirmed-plan-sha256", sha).returncode, 0)
        self.assertFalse(self.dst.exists())
        sha = json.loads(call("plan").stdout)["PlanSha256"]
        result = call("stage", "--confirmed-plan-sha256", sha)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertNotEqual(call("stage", "--confirmed-plan-sha256", sha).returncode, 0)
        self.assertEqual(call("verify").returncode, 0)
        (self.dst / p.name).write_bytes(b"invalid")
        self.assertNotEqual(call("verify").returncode, 0)

    def test_duplicates(self):
        p = self.make("01.mp3")
        (self.src / "03.mp3").write_bytes(p.read_bytes())
        sheet = self.root / "sheet.jpg"
        audit = ab.audit([self.src], True, sheet)
        with Image.open(sheet) as im:
            self.assertEqual(im.height, 185)
        with self.assertRaises(FileExistsError):
            ab.audit([self.src], False, sheet)
        self.assertEqual(audit["books"][0]["internalGaps"], [2])
        self.assertTrue(audit["samePayload"])
        order = self.root / "order.json"
        order.write_text('["01.mp3","03.mp3"]')
        m, c = ab.prepare(self.src, self.dst, order)
        with self.assertRaises(ValueError):
            ab.process(m, c, True)
        self.assertFalse(self.dst.exists())

    def test_remux(self):
        src = self.root / "movie.mp4"
        dst = self.root / "audio.m4b"
        subprocess.run(
            [
                "ffmpeg",
                "-v",
                "error",
                "-f",
                "lavfi",
                "-i",
                "color=s=32x32:d=1",
                "-f",
                "lavfi",
                "-i",
                "sine=duration=1",
                "-c:v",
                "mpeg4",
                "-c:a",
                "aac",
                str(src),
            ],
            check=True,
        )
        with self.assertRaises(ValueError):
            ab.extract(src, dst, 1, None)
        plan = ab.extract(src, dst, 0, None)
        self.assertFalse(dst.exists())
        result = ab.extract(src, dst, 0, plan["PlanSha256"])
        self.assertEqual(plan["plan"]["audio"]["sha256"], result["audio"]["sha256"])

    def test_invalid(self):
        self.make("01.m4a")
        self.meta["chapters"] = [{"title": "bad", "start": 0, "end": 100}]
        self.save()
        with self.assertRaises(ValueError):
            ab.prepare(self.src, self.dst, None)
        with self.assertRaises(ValueError):
            ab.local("//other/share/file")
        with self.assertRaises(ValueError):
            ab.local(self.dst / ".." / "other", True)


if __name__ == "__main__":
    unittest.main()
