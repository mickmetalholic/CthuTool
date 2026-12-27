"""Build and verify Web updates. Only the host's Plugin Creator can publish."""

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
STATE = Path.home() / ".cthutool" / "ai-toolkit"
RECEIPT = STATE / "chatgpt-publication.json"
NAME = "cthu-ai-toolkit-chatgpt"
TARGET = "chatgpt-web"
GATEWAY = "https://mcp.shadowsnexus.com/mcp"
LEGACY_MCP = {"mcp.json", ".mcp.json"}
WEB_APPS = {
    "cthu": {"id": "asdk_app_6b315925aa3c8191b33a51d044c2ac15"},
    "notion": {"id": "asdk_app_69c18c28f1188191bf5b8445c4ab0a2e"},
}


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def number(version):
    parts = version.split(".")
    require(
        len(parts) == 3 and all(p.isascii() and p.isdigit() for p in parts),
        "Expected a numeric Toolkit version",
    )
    return tuple(map(int, parts))


def run(command):
    result = subprocess.run(command, cwd=ROOT, check=True, stdout=subprocess.PIPE)
    return json.loads(result.stdout.decode("utf-8-sig"))["result"]


def distribute(preview):
    # Use this checkout, even when the installed launcher points to another tree.
    cli = [shutil.which("chc")] if shutil.which("chc") else []
    if (
        not cli
        or Path(run(cli + ["config", "get", "chc.source", "--json"])["location"]).resolve() != ROOT
    ):
        cli = ["node", str(ROOT / "apps/cli/dist/index.js")]
    args = ["ai-toolkit", "distribute", "--target", TARGET, "--json", "--details"]
    (row,) = run(cli + args + (["--dry-run"] if preview else []))
    require(row["target"] == TARGET and row["pluginId"] == NAME, "Unexpected CHC destination")
    require(
        row["status"] == ("planned" if preview else "pending_publication"),
        "CHC could not build the Web release",
    )
    require(
        row["skills"]
        and not row.get("skipped")
        and row["bindings"] == ["cthu"]
        and not row["hooks"],
        "Incomplete or unexpected Web plan",
    )
    return row


def remote(snapshot):
    plugin = snapshot["plugin"]
    require(
        plugin["name"] == NAME
        and plugin["scope"] == "USER"
        and plugin["discoverability"] == "PRIVATE"
        and plugin["plugin_id"]
        and plugin["current_release_id"],
        "Expected the existing private personal Toolkit",
    )
    require(not snapshot.get("next_offset"), "Complete the remote file inventory first")
    paths = {item["path"] for item in snapshot["files"]}
    manifests = paths & (LEGACY_MCP | {"plugin.json", ".app.json", ".codex-plugin/plugin.json"})
    require(manifests <= snapshot["contents"].keys(), "Read all remote manifests first")
    require("plugin.json" in paths, "Missing Web manifest")
    manifest = json.loads(snapshot["contents"]["plugin.json"])
    require(
        manifest["name"] == NAME and manifest["version"] == plugin["version"],
        "Remote manifest does not match the selected release",
    )
    if paths & LEGACY_MCP:
        require(".app.json" not in paths and "mcp.json" in paths, "Mixed Web bindings")
        for path in paths & LEGACY_MCP:
            check_gateway(json.loads(snapshot["contents"][path]))
    else:
        require(".app.json" in paths, "Missing Web app references")
        check_apps(manifest, json.loads(snapshot["contents"][".app.json"]),
                   allow_notion_only=plugin["version"] == "0.3.1")
        if ".codex-plugin/plugin.json" in paths:
            overlay = json.loads(snapshot["contents"][".codex-plugin/plugin.json"])
            require(not overlay.get("mcpServers"), "Legacy MCP overlay still active")
    return plugin, paths, manifest


def check_apps(manifest, config, *, allow_notion_only=False):
    expected = [WEB_APPS]
    if allow_notion_only:
        expected.append({"notion": WEB_APPS["notion"]})
    require(
        manifest["extensions"]["com.openai"].get("apps") == "./.app.json"
        and any(config == {"apps": apps} for apps in expected),
        "Review changed Web app dependencies",
    )


def check_gateway(config):
    # The generated compatibility copy adds an empty headers object.
    server = config["mcpServers"].get("cthu", {})
    if server.get("headers") == {}:
        del server["headers"]
    require(
        config["mcpServers"]
        == {
            "cthu": {
                "type": "streamable-http",
                "url": GATEWAY,
                "extensions": {
                    "com.openai": {"auth": {"type": "oauth", "client": {"mode": "dcr"}}}
                },
            }
        },
        "Review unexpected gateway or authentication changes before publishing",
    )


def prepare(snapshot):
    plugin, existing, original = remote(snapshot)
    receipt = load(RECEIPT) if RECEIPT.exists() else {}
    if receipt:
        require(
            receipt["accountPluginId"] == plugin["plugin_id"],
            "Plugin ID differs from the local receipt",
        )
    plan = distribute(True)
    version = plan["version"]
    if version == plugin["version"]:
        return {
            "status": "same_version",
            "version": version,
            "message": "No upload. Changed content requires a new ai-toolkit/toolkit.yaml version.",
        }
    require(number(version) > number(plugin["version"]), "Refusing a downgrade")
    if receipt:
        require(
            receipt["releaseId"] == plugin["current_release_id"],
            "Remote release changed. Reconcile before publishing.",
        )
    row = distribute(False)
    require(
        row["version"] == version and row["skills"] == plan["skills"], "Build changed after preview"
    )
    source = Path(row["artifact"])
    require(digest(source) == row["archiveSha256"], "Staged ZIP changed")
    update = row.get("chatgptUpdate") or {}
    if update:
        require(
            update["accountPluginId"] == plugin["plugin_id"]
            and update["previousReleaseId"] == plugin["current_release_id"],
            "Stale update plan",
        )
    prefix = NAME + "/"
    expected = set(plan["files"]) | {"plugin.json", ".app.json"}
    with zipfile.ZipFile(source) as archive:
        require(
            sorted(archive.namelist()) == sorted(prefix + p for p in expected),
            "Unexpected ZIP contents",
        )
        files = {p: archive.read(prefix + p) for p in expected}
    require(
        all(
            p in {"plugin.json", ".app.json", "assets/icon.png"}
            or (p.startswith("skills/") and ".." not in p.split("/") and "\\" not in p)
            for p in files
        ),
        "Unexpected package paths",
    )
    manifest = json.loads(files["plugin.json"])
    check_apps(manifest, json.loads(files[".app.json"]))
    require(manifest["name"] == NAME and manifest["version"] == version, "Wrong ZIP identity")
    # Keep account-specific metadata, including the author and original prompts.
    interface = original["extensions"]["com.openai"]["interface"]
    interface.update(manifest["extensions"]["com.openai"]["interface"])
    original["extensions"]["com.openai"]["apps"] = "./.app.json"
    original.update(version=version, description=manifest["description"])
    files["plugin.json"] = (json.dumps(original, ensure_ascii=False, indent=2) + "\n").encode()
    obsolete = {p for p in existing - expected if p.startswith("skills/")}
    require(
        obsolete <= set(update.get("deletePaths", [])),
        "Untracked remote skill files. Reconcile the last managed ZIP before removing them.",
    )
    # Plugin Creator overlays releases. Remove both verified gateway copies.
    obsolete.update(existing & LEGACY_MCP)
    work = Path(tempfile.mkdtemp(prefix="cthu-web-"))
    upload = work / "upload.zip"
    with zipfile.ZipFile(upload, "w", zipfile.ZIP_DEFLATED) as archive:
        for path in sorted(files):
            archive.writestr(prefix + path, files[path])
    args = {
        "archive": str(upload),
        "plugin_id": plugin["plugin_id"],
        "expected_release_id": plugin["current_release_id"],
        "delete_paths": sorted(obsolete),
    }
    pending = work / "pending.json"
    pending.write_text(
        json.dumps(
            {
                "version": version,
                "args": args,
                "archiveSha256": row["archiveSha256"],
                "publishedArchiveSha256": digest(upload),
                "keep": sorted(existing - obsolete),
            }
        ),
        encoding="utf-8",
    )
    return {
        "status": "ready",
        "version": version,
        "skills": len(row["skills"]),
        "pending": str(pending),
        "update": args,
    }


def record(pending, snapshot):
    plan = load(pending)
    args = plan["args"]
    plugin, paths, manifest = remote(snapshot)
    saved = snapshot["update"]
    require(
        saved["status"] == "updated"
        and saved["plugin_id"] == args["plugin_id"] == plugin["plugin_id"]
        and saved["release_id"] == plugin["current_release_id"] != args["expected_release_id"]
        and saved["version"] == plugin["version"] == plan["version"],
        "Unexpected release after upload",
    )
    require(
        saved["plugin_url"] == "https://chatgpt.com/plugins/" + plugin["plugin_id"],
        "Unexpected plugin URL",
    )
    upload = pending.parent / "upload.zip"
    require(digest(upload) == plan["publishedArchiveSha256"], "Upload ZIP changed")
    with zipfile.ZipFile(upload) as archive:
        expected = {p[len(NAME) + 1 :] for p in archive.namelist()}
        require(
            json.loads(archive.read(NAME + "/plugin.json")) == manifest, "Remote metadata changed"
        )
        require(
            not paths.intersection(LEGACY_MCP)
            and json.loads(archive.read(NAME + "/.app.json"))
            == json.loads(snapshot["contents"][".app.json"]),
            "Remote Web bindings differ from the upload",
        )
    require(
        expected <= paths
        and set(plan["keep"]) <= paths
        and not paths.intersection(args["delete_paths"])
        and not any(p.startswith("skills/") for p in paths - expected),
        "Incomplete remote update",
    )
    row = load(STATE / "results/chatgpt-web.json")
    require(
        row["version"] == plan["version"]
        and row["archiveSha256"] == plan["archiveSha256"] == digest(Path(row["artifact"])),
        "CHC staging changed during publication",
    )
    receipt = {
        "version": plan["version"],
        "archiveSha256": plan["archiveSha256"],
        "publishedArchiveSha256": plan["publishedArchiveSha256"],
        "accountPluginId": plugin["plugin_id"],
        "releaseId": saved["release_id"],
        "url": saved["plugin_url"],
    }
    if RECEIPT.exists():
        old = load(RECEIPT)
        require(
            old == receipt
            or (
                old["accountPluginId"] == args["plugin_id"]
                and old["releaseId"] == args["expected_release_id"]
            ),
            "Local publication receipt changed",
        )
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=STATE, delete=False) as temp:
        json.dump(receipt, temp, indent=2)
        temp.write("\n")
    os.replace(temp.name, RECEIPT)
    return {"status": "verified", **receipt}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=("preview", "prepare", "record"))
    parser.add_argument("--pending", type=Path)
    parser.add_argument(
        "--snapshot", type=Path, help="Plugin Creator snapshot JSON (default stdin)"
    )
    options = parser.parse_args()
    if options.command == "preview":
        row = distribute(True)
        result = {
            "version": row["version"],
            "pluginId": row["pluginId"],
            "skills": [s["name"] for s in row["skills"]],
            "bindings": row["bindings"],
            "receipt": load(RECEIPT) if RECEIPT.exists() else None,
        }
    else:
        data = (
            load(options.snapshot)
            if options.snapshot
            else json.loads(sys.stdin.buffer.read().decode("utf-8-sig"))
        )
        if options.command == "record" and not options.pending:
            parser.error("record requires --pending")
        result = prepare(data) if options.command == "prepare" else record(options.pending, data)
    print(json.dumps(result, ensure_ascii=False, indent=2))
