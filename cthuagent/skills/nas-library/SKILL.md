---
name: nas-library
description: Find, audit and organize files, games, comics, media and courses on the KAELTHAS NAS. Organize audiobooks (有声书) for Audiobookshelf with sidecar metadata, embedded tags and covers. Inventory UGOS shared recycle bins and identify large deleted items for manual cleanup. Manage Calibre books and magazines, check versions and duplicates, plan imports and renames, and compare holdings with Notion on request. Use basketball conventions for NBA games and training videos and Emby, Jellyfin and Plex conventions for media audits and library verification. Show the exact plan and wait for approval before any write.
---

# NAS Library

Use this skill automatically for relevant requests or explicitly via `$nas-library`. On both Windows and macOS, search KAELTHAS (UGOS Pro) with UGREEN's official `unc` CLI. Read and transfer files over SMB using existing system credentials. Let `unc` manage its token locally.

## Scope and paths

- Always exclude `\\KAELTHAS\00.Sports\P` and its descendants, including during indexing, counting, hashing and source checks. Exclude before traversal. Never bypass this rule with an IP address, another share, a mapped drive or a link.
- Search relative to a share, e.g. `05.Language/English`. Resolve live paths with `unc file ls-root`. Under `00.Sports` allow only explicit scopes within `Basketball` and `Riding`. Before reading or copying, inspect the path and its ancestors. Reject links, reparse points and other hosts. NAS access controls remain necessary.
- Consult the [library map](references/library-map.md) for likely locations. Verify them before each search or write. Old counts, paths and directories may have changed.
- Exclude recycle bins, snapshots and internal application directories in NAS search settings by default. Pass every additional known exclusion to the server via repeated `--exclude` flags, using full share-relative paths even for nested system directories. If the server returns an excluded item, leave it unread and report the indexing issue. Never search an entire volume.

## Choose the library guide

For an explicit recycle bin inventory or cleanup request, follow [Recycle bin inventory](references/recycle-bin.md) and stop after reporting. Only this read-only workflow may inspect shared `#recycle` directories. Always skip the entire `00.Sports` bin. Leave deletion, emptying and recovery to the user in UGOS.

Before search, audit or planning, select by the actual library and task. Use the general workflow and nearby examples for anything outside these scopes. Never impose a new layout just because a file has a familiar extension.

- [Audiobooks](references/audiobooks.md) covers `01.Audio Books`, including Inbox intake, Audiobookshelf scans, chapter checks and 方案 C tag and cover sync. Use it for audiobook video sources too.
- [Collection checks](references/collection-checks.md) inspect game descriptor references or number sequences within one verified comic edition, training series or course.
- [Basketball](references/basketball.md) covers `00.Sports/Basketball`, including NBA games, training, `NBA/Documentaries` and `NBA/Shows`.
- [Calibre](references/calibre.md) covers catalog searches, imports, formats and metadata in `01.Books/Book Library` and `01.Magazines/Magazine Library`. Use application operations for managed records.
- [Comics](references/comics.md) covers only `Comic Library`, `Manga Library` and `Manhua Library` under `01.Comics`. Use the general workflow for Inbox and Archive.
- [Games](references/games.md) covers the `04.*` shares. Identify the platform, collection and release before choosing a destination.
- [Media libraries](references/media-libraries.md) covers Emby, Jellyfin and Plex naming, audits, exclusions and incremental verification for film, TV, animation, anime and documentary shares.

## First use

Check `unc version` and `unc auth status`. Scripts require a valid token for `https://nas.shadowsnexus.com` (default port 443 allowed) and pin subsequent requests to this address. Stop on a mismatch and verify the device before changing any binding. If `unc` is missing, show the appropriate command and wait for the user to install it. Skip UGREEN's bundled skills because the Toolkit manages skills.

### Windows PowerShell

~~~powershell
$env:UNC_NO_SKILLS = '1'
$installer = Join-Path $env:TEMP 'unc-install.ps1'
Invoke-WebRequest 'https://cli.ugnas.com/install.ps1' -OutFile $installer
& $installer
~~~

### macOS

~~~sh
curl -fsSL https://cli.ugnas.com/install.sh | UNC_NO_SKILLS=1 sh
~~~

Have the user reopen the terminal and run `unc auth login`. In UGREEN Cloud, follow `个人中心 → 本地账号 → 访问与授权 → 访问令牌` to create a token with global search, share listing and file metadata read permissions. Enter the verified device URL and token locally. Verify with `unc auth status`. Report and resolve authentication, certificate, permission or network errors first. Never request a token in chat or put one in scripts, arguments or the repository.

## Search and read

1. Pick likely shares by type and keywords. Check the main library, Inbox and Archive as applicable. Direct filename searches need no external lookup. For a work, start with known titles. Use the Toolkit `metadata` skill for missing aliases, ambiguous titles, editions or episode numbering. Verify Chinese, original and English titles and IDs using only public information. Keep private filenames, paths and holdings off external sites.
2. Search filenames and directories with `scripts/search-nas.mjs` on either platform. It uses `unc search title` and verifies hits with `unc file stat`. Start narrow and expand as needed. Avoid aimless recursion. Read metadata by default and open files only when necessary to answer.
3. Return full paths, formats, sizes and library areas. A directory hit alone cannot establish completeness. Check individual files, seasons and companion materials when needed.
4. For misses, report the locations checked, timeouts, limits and permission failures. `IndexCoverageUnverified` means index coverage and freshness remain uncertain. For completeness checks, verify index status, narrow the scope or raise the limit. Never claim absence across the NAS with partial coverage or truncated results.

~~~sh
node "<skill-dir>/scripts/search-nas.mjs" --root "05.Language/English" --keyword "Grammar" --suffix pdf --limit 200
~~~

Repeat `--root`, `--keyword`, `--alias` and `--exclude` as needed. Keywords match any by default. Searches recurse unless `--direct-only` limits them to immediate children. JSON reports `SearchBackend` (`unc`), effective scopes, limits and errors. `Path` is the Windows UNC path, `SmbUrl` the macOS SMB address and `NasPath` the UGOS server path. On macOS verify the actual mount in Finder or the system mount table before reading.

Pass each verified alias separately. The script paginates each term, combines `MatchedKeywords` by path, checks file status and ranks by name match, directory and video priority, with attachments last. For `ResultLimit` or `SearchIncomplete`, narrow the search or increase the limit. Verify year, author, season, episode and edition independently of rank.

~~~sh
node "<skill-dir>/scripts/search-nas.mjs" --root "01.Books" --keyword "沙丘" --alias "Dune"
~~~

For film and TV completeness, confirm the exact work directory and follow the [read-only audit](references/emby.md#read-only-audit). Consult [Notion comparison](references/notion-lookup.md) only when the user requests a cross-library check. Leave Notion untouched for ordinary NAS requests.

## Plan and approve writes

Apply this workflow to copies, moves within the NAS, renames, replacements, content edits and application imports.

1. Inventory sources, comparable files and destinations read-only. Inspect real naming examples and explain the precedent in the plan. Avoid classification by extension alone, invented topic levels and clutter from download packages.
2. For dedicated TV Shows, Animation, Anime, Documentaries and Movies shares, read [media workflow](references/media-libraries.md) and [Emby rules](references/emby.md) first. Propose exact compliant paths and filenames. Distinguish series from standalone documentaries and animation. Follow local conventions elsewhere.
3. Follow the [import guide](references/import.md) to prepare a local per-file plan and preflight. Include source → destination, actions, renames, attachments, subtitles, counts, bytes, collisions, retained or skipped files and unresolved identities or numbering. For Calibre operations use the record plan and verification in the Calibre guide instead of the file copy helpers. For a large batch, attach the full plan and summarize it. Avoid vague wildcards.
4. Show the plan and wait for explicit confirmation even when the destination seems obvious. An initial request or silence cannot approve a specific plan. Approval covers only the plan shown or the indicated subset. Do not ask again for unchanged approved scope.
5. Recheck snapshots, collisions and exclusions. Execute only the approved list. Update the affected plan and renew approval for material changes to files, sources, destinations, conflicts, identities or episode mappings. Never expand the batch automatically.
6. Copy and retain originals by default. On both platforms `scripts/import-nas.mjs` runs preflight only unless given `--execute` and the approved version's `--confirmed-plan-sha256`. On macOS mount `smb://KAELTHAS/<share>` in Finder first. The helper requires a content hash for every source, copies without overwriting and verifies the resulting files. Classification, naming and user approval remain your responsibility.
7. Verify bytes and SHA-256 per file. Report exact successful, skipped and failed paths. Stop the batch on failure, preserve completed results and report possible temporary files. Avoid automatic cleanup or repeated retries.

Never automatically overwrite or delete. A folder marked for deletion grants no permission. Confirm exact duplicates by matching byte counts and SHA-256. Report overlapping content, previews and alternate editions separately. Identify the retained copy before proposing any cleanup. Explicitly plan moves, renames, edits and application imports and use suitable tools after approval. The copy helper performs none of these implicitly.

## Managed libraries and special materials

- Use supported Calibre imports. Never copy directly into author folders, edit `metadata.db` or bypass Calibre. For ordinary storage, propose the appropriate Inbox.
- Keep audio, answers, editions and chapter structure with courses and textbooks. Follow existing platform, ROM, BIOS, save and tool directories for games.
- Preserve alternate versions, original subtitles, backups and unidentified resources. Leave uncertain classifications or episode mappings pending.
