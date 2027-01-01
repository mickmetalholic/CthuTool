# Compare three read-only exports

Work in the installed skill directory. Use one work per comparison. These commands read UTF-8 JSON on stdin and write to stdout only. Keep exports local and sanitized. Never pass credentials, raw server configuration or account data. The tool has no server, refresh or repair API.

## Collect

1. Audit the work as described in [Emby](emby.md). Produce an initial expectation with the pipeline below. Verify catalog order, episodes, ranges, part numbers and versions against the work. Resolve Unclassified and Skipped items manually. Enumerate intended bonuses and additional parts explicitly. Add each intentionally omitted file to Excluded and remove it from Expected. Keep original files in place.
2. Use authorized read-only observations from each service for the same work. Check pagination, alternate media sources, special features, additional parts, hidden and unavailable items. Choose an explicit server folder for each mount. Omit unrelated entries. A top-level card list is insufficient.
3. Normalize each server independently with --export. Use a JSON object with Service (Emby, Jellyfin or Plex), Scope (the template scope), Root (absolute work path on that server) and Items (a complete array). Emby/Jellyfin rows use Id, Name, Path, Size, RunTimeTicks, ParentIndexNumber, IndexNumber, IndexNumberEnd and PrimaryVersionId when present. A nonempty MediaSources array supplies the actual Path, Size and RunTimeTicks per version. Supply each item once. For Plex use the Metadata array with ratingKey, title, parentIndex, index, optional indexEnd and Media[].Part[] containing file, size and duration in ms. Include local extras separately. The converter does not read a database or infer a server mapping from the filename.
4. Place the three resulting objects under Current using the matching service keys. Keep the generated Service tag. A mismatched tag or duplicate item ID is rejected. Untagged manual rows rely on the enclosing key. Retain the previous Current under Before for repeat verification. Never copy expectations into observed data. Unreported fields are not evidence.

~~~sh
node scripts/audit-nas.mjs --root "//KAELTHAS/<share>/Show (2020)" | node scripts/compare-libraries.mjs --template
node scripts/compare-libraries.mjs --export < plex-work.json
node scripts/compare-libraries.mjs < review.json
node scripts/compare-libraries.mjs --markdown < review.json
~~~

In PowerShell 7 replace stdin redirection with Get-Content -Raw -Encoding utf8 review.json | node scripts/compare-libraries.mjs and use UTF-8 for native pipelines.

## Example comparison input

~~~json
{
  "Scope": "Media/Example (2020)",
  "Expected": [{"Path":"Season 1/Show S01E01-02.mkv","Bytes":800,"Coverage":["S01E01","S01E02"]}],
  "Excluded": ["Inbox/test.mkv"],
  "Current": {
    "Emby": {"Scope":"Media/Example (2020)","Files":[{"Path":"Season 1/Show S01E01-02.mkv","Bytes":800,"Coverage":["S01E01","S01E02"]}]},
    "Jellyfin": {"Scope":"Media/Example (2020)","Files":[{"Path":"Season 1/Show S01E01-02.mkv","Bytes":800,"Coverage":["S01E01","S01E02"]}]},
    "Plex": {"Scope":"Media/Example (2020)","Files":[{"Path":"Season 1/Show S01E01-02.mkv","Bytes":800,"Coverage":["S01E01","S01E02"]}]}
  }
}
~~~

Each row represents one physical file. Use work-relative Path, never traversal. Combine multiple logical entries into one Coverage array and preserve service-local EntryIds. File counts and distinct season/episode labels are separate. For movies omit Coverage. A movie with two parts has two rows, Part 1 and 2. For version checks set Group for all involved paths. The tool compares group members rather than raw identifiers. Review shared files spanning several entries separately. A repeated normalized path is rejected. Resolve conflicting durations and part numbers before comparing shared paths. Every disappearing baseline path requires review, even when the server provided no watch history.

Optional expected fields select the checks. Use integers for Bytes, Year, Part and DurationMs (two-second tolerance), Title as text, Locked as a boolean and strings for SummaryHash and ImageHash (use consistent normalization and SHA-256). Supply ProviderIds and Subtitles as unordered string arrays and Audio as an ordered array of track descriptions. Compare the same rendition and image type. When supplied, --export also reads movie or episode year, LockData for Emby/Jellyfin, hashes summary or Overview using SHA-256 over trimmed NFC UTF-8 with LF line endings, and fingerprints observed Plex playback fields or Emby/Jellyfin UserData. It never guesses the state of an absent field. Use the same item and account scope for each baseline. The NFO reader reports SummaryHash with matching normalization. For manual reports add a nonempty opaque Watch fingerprint for the same user and item in both exports, including an explicit value for never watched. Supply these extra fields from verified observations. For shared paths with multiple entries, check titles and summaries separately.

## Review

- Exit 0 means the requested comparisons matched. Exit 2 requests review or indicates missing evidence. Exit 1 indicates rejected input. Check JSON for per-field differences and verified changes. Markdown summarizes without dumping values. Keep each input below 32 Mi characters.
- After a targeted refresh, compare against the desired fields again. A previously observed field that disappears makes the result incomplete. Missing observations, stable mismatches, unrequested baseline changes and removed paths with history require review. A changed watch fingerprint is always reported. Review service-only locks against a separate baseline if representations differ.
- For a new or removed path confirm its presence or absence in all three readers. Verify exclusions using an export that actually covers those paths. Also check unrelated library settings, permissions, watch history, collection membership and original hashes separately. Confirm sampled pictures, player menus, playback and transitions. Matching exports alone do not certify these.
- Record exceptions, backup locations and the next action. If a refresh was uncertain, re-read the item before any retry. Never clear trash, rewrite a database or overwrite a source to make a report pass.
