"""Build and verify Web updates. Only the host's Plugin Creator can publish."""

import argparse
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

STAGER = Path(__file__).resolve().with_name("stage.ts")
ROOT = Path(__file__).resolve().parents[4]
STATE = Path.home() / ".cthutool" / "cthuagent"
RECEIPT = STATE / "chatgpt-publication.json"
NAME = "dev-6b33dc9e6a3881918522f6ef730488da"
TARGET = "chatgpt-web"
PLUGIN_ID = "plugin_asdk_app_6b33dc9e6a3881918522f6ef730488da"
APP_ID = "asdk_app_6b33dc9e6a3881918522f6ef730488da"
PREVIOUS_PLUGIN_IDS = (
    "plugins_6b12e997df588191ab1468700ac5949b",
    "plugin_asdk_app_6b315925aa3c8191b33a51d044c2ac15",
)
MANIFESTS = {"plugin.json", ".codex-plugin/plugin.json"}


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
        "Expected a numeric CthuAgent version",
    )
    return tuple(map(int, parts))


def build(plan=None):
    require(not (STATE.parent / "ai-toolkit").exists(),
            "Run chc agent distribute first to migrate the existing publication receipt.")
    # Invoke this checkout's shared planner directly. Local installers never run.
    command = ["bun", str(STAGER), str(STATE.parents[1])]
    if plan is not None:
        command.append(f"{plan['version']}:{plan['archiveSha256']}")
    result = subprocess.run(command, cwd=ROOT, check=True, stdout=subprocess.PIPE)
    row = json.loads(result.stdout.decode("utf-8-sig"))
    require(row["target"] == TARGET and row["pluginId"] == NAME, "Unexpected CHC destination")
    require(
        row["status"] == ("planned" if plan is None else "pending_publication"),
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
        plugin["plugin_id"] == PLUGIN_ID
        and plugin["name"] == NAME
        and plugin["scope"] == "USER"
        and plugin["discoverability"] == "PRIVATE"
        and plugin["current_release_id"],
        "Expected the existing private CthuAgent app",
    )
    require(snapshot.get("next_offset") is None, "Complete the remote file inventory first")
    paths = {item["path"] for item in snapshot["files"]}
    require(not paths.intersection({"mcp.json", ".mcp.json"}), "Unexpected MCP declaration")
    contents = snapshot["contents"]
    require(".app.json" in paths and ".app.json" in contents, "Read the app binding first")
    apps = json.loads(contents[".app.json"])
    require(apps == {"apps": {NAME: {"id": APP_ID}}}, "Unexpected app binding")
    manifests = {}
    for path in sorted(paths & MANIFESTS):
        require(path in contents, "Read all live manifests first")
        manifest = json.loads(contents[path])
        config = (manifest["extensions"]["com.openai"] if path == "plugin.json" else manifest)
        require(
            manifest["name"] == NAME
            and manifest["version"] == plugin["version"]
            and config["interface"]["displayName"] == "CthuAgent"
            and config.get("apps") == "./.app.json"
            and not config.get("mcpServers")
            and not config.get("requires_local_executor"),
            "Unexpected Web app manifest",
        )
        manifests[path] = manifest
    require(manifests, "Missing live app manifest")
    return plugin, paths, manifests


def prepare(snapshot):
    plugin, existing, manifests = remote(snapshot)
    prior = load(RECEIPT) if RECEIPT.exists() else None
    receipt = prior
    if prior and prior["accountPluginId"] in PREVIOUS_PLUGIN_IDS:
        # Receipts for earlier plugins cannot authorize removals from this app.
        receipt = None
    if receipt:
        require(receipt["accountPluginId"] == PLUGIN_ID, "Wrong publication target")
        require(
            receipt["releaseId"] == plugin["current_release_id"]
            and receipt["appVersion"] == plugin["version"],
            "Remote release changed. Reconcile before publishing.",
        )
    else:
        require(not any(p.startswith("skills/") for p in existing),
                "Recover the app receipt before replacing existing skills")

    plan = build()
    version = plan["version"]
    if receipt:
        require(number(version) >= number(receipt["version"]), "Refusing a downgrade")
        if plan["archiveSha256"] == receipt["archiveSha256"]:
            require({p for p in existing if p.startswith("skills/")} == set(plan["files"]),
                    "Remote inventory changed. Reconcile before publishing.")
            if version == receipt["version"]:
                return {"status": "same_version", "version": version, "appVersion": plugin["version"]}
            # Only local targets changed. Carry the verified, immutable app release forward.
            build(plan)
            save_receipt({**receipt, "version": version}, prior)
            return {"status": "unchanged", "version": version, "appVersion": plugin["version"]}
        require(version != receipt["version"], "Web skills changed. Bump the CthuAgent version first.")
    major, minor, patch = number(plugin["version"])
    app_version = f"{major}.{minor}.{patch + 1}"
    row = build(plan)
    require(
        row["version"] == version and row["skills"] == plan["skills"], "Build changed after preview"
    )
    source = Path(row["artifact"])
    require(digest(source) == row["archiveSha256"], "Staged ZIP changed")
    update = row.get("chatgptUpdate") or {}
    if update:
        require(
            receipt
            and update["accountPluginId"] == PLUGIN_ID
            and update["previousReleaseId"] == plugin["current_release_id"],
            "Stale update plan",
        )
    prefix = NAME + "/"
    expected = set(plan["files"])
    require(
        all(p.startswith("skills/") and ".." not in p.split("/") and "\\" not in p
            for p in expected)
        and all(f"skills/{skill['name']}/SKILL.md" in expected for skill in row["skills"]),
        "Expected a skills-only Web payload",
    )
    with zipfile.ZipFile(source) as archive:
        require(sorted(archive.namelist()) == sorted(prefix + p for p in expected),
                "Unexpected ZIP contents")
        files = {p: archive.read(prefix + p) for p in expected}

    # Overlay the original app-owned metadata, changing only the version.
    # Plugin Creator retains the omitted binding, assets and unrelated files.
    for path, manifest in manifests.items():
        manifest["version"] = app_version
        files[path] = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode()
    obsolete = {p for p in existing - expected if p.startswith("skills/")}
    require(
        obsolete <= set(update.get("deletePaths", [])),
        "Untracked remote skill files. Reconcile the last managed ZIP before removing them.",
    )
    work = Path(tempfile.mkdtemp(prefix="cthu-web-"))
    upload = work / "upload.zip"
    with zipfile.ZipFile(upload, "w", zipfile.ZIP_DEFLATED) as archive:
        for path in sorted(files):
            archive.writestr(prefix + path, files[path])
    args = {
        "archive": str(upload),
        "plugin_id": PLUGIN_ID,
        "expected_release_id": plugin["current_release_id"],
        "delete_paths": sorted(obsolete),
    }
    pending = work / "pending.json"
    pending.write_text(
        json.dumps(
            {
                "version": version,
                "appVersion": app_version,
                "prior": prior,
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
        "appVersion": app_version,
        "skills": len(row["skills"]),
        "pending": str(pending),
        "update": args,
    }


def record(pending, snapshot):
    plan = load(pending)
    args = plan["args"]
    plugin, paths, manifests = remote(snapshot)
    saved = snapshot["update"]
    require(
        saved["status"] == "updated"
        and saved["plugin_id"] == args["plugin_id"] == plugin["plugin_id"]
        and saved["release_id"] == plugin["current_release_id"] != args["expected_release_id"]
        and saved["version"] == plugin["version"] == plan["appVersion"],
        "Unexpected release after upload",
    )
    require(saved["plugin_url"] == "https://chatgpt.com/plugins/" + PLUGIN_ID,
            "Unexpected plugin URL")
    upload = pending.parent / "upload.zip"
    require(digest(upload) == plan["publishedArchiveSha256"], "Upload ZIP changed")
    with zipfile.ZipFile(upload) as archive:
        expected = {p[len(NAME) + 1 :] for p in archive.namelist()}
        for path in expected & MANIFESTS:
            require(json.loads(archive.read(NAME + "/" + path)) == manifests.get(path),
                    "Remote app metadata changed")
        for path in expected - MANIFESTS:
            content = snapshot["contents"].get(path)
            require(content is not None and content.replace("\r\n", "\n") ==
                    archive.read(NAME + "/" + path).decode().replace("\r\n", "\n"),
                    f"Read back and verify {path}")
    require(
        expected <= paths
        and set(plan["keep"]) <= paths
        and not paths.intersection(args["delete_paths"])
        and not any(p.startswith("skills/") for p in paths - expected),
        "Incomplete remote update",
    )
    row = load(STATE / "results/chatgpt-web.json")
    require(
        row["pluginId"] == NAME and row["version"] == plan["version"]
        and row["archiveSha256"] == plan["archiveSha256"] == digest(Path(row["artifact"])),
        "CHC staging changed during publication",
    )
    receipt = {
        "version": plan["version"],
        "appVersion": plan["appVersion"],
        "archiveSha256": plan["archiveSha256"],
        "publishedArchiveSha256": plan["publishedArchiveSha256"],
        "accountPluginId": PLUGIN_ID,
        "releaseId": saved["release_id"],
        "url": saved["plugin_url"],
    }
    save_receipt(receipt, plan["prior"])
    return {"status": "verified", **receipt}


def save_receipt(receipt, prior):
    old = load(RECEIPT) if RECEIPT.exists() else None
    require(old == receipt or old == prior, "Local publication receipt changed")
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=STATE, delete=False) as temp:
        json.dump(receipt, temp, indent=2)
        temp.write("\n")
    os.replace(temp.name, RECEIPT)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=("preview", "prepare", "record"))
    parser.add_argument("--pending", type=Path)
    parser.add_argument(
        "--snapshot", type=Path, help="Plugin Creator snapshot JSON (default stdin)"
    )
    options = parser.parse_args()
    if options.command == "preview":
        row = build()
        result = {
            "version": row["version"],
            "pluginId": row["pluginId"],
            "accountPluginId": PLUGIN_ID,
            "skills": [s["name"] for s in row["skills"]],
            "bindings": row["bindings"],
            "archiveSha256": row["archiveSha256"],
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
