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


def snapshot(archive, release):
    with zipfile.ZipFile(archive) as package:
        files = [{"path": p.split("/", 1)[1]} for p in package.namelist()]
        contents = {
            p: package.read(exporter.NAME + "/" + p).decode() for p in ("plugin.json", ".app.json")
        }
    manifest = json.loads(contents["plugin.json"])
    return {
        "plugin": {
            "name": manifest["name"],
            "version": manifest["version"],
            "plugin_id": "plugins_test",
            "current_release_id": release,
            "scope": "USER",
            "discoverability": "PRIVATE",
        },
        "files": files,
        "contents": contents,
        "next_offset": None,
    }


class ReleaseTest(unittest.TestCase):
    def test_only_previous_release_can_omit_cthu(self):
        manifest = {"extensions": {"com.openai": {"apps": "./.app.json"}}}
        old = {"apps": {"notion": exporter.WEB_APPS["notion"]}}
        exporter.check_apps(manifest, old, allow_notion_only=True)
        with self.assertRaises(ValueError):
            exporter.check_apps(manifest, old)
        with self.assertRaises(ValueError):
            exporter.check_apps(manifest, {"apps": {**old["apps"], "cthu": {"id": "wrong"}}},
                                allow_notion_only=True)

    def test_upgrade(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            home = root / "home"
            home.mkdir()
            state = home / ".cthutool/ai-toolkit"
            receipt = state / "chatgpt-publication.json"
            for rel in ("package.json", "apps/cli/package.json", "apps/cli/dist/index.js"):
                (root / rel).parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(exporter.ROOT / rel, root / rel)
            shutil.copytree(exporter.ROOT / "ai-toolkit", root / "ai-toolkit")
            with (
                patch.dict(os.environ, HOME=str(home), USERPROFILE=str(home)),
                patch.object(exporter, "ROOT", root),
                patch.object(exporter, "STATE", state),
                patch.object(exporter, "RECEIPT", receipt),
                patch.object(exporter.shutil, "which", return_value=None),
                patch.object(tempfile, "tempdir", tmp),
            ):
                cwd = subprocess.check_output(["node", "-p", "require('os').homedir()"], text=True)
                self.assertEqual(Path(cwd.strip()).resolve(), home)
                definition = root / "ai-toolkit/toolkit.yaml"
                definition.write_text("version: 1.0.0\nicon: assets/icon.png\n", encoding="utf-8")
                first = exporter.distribute(False)
                self.assertTrue(Path(first["artifact"]).resolve().is_relative_to(state))
                remote = snapshot(first["artifact"], "old")
                receipt.write_text(
                    json.dumps(
                        {
                            "accountPluginId": "plugins_test",
                            "releaseId": "old",
                            "archiveSha256": first["archiveSha256"],
                            "version": "1.0.0",
                        }
                    )
                )
                self.assertEqual(exporter.prepare(remote)["status"], "same_version")
                with self.assertRaises(ValueError):
                    exporter.prepare(
                        {**remote, "plugin": {**remote["plugin"], "name": "cthu-chat"}}
                    )
                definition.write_text("version: 1.0.1\nicon: assets/icon.png\n", encoding="utf-8")
                prior = json.loads(remote["contents"]["plugin.json"])
                prior["author"] = {"name": "Original"}
                del prior["extensions"]["com.openai"]["apps"]
                remote["files"].remove({"path": ".app.json"})
                del remote["contents"][".app.json"]
                legacy = {"mcpServers": {"cthu": {
                    "type": "streamable-http", "url": exporter.GATEWAY,
                    "extensions": {"com.openai": {"auth": {"type": "oauth", "client": {"mode": "dcr"}}}},
                }}}
                for path in ("mcp.json", ".mcp.json"):
                    remote["files"].append({"path": path})
                    remote["contents"][path] = json.dumps(legacy)
                    legacy["mcpServers"]["cthu"]["headers"] = {}
                remote["contents"]["plugin.json"] = json.dumps(prior)
                retired = root / "ai-toolkit/skills/anki-create-english-card/distribution.yaml"
                retired.write_text(
                    retired.read_text(encoding="utf-8").replace(
                        "chatgpt-web: true", "chatgpt-web: false"
                    ),
                    encoding="utf-8",
                )
                with self.assertRaises(ValueError):
                    exporter.prepare(
                        {**remote, "plugin": {**remote["plugin"], "current_release_id": "changed"}}
                    )
                with self.assertRaises(ValueError):
                    exporter.remote({**remote, "contents": {**remote["contents"],
                        ".mcp.json": json.dumps({"mcpServers": {"unknown": {}}})}})
                result = exporter.prepare(remote)
                self.assertTrue(exporter.LEGACY_MCP <= set(result["update"]["delete_paths"]))
                self.assertIn(
                    "skills/anki-create-english-card/SKILL.md", result["update"]["delete_paths"]
                )
                pending = Path(result["pending"])
                live = snapshot(result["update"]["archive"], "new")
                self.assertEqual(
                    json.loads(live["contents"]["plugin.json"])["author"], prior["author"]
                )
                live["update"] = {
                    "status": "updated",
                    "plugin_id": "plugins_test",
                    "release_id": "new",
                    "version": "1.0.1",
                    "plugin_url": "https://chatgpt.com/plugins/plugins_test",
                }
                with self.assertRaises(ValueError):
                    exporter.record(pending, {**live, "files": remote["files"]})
                self.assertEqual(exporter.load(receipt)["releaseId"], "old")
                exporter.record(pending, live)
                self.assertEqual(exporter.load(receipt)["releaseId"], "new")
                self.assertEqual(
                    exporter.run(
                        [
                            "node",
                            str(root / "apps/cli/dist/index.js"),
                            "ai-toolkit",
                            "status",
                            "--json",
                        ]
                    )[1]["status"],
                    "published",
                )


if __name__ == "__main__":
    unittest.main()
