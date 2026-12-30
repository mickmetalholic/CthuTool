# People & Organizations

Use this library directly for explicit entity queries, creation, updates and
reversible removal. For a credit or relation lookup, keep the originating
library's scope. Use [selection](../common/relations.md) for missing credits. A request to remove a credit only unlinks it.
For a direct removal, check dependencies across all roles before acting.
For public identity, check the person's or organization's official profile,
then the relevant publisher or production credits. Use MusicBrainz Artist
for musical identities and its own URL. Supplement with verified authority
records. Never infer personal tags or bulk-link credits from public sources.

## Schema and identity

- Database: `https://app.notion.com/p/4ad6d45d6ad44151910eb88e498fe780`.
- Data source: `collection://0beb941d-d073-4079-a207-c8126201d1eb`.
- `Name`: title. `Entity Type` is absent in the live schema checked 2026-10-12.
  Do not create or require it; populate/verify it only if a later live schema exposes it.
- `Manual Tag`: multi-select; current options include Musician, Actor/Actress,
  Director, Philosopher, Statesman. Preserve unrelated tags and reuse live options.
- `MusicBrainz Artist`: canonical Artist URL, not Release, Release Group, or Work URL.

Fetch current schema and candidates. Prefer verified stable identity where available,
then reconcile names/aliases, entity type, and credits. Same names are not duplicate
proof; a band, its members, and its label are distinct entities. Ensemble describes
performing groups, while Organization is not automatically a musical group. Missing
MusicBrainz identity is acceptable for non-music entities; do not invent identifiers
or overwrite an existing conflicting URL. Do not add nonexistent IMDb or other fields.

For Hong Kong and Taiwan people, use their verified Traditional Chinese names.
For Korean people, prefer a verified Hanja name when one exists; otherwise use the
verified Korean name. Never invent Hanja by transliterating Hangul or copying an
unverified Chinese translation. These person-specific rules override the shared
original-script default; other scripts/aliases remain useful for duplicate matching.

## Creation must apply a template

The person and band templates share the name `New page`. The third is `Organization`.
Identify them by live ID/icon, not name or list position:

| Intended entity | Template hint | Expected icon |
| --- | --- | --- |
| Individual person, including a musician | `49c5eb54-f5af-4662-856e-eedfce5299a3` | gray `user` |
| Band | `900d4f01-abe0-4cf6-b524-c8d89f89e0a3` | gray `electric-guitar` |
| Organization or institution | `446afcec-eb90-813d-8681-e6070cb15b8b` | gray `friends` |

Choose by actual identity even when the type property is absent. A Musician
tag alone cannot distinguish a band from a person. Clarify ambiguous ensembles.
Apply the organization template explicitly, even when the database icon matches.

Apply the selected template using the [shared workflow](../common/templates.md).

## Shared role relations

Observed reciprocal fields include:

- `Book (Author)` and `Comic Book (Author)`.
- `Movie (Director)`, `Movie (Cast)`; `Drama (Director)`, `Drama (Cast)`, `Drama (Writer)`.
- `Bangumi (Director)`, `Bangumi (Cast)`, `Bangumi (Writer)` target Animation Library.
- `Music Release (Artist)`, `Music Release (Conductor)`, `Music Release (Performer)`.
- `Classical Work (Composer)`.

Verify live targets rather than matching only property names. Prefer the requested
source library's relation field and let Notion maintain the reciprocal link. Do not
replace all memberships, infer every role from one credit, or edit the other end
independently. Preserve unrelated cross-library links, notes, and legacy relations;
this reference does not authorize migration, deduplication/merging of shared entities,
or deletion of related works. Unlinking a person from a work is not deleting the person.

## New people while adding movies or dramas

For movie/drama creation, resolve and deduplicate credited people first. Link verified
existing matches directly, preserving their records. Present only missing people in
one selection request, showing each name, Director/Cast/Writer role as applicable,
and enough work/season context to distinguish identities. Deduplicate a person with
multiple roles or seasons into one candidate. Do not preselect everyone or treat
silence as selection. Clarify ambiguous existing matches rather than creating duplicates.

List the missing candidates with numbers in one question. Offer two clickable
choices, `全部添加` and `都不添加`, and use the tool's built-in free-text input for
selected names or multiple numbers. Do not add a third `Other` option when the tool
already supplies that input. If the UI requires a preselected option, use `都不添加`;
only a submitted answer counts. Without a choice-capable tool, accept the same
answers in text. Resolve ambiguous names or conflicting answers before creation.
Create and link only the selected missing people, using the live Person template
and verifying its icon and any type property present in the live schema. Apply only verified roles supported by live
fields/options; never invent a Writer tag. Unselected people remain uncreated and
unlinked. Finish independent work metadata, template, cover, and existing-person
links while awaiting the selection; do not recreate the movie or drama afterward.

This creation workflow does not authorize automatic backfill of existing drama
credits, nor unrelated person edits or creation in other library workflows.
