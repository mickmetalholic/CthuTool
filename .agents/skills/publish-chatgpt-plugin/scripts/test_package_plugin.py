"""Exercise a real CHC build with an isolated home and simulated Plugin Creator."""

import json
import os
import shutil
import subprocess
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

import package_plugin as exporter


def snapshot():
    app = {"apps": {exporter.NAME: {"id": exporter.APP_ID}}}
    manifest = {
        "apps": "./.app.json",
        "name": exporter.NAME,
        "version": "1.0.0",
        "interface": {"displayName": "CthuAgent", "defaultPrompt": None},
        "author": {"name": "App developer"},
    }
    contents = {
        ".app.json": json.dumps(app),
        ".codex-plugin/plugin.json": json.dumps(manifest),
    }
    return {
        "plugin": {
            "name": exporter.NAME,
            "version": "1.0.0",
            "plugin_id": exporter.PLUGIN_ID,
            "current_release_id": "original",
            "scope": "USER",
            "discoverability": "PRIVATE",
        },
        "files": [{"path": p} for p in contents],
        "contents": contents,
        "next_offset": None,
    }


def publish(remote, result, release):
    contents = remote["contents"].copy()
    args = result["update"]
    for path in args["delete_paths"]:
        del contents[path]
    with zipfile.ZipFile(args["archive"]) as archive:
        for name in archive.namelist():
            path = name.split("/", 1)[1]
            assert path.startswith("skills/") or path in exporter.MANIFESTS
            contents[path] = archive.read(name).decode()
    return {
        "plugin": {**remote["plugin"], "version": result["appVersion"],
                   "current_release_id": release},
        "files": [{"path": p} for p in contents],
        "contents": contents,
        "next_offset": None,
        "update": {
            "status": "updated",
            "plugin_id": exporter.PLUGIN_ID,
            "release_id": release,
            "version": result["appVersion"],
            "plugin_url": "https://chatgpt.com/plugins/" + exporter.PLUGIN_ID,
        },
    }


class ReleaseTest(unittest.TestCase):
    def test_rejects_wrong_app_or_target(self):
        live = snapshot()
        for previous in exporter.PREVIOUS_PLUGIN_IDS:
            with self.subTest(previous=previous), self.assertRaises(ValueError):
                exporter.remote({**live, "plugin": {**live["plugin"], "plugin_id": previous}})
        live["contents"][".app.json"] = '{"apps": {}}'
        with self.assertRaises(ValueError):
            exporter.remote(live)

    def test_upgrade(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            home = root / "home"
            state = home / ".cthutool/cthuagent"
            state.mkdir(parents=True)
            receipt = state / "chatgpt-publication.json"
            shutil.copytree(exporter.ROOT / "cthuagent", root / "cthuagent")
            with (
                patch.dict(os.environ, HOME=str(home), USERPROFILE=str(home)),
                patch.object(exporter, "ROOT", root),
                patch.object(exporter, "STATE", state),
                patch.object(exporter, "RECEIPT", receipt),
                patch.object(tempfile, "tempdir", tmp),
            ):
                definition = root / "cthuagent/toolkit.yaml"
                definition.write_text("version: 0.3.3\nicon: assets/icon.png\n", encoding="utf-8")
                receipt.write_text(json.dumps({"accountPluginId": exporter.PREVIOUS_PLUGIN_IDS[-1],
                                               "version": "0.3.3", "releaseId": "old"}))
                plan = exporter.build()
                self.assertEqual(sorted(state.iterdir()), [receipt])
                with self.assertRaises(subprocess.CalledProcessError):
                    exporter.build({**plan, "version": "0.0.0"})
                self.assertEqual(sorted(state.iterdir()), [receipt])
                remote = snapshot()
                with self.assertRaisesRegex(ValueError, "Recover the app receipt"):
                    exporter.prepare({**remote, "files": remote["files"] + [
                        {"path": "skills/other/SKILL.md"}
                    ]})
                result = exporter.prepare(remote)
                self.assertEqual(result["update"]["delete_paths"], [])
                self.assertEqual(result["appVersion"], "1.0.1")
                self.assertEqual(result["update"]["plugin_id"], exporter.PLUGIN_ID)
                live = publish(remote, result, "new")
                self.assertEqual(live["contents"][".app.json"], remote["contents"][".app.json"])
                path = ".codex-plugin/plugin.json"
                self.assertEqual(json.loads(live["contents"][path]),
                                 {**json.loads(remote["contents"][path]), "version": "1.0.1"})
                pending = Path(result["pending"])
                with self.assertRaises(ValueError):
                    exporter.record(pending, {**live, "contents": {**live["contents"],
                                                            "skills/anki/SKILL.md": "changed"}})
                self.assertEqual(exporter.record(pending, live)["status"], "verified")
                self.assertEqual(exporter.prepare(live)["status"], "same_version")
                with self.assertRaises(ValueError):
                    exporter.prepare({**live, "plugin": {**live["plugin"],
                                                         "current_release_id": "different"}})
                definition.write_text("version: 0.3.4\nicon: assets/icon.png\n", encoding="utf-8")
                self.assertEqual(exporter.prepare(live)["status"], "unchanged")
                self.assertEqual(exporter.load(receipt)["version"], "0.3.4")
                self.assertEqual(exporter.load(receipt)["releaseId"], "new")
                retired = root / "cthuagent/skills/anki-create-english-card/distribution.yaml"
                retired.write_text(
                    retired.read_text(encoding="utf-8").replace(
                        "chatgpt-web: true", "chatgpt-web: false"
                    ), encoding="utf-8",
                )
                with self.assertRaisesRegex(ValueError, "Bump"):
                    exporter.prepare(live)
                definition.write_text("version: 0.3.5\nicon: assets/icon.png\n", encoding="utf-8")
                result = exporter.prepare(live)
                self.assertEqual(result["appVersion"], "1.0.2")
                self.assertIn("skills/anki-create-english-card/SKILL.md",
                              result["update"]["delete_paths"])
                saved = publish(live, result, "next")
                self.assertEqual(exporter.record(Path(result["pending"]), saved)["version"], "0.3.5")


if __name__ == "__main__":
    unittest.main()
