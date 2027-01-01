# Emby naming and audits

Start with the [three-server workflow](media-libraries.md) and [naming examples](media-naming.md). Use these library conventions for regional TV Shows, Animation, Anime, Documentaries and Movies shares. Emby supports other formats too. Show actual names in the plan and wait for approval before writing.

## Series, seasons and episodes

~~~text
<share>\Series Title (Year)\Season 1\Series Title S01E01.ext
<share>\Series Title (Year)\Season 2\Series Title S02E01.ext
<share>\Series Title (Year)\Specials\Series Title S00E01.ext
~~~

- Use the premiere year. Match existing season folders such as Season 1 or Season 01. Default to Season N.
- Use series rules for serialized animation, anime and documentaries. Follow movie rules for standalone works regardless of share name.
- Follow the user's requested language and existing titles for the work. For new works inspect comparable folders. Never translate or rename the whole library without instructions.
- Verify identity, premiere year, season and episode against official or metadata sources as necessary. Explain the chosen order in the plan. Never infer absolute numbering, split seasons, broadcast or disc order from numbers alone.
- Use verified S00E## mappings for specials and verify bonus visibility on every target before choosing a directory. Leave uncertain specials or theatrical releases unresolved.
- A multi-episode file can use Series Title S01E01-E02.ext. Verify actual coverage. Avoid splitting, joining or transcoding for naming purposes.
- Reuse existing folders with [tmdbid=...] or [tvdbid=...] tags. Verify new IDs and avoid duplicate folders for one work.

## Movies

~~~text
<share>\Movie Title (Year)\Movie Title (Year).ext
<share>\Movie Title (Year)\Movie Title (Year) - 1080p.ext
<share>\Movie Title (Year)\Movie Title (Year) - Director's Cut.ext
~~~

Use one directory per film and its release year. Preserve different qualities and cuts, explain suffixes and avoid overwriting or deleting versions.

Keep original containers and extensions. Obtain separate approval before transcoding, remuxing, removing audio tracks, changing subtitle encoding or compressing. Preserve BDMV and VIDEO_TS disc structures intact.

## Subtitles and attachments

- Match external subtitle stems to the video. Use verified language, default or forced tags, e.g. Series Title S01E01.zh-CN.srt or Movie Title (Year).en.srt.
- Preserve recognized language and script tags. Verify before changing simplified or traditional Chinese or languages. Keep SUB/IDX pairs together. A .sup file may contain PGS subtitles.
- List subtitles, artwork, NFO files, extras and original backups separately in the plan. Specify which to copy, retain in place or leave pending.
- Follow existing conventions such as full-width substitutions for invalid Windows filename characters. Show the old and new names and check for collisions after normalization.
- Preserve existing posters, NFO files and subtitles. Obtain specific approval before modifying existing files.

## Read-only audit

Target a single work directory over SMB. Never run on an entire share. Verify numbering order and released consecutive episode count with `metadata` first. If only filenames are known, omit `--season` and `--episodes` to list recognized numbers without estimating gaps.

~~~sh
node "<skill-dir>/scripts/audit-nas.mjs" --root "//KAELTHAS/<share>/Series (2020)" --season 1 --episodes 12
node "<skill-dir>/scripts/audit-nas.mjs" --root "//KAELTHAS/<share>/Film (2020)" --movie --verify-duplicates
~~~

- Check one season at a time from 1 through the total. The script recognizes S01E00, S2006E01, S01E01, S01E01-03, S01E01-E03 and S01E01E03 and separates S00. Verify absolute numbering, split seasons, nonconsecutive episodes, unclassified files, extras and discs separately. Investigate `MissingCandidates` before taking any action.
- `Videos` reports each path once with bytes, season, covered numbers and possible movie part. Check CD, disc, disk, part or pt suffixes manually. A title such as Part 2 may be a sequel. `VersionCandidates` excludes these movie part candidates and lists multiple files for an episode or movie directory. `--verify-duplicates` computes SHA-256 for same-size candidates. Only matching hashes confirm identical content. Preserve alternate cuts, disc parts and qualities.
- Review orphan subtitles, possible missing IDX/SUB partners, videos lacking same-stem external subtitles, attachments and skipped directories. A standalone SUB can be text. Filenames cannot establish embedded subtitles, decoding health, artwork contents or overall completeness.

## Official references

Checked on 2026-10-31. Consult the appropriate page for other cases.

- [TV Naming](https://emby.media/support/articles/TV-Naming.html)
- [Movie Naming](https://emby.media/support/articles/Movie-Naming.html)
- [Subtitles Naming](https://emby.media/support/articles/Subtitles.html)
