# Audiobookshelf on KAELTHAS

Use this guide for 有声书, 听书, audiobook intake, cover repair and tag sync in `01.Audio Books`. Follow the parent skill's UNC and SMB checks and [approval workflow](import.md). A request to check or plan stays read-only. A request like “整理一下 NAS 上新入的有声书” starts with Inbox inventory. It does not authorize rewriting the existing catalog.

## Locate and identify

- Verify the share and actual roots. `Inbox` holds incoming material. Only `Audio Book Library` belongs in the Audiobookshelf (ABS) Books library. Leave `Archive` and unrelated Inbox collections alone unless specifically included. Limit catalog lookups to comparable authors, series and candidate matches.
- Resolve the author, work, edition, language, narrator and series order with the metadata skill. Match public catalog information to the actual recording, including its opening credits. Keep private filenames and paths local. Prefer the exact audiobook publisher or platform, then a matching print edition for artwork. Disclose substitute covers. Leave uncertain identifiers, dates and credits unset.
- Inventory paths, bytes, formats, duration, streams, embedded pictures, chapters and sidecars. Use ffprobe on verified paths. For suspected corruption, decode the affected audio to a null sink and capture errors. Compare numeric sequence, disc boundaries and durations against the edition's track list. Distinguish zero-numbered introductions, previews, extras and gaps.
- Equal bytes and SHA-256 establish exact duplicates. An omnibus plus split tracks can double playback despite different hashes. Compare completeness, chapter boundaries, narrator and quality. Propose one playback set and a separate destination for alternatives. Never discard an edition or assume higher bitrate alone identifies the best source.

## Plan the exact book folder

Follow live spelling and preserve stable names. Use one folder per standalone book or volume, without genre or language layers. Examples relative to `Audio Book Library`:

~~~text
Arthur Conan Doyle/福尔摩斯探案集/
Andrzej Sapkowski/猎魔人/Vol 2 - 命运之剑/
~~~

Keep the audio, `metadata.json` and a single high-resolution cover together. Prefer `cover.jpg` for new JPEGs. Preserve a valid existing book-named image or PNG. Keep a prequel numbered 0 when verified. Use the existing ABS track order for a refresh. For new items derive the order from the recording and verified chapter list, using natural number ordering. Propose zero-padded filenames only where needed.

Show the per-file plan before writing. Include all generated outputs, source retention, possible tag replacements, cover source, chapter mapping, collisions, backup location, verification and ABS scan. For large batches attach the manifest. Flag uncertain mappings and leave them pending. Recheck approved paths and snapshots before execution. The import helper covers unchanged copies only. Keep transformed outputs and rollback copies outside the scanned tree until verified.

## Local commands (方案 C)

Use Python 3.11+, uv, FFmpeg and ffprobe. Run from the installed skill directory. Work on local copies only, in a separate workspace on a local disk. Apply the usual approval and source checks before copying. Use absolute paths. Do not pass UNC paths, mapped drives, links or a whole share. Each input folder represents one book and must be flat.

~~~sh
uv run --script scripts/audiobooks.py audit "<book>" "<another-book>"
uv run --script scripts/audiobooks.py plan "<book>" "<new-output>" --order "<order.json>"
uv run --script scripts/audiobooks.py stage "<book>" "<new-output>" --order "<order.json>" --confirmed-plan-sha256 "<approved-token>"
uv run --script scripts/audiobooks.py verify "<book>" "<existing-output>" --order "<order.json>"
~~~

- Audit one or more folders. Use --sheet "<new-file.jpg>" outside the books for a local visual review of unique images, labeled with the first 12 fingerprint digits. Split batches above 200 unique images. Add --decode only for a requested full decode. Review errors, other files, leading-number gaps, duplicate audio payloads and shared image fingerprints. Exit 2 means incomplete inspection. Fingerprints flag candidates only. Visually inspect pictures and confirm numbering, especially dates, introductions and multi-disc books.
- Prepare exactly one reviewed ABS metadata.json, one JPEG/PNG and MP3, M4A or M4B tracks. Keep order.json **outside** both folders. It is a UTF-8 array of exact filenames in verified playback order, e.g. ["2.m4a", "10.m4a"]. Omit --order for a single file. A one-to-one chapter list supplies track titles and must match track boundaries. Otherwise split tracks use filename stems. Use one series at most, e.g. ["猎魔人 #2"]. Keep existing native MP4 chapters. Resolve changes to those separately.
- Show the plan, including old/new paths, tags, chapter mapping and cover, with the NAS publication proposal. Stage only the approved token. An unchanged track is copied without rewriting tags. Staging refuses duplicate audio payloads and existing outputs. Verify independently before publication. A failed output is for inspection only. These commands never publish to NAS or trigger ABS. Follow the [import guide](import.md) for verified new files. Updating existing files requires an explicitly planned replacement with rollback.
- For a verified AAC stream in an MP4, MOV or M4V video use the separate preview below. The index is zero-based among audio streams only. Inspect alternate tracks with ffprobe before selection. Supply the preview token on the second invocation after approval. Keep the original and check timing and chapters before including the M4B in the book input.

~~~sh
uv run --script scripts/audiobooks.py extract "<movie.mp4>" "<new-file.m4b>" --audio-track 0
uv run --script scripts/audiobooks.py extract "<movie.mp4>" "<new-file.m4b>" --audio-track 0 --confirmed-plan-sha256 "<approved-token>"
~~~

## Tagging rules

1. Preserve original audio encoding. For an approved video, select the verified audio stream explicitly and remux with FFmpeg stream copy into a compatible container, e.g. AAC into M4B. Check chapters and language. Keep the video outside the playback folder. If conversion needs re-encoding, stop and present the trade-off.
2. Treat the reviewed ABS JSON and full-size image as authoritative. Start from the current ABS export or a verified neighboring schema. Preserve unrelated fields. Populate title, authors, narrators, description, genres, language, series and verified publication details. Preserve chapter titles and start/end **seconds** in playback order. Check increasing boundaries against actual duration. Never copy another edition's timestamps blindly.
3. Inspect the actual pixels, including existing and embedded pictures. A valid file can contain an advertisement, contact details or the wrong volume. Compare a contact sheet across the series. Remove stale pictures from the approved working copy and embed one front cover, normally JPEG at up to 640 px on the long side without stretching or upscaling. Keep the independent original artwork at full resolution.
4. Use a tag editor such as Mutagen on staged copies. Preserve technical tags, gapless playback data (including iTunSMPB), normalization, rights, existing chapter structures and unrelated identifiers. Replace only the intended fields. For split books use the episode title and ordered track number/total, with the book title as album. For one file use the book title. Keep the author and narrator distinct.

| Value | MP3 ID3 | M4A / M4B MP4 |
| --- | --- | --- |
| Title, album, author, album artist | TIT2, TALB, TPE1, TPE2 | ©nam, ©alb, ©ART, aART |
| Narrator | TCOM and TXXX:NARRATOR | ©wrt and freeform NARRATOR |
| Track, genre, year | TRCK, TCON, TDRC | trkn, ©gen, ©day |
| Synopsis, cover | COMM and TXXX:DESCRIPTION, APIC front | desc / ldes, covr |
| Series and position | TXXX:SERIES and SERIES_PART | iTunes freeform SERIES and SERIES_PART |

Use format-appropriate language, publisher and verified identifiers. For a whole MP3 with approved chapters, use CHAP times in **milliseconds** and an ordered CTOC. Check physical chapter order as well as the table of contents. Keep a whole-book timeline in JSON for split files. Never stamp the entire timeline onto each part.

## Verify and publish

Use these read-only checks on both source and staged output. Substitute the selected audio stream for multi-stream input. Compare the audio payload hash separately from container metadata.

~~~sh
ffprobe -v error -show_streams -show_chapters -show_format -of json "<file>"
ffmpeg -nostdin -v error -i "<file>" -map 0:a:0 -c:a copy -f hash -hash sha256 -
~~~

- Reopen tags and artwork. Compare audio hashes, codec, sample rate, channels, start time, duration, ordered chapters and track counts. Investigate changes even when the payload matches. A whole-file hash normally changes with tagging. For remuxing, investigate container framing differences before accepting a mismatch.
- Stop on failures. Keep originals and report affected paths. For approved outputs verify NAS readback against the staged **file** hash before completing replacements. Avoid exposing partial books to the scanner. Leave original cleanup or archival to the approved plan.
- Verify the live ABS library path and settings. Prefer ABS JSON over embedded tags and keep JSON and artwork with the item. Use the approved library scan or report a pending scheduled scan. Avoid bulk matching over curated data. If ABS still points at a cached image, select the verified local image in the item's Cover editor and check the displayed artwork.
- Confirm one item per book, expected tracks, chapter order and times, no missing or invalid items, and unchanged item identity for refreshes. Recheck sidecars after scanning. Report successes, skips, unresolved editions, backup locations and what was actually verified. A later sidecar edit needs a separate tag sync. No automatic sync is implied.
