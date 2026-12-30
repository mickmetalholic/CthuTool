# Books

## Metadata sources

Follow the `metadata` skill’s `references/sources.md` for books.
A work-level match cannot supply edition facts. Keep
`Reference` for the matching primary catalog. Report missing primary links or
unsupported languages without silently switching editions.

Template hint (2026-10-09): `8b795339-5733-4839-979a-1d641d564136`.

## Database and fields

Database: `https://app.notion.com/p/3c457831780b46ebbe5a33fffb8f945b`

- Book metadata: `Name`, `Author`, `Genres`, `Series`, `Reference`, page cover.
- Personal records: `Status`, `Finished`, `Score`, `Access`, page notes.
- `Rating` is a formula; update `Score`, never write the formula result.
- `Author` relates to People & Organizations, `Series` to Book Series, and `Access`
  to Book Access. Fetch the relevant related schema when needed.

## Care points

Use the selected edition's published title for `Name`, including the Chinese title
of a Chinese translation. Keep different language editions distinguishable by their
actual titles; do not replace them with a shared original-language work title.

Observed shared icon: gray `book-closed`. Keep `Research & Archive` distinct from `Read`; do not assume a personal score scale.

- Follow [cover handling](../metadata/covers.md), matching the work and identified edition.

- Different titles, translations, or editions can describe the same work;
  identical titles can describe different works. Do not automatically merge
  editions or invent a permanent work-versus-edition policy for the user.
- Reuse matching authors, series, and access channels. Consult [Book Series](book-series.md)
  for a requested series association. Offer verified missing authors and series
  through [selection](../common/relations.md). Book Access is existing-only.
  People & Organizations is shared with other libraries; preserve unrelated information.

Default new books to `Want to Read` unless requested otherwise. Delete only requested book records, not related people, series, or access channels.
