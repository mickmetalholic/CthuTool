# Optional metadata resolver

`scripts/resolve-album.mjs` is a standalone, read-only MusicBrainz Release Group
and Discogs Master helper. Use it when metadata enrichment benefits from candidate
ranking; it is not the CRUD interface and its output never authorizes a write.
Resolve its path relative to this skill directory, including in installed plugins.
In ChatGPT Web or another session without Node execution, use the host's web
tools to verify the matching MusicBrainz Release Group or Discogs Master directly.
Apply the same identity and source rules before any Notion write.

Pass JSON through stdin, for example:

```json
{"operation":"check","title":"Paranoid","artist":"Black Sabbath"}
```

Run with `node scripts/resolve-album.mjs` from this skill directory. A direct
MusicBrainz URL may be passed in `raw`; a concrete Release resolves to its group.
The helper identifies itself and spaces MusicBrainz requests, including
retries, at least 1.1 seconds apart. Each attempt has a 10-second timeout.
Allow up to two retries for transient failures. Defer long Retry-After waits.
Discogs search needs `DISCOGS_TOKEN`. Direct Master reads may also require
authorization. Never expose credentials or dump remote error pages.

Read each source's status separately even on a successful CLI exit. Keep
verified evidence if the other source is `blocked` or `unavailable`. A Discogs
Master marked `unverified` is only a candidate when the Release Group could
not be established. Follow the browser fallback in the `metadata` skill for
the affected source before consulting supplements. Never infer an empty
field from failed access, or use a candidate as a verified match.

Recommendations require score 80 for MusicBrainz or 78 for Discogs and an 8-point
margin. Direct identifiers skip ranking, not identity and conflict checks.
MusicBrainz owns core metadata; Discogs supplies confirmed Genre/Style. Partial
dates remain partial. A score alone neither resolves conflicting evidence nor
expands the user's request.

Legacy helper exports remain metadata-only: `buildAlbumMutationPayload` excludes
personal fields, `buildFieldPreview` can illustrate differences, and artist or
option helpers can suggest missing values. Do not execute suggested People & Organizations
updates or option creation. Follow SKILL.md for authorization, current schema,
existing options, template/icon, covers, and direct personal-field CRUD.

For classical releases, use resolver output only for identity/source/date checks;
do not apply its Artist or Genres suggestions or treat those empty fields as gaps.

The resolver does not resolve `Conductors`, `Performers`, or `Works`.
Handle requested changes to these relations against the live related databases;
missing helper output is not a reason to clear them. `Composers` and `Work Type`
are derived rollups, not resolver mutation fields.

For shared entity matching and required creation templates, read
[People & Organizations](people-organizations.md). Keep this library's existing
related-record permission limits.
