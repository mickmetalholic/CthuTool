# Classical Work

Database: `https://app.notion.com/p/e3035d2b0e1b4d42aba6c0de3eae1f54`.
Manage a composition directly only when requested. For a Music Release
lookup, match existing works only. For a requested missing link, offer
[selection](../common/relations.md) before creating a work separately. Use the metadata skill's classical work
sources. On creation or a requested composer edit, match the exact existing
composer and preserve other credits. Use the same selection for missing composers. Removing a work must preserve composers and releases.

Refetch the schema before relying on these hints.
Classical Work (`collection://97d2982c-2812-48ef-ab37-e919a80a5e4f`) currently has:

- `Name`: title; `Composer`: People & Organizations relation; `IMSLP`: URL.
- `Period` and `Work Type`: selects; observed options are Classical and
  Symphony/Overture respectively. Reuse live values rather than inventing options.
- `Music Releases`: reciprocal relation to Music Release's `Works`.

`Catalogue No.` and `Legacy Album` are no longer present. Match existing works by
composer, title, and verified IMSLP work page, retaining meaningful catalogue
prefixes/numbers found in titles or source evidence. A bare number, generic title,
composer page, or download link alone does not identify a work. Clarify ambiguous
work/movement/arrangement matches rather than changing a related record to fit.

Write requested recording links on Music Release's `Works`. Notion maintains the
reciprocal relation. Do not independently replace `Music Releases` or remove other
recordings. Work Type here is a select; the same name on Music Release is a read-only
rollup, as is Composers. Never copy work metadata into release fields or confuse a
work's composition date with a recording's first release date.

The observed Classical Work template `905d452c-5c04-4d14-b715-dac616e1de75` has a
blank body and 🎼 icon. It is not the Music Release template and must not be applied
to release pages. Discovering this template does not authorize creating works.

For shared entity matching and required creation templates, read
[People & Organizations](people-organizations.md). Keep this library's existing
related-record permission limits.
