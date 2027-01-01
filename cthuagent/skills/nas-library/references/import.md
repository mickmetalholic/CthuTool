# Plan and execute imports

## Generate a read-only preflight plan

Map sources using verified identities and live library examples. Save a new plan at an absolute local path. Map each file to a full destination filename and each directory to a destination directory, preserving relative structure. Supply pairs in argument order and list renames individually. Never include both a directory and individual files inside it. Use `/Users/...` on macOS and `//KAELTHAS/share/path` on either system.

~~~sh
node "<skill-dir>/scripts/plan-nas.mjs" --source "C:/Downloads/Book.pdf" --destination "//KAELTHAS/01.Books/Inbox/Book.pdf" --plan-path "C:/Work/import.json" --note "Retain originals"
~~~

The script creates a new plan exclusively in an existing local directory, records snapshots and runs preflight immediately. Every file includes a required source SHA-256. The old `--hash` option is accepted for compatibility. Inspect `Skipped`, `BlockedCount` and each result. Skipped system directories and empty directories are omitted. Resolve conflicts before execution. Regenerate and verify a subset plan for partial approval. This command copies nothing.

## Obtain approval for the exact plan

Keep plans, logs and tests in the local workspace. Show the plan and receive confirmation before any NAS write. The helper cannot obtain consent. Include all of the following.

- Sources, count, total bytes, target category and comparable directories.
- Full source → destination paths for each file, including season and episode renames, subtitles and attachments.
- Copy and retain originals by default. Specify any moves, renames, edits or application imports separately.
- Conflicts, content comparisons for collisions and retained, skipped or unresolved items.
- New directories, verification method and possible temporary files after failure.

If the user approves one group, generate a separate plan for exactly that group. Avoid asking again for unchanged approved items or adding unapproved files.

## Copy without overwriting

Run the Node.js helper on Windows and macOS for file-level copies only. Expand folders read-only into a fixed file list before execution. Avoid wildcards and fresh expansion at execution time. The helper never classifies files, imports into Calibre or deletes originals. Windows uses the current SMB connection. On macOS mount `smb://KAELTHAS/<share>` in Finder first. The helper resolves the mount from the system table without guessing its name under `/Volumes`.

Populate Bytes and LastWriteTimeUtc from live source attributes at planning time. Use `Get-Item` on Windows or Node.js `stat` with `mtime.toISOString()` on macOS.

~~~json
{
  "SchemaVersion": 1,
  "Note": "Comparable folders, attachment handling and classification rationale",
  "Items": [
    {
      "Source": "C:\\Users\\yuans\\Downloads\\example.pdf",
      "Destination": "\\\\KAELTHAS\\05.Language\\Japanese\\Courses\\example.pdf",
      "Bytes": 12345,
      "SourceSha256": "replace with the 64 hex digits computed from this file",
      "LastWriteTimeUtc": "2026-10-31T01:02:03.0000000Z"
    }
  ]
}
~~~

Always compute `SourceSha256` from the current file. Regenerate older manifests without hashes and present the updated plan before execution. Keep the plan local. Use canonical `\\KAELTHAS\share\path` destinations on both platforms. Use an actual local absolute Source path such as `/Users/yuans/Downloads/example.pdf` or the same canonical UNC form for NAS sources. Path checks reject other servers, links, reparse points and excluded directories.

Run preflight without NAS writes.

~~~sh
node "<skill-dir>/scripts/import-nas.mjs" --plan-path "<local-plan.json>"
~~~

Show each mapping, `NewDirectories`, conflicts and totals. When all items are ready, record this plan's `PlanSha256` and wait for explicit approval. Then run the following command.

~~~sh
node "<skill-dir>/scripts/import-nas.mjs" --plan-path "<local-plan.json>" --execute --confirmed-plan-sha256 "<approved-plan-sha256>"
~~~

`PlanSha256` binds plan contents. The snapshot includes size, modification time and a mandatory content hash. The flag records the caller's compliance with the approval procedure. It cannot establish human consent.

The script checks the batch before writing and aborts on conflicts or source changes. It rechecks each item, writes a neighboring `.nas-copy-<random>.partial` file, verifies size and SHA-256, then publishes via a no-overwrite hard link. Where SMB lacks hard links, it requests a no-overwrite rename within the same directory (Windows PowerShell File.Move or macOS system Python 3 renamex_np). If unsupported or interrupted, stop and inspect both reported paths. Never stream into the final filename. A completed rename may leave only the final file. Keep the JSON result with the approved plan. On failure use Recovery (phase, source, temporary and destination paths and expected SHA-256) and CompletedCopies to reconcile both paths before retrying. Do not assume either file exists. It verifies the final result again. Directories are created only during execution. Stop immediately on failure and report completed items, failed paths and possible leftovers. Never remove unverified files or overwrite automatically. Inventory remaining items again and revise affected mappings before resuming.

For name conflicts, compare SHA-256 read-only. Matching names and sizes alone prove nothing. For identical content, propose skipping and record it. Otherwise keep both, propose clear version names and wait for approval. Never hide an unresolved conflict with an automatic (1) suffix.

## Other operations

Describe exact steps and obtain approval before using appropriate tools for moves, in-place renames, content edits, Calibre imports or other managed application updates. Check conflicts and rollback options before batch moves. Successful copying never authorizes source removal.
