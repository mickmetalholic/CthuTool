# Knowledge

## Target and fields

Database: `https://app.notion.com/p/c81eca90c18a4a0b8cb8bb42098f665f`.
Data source: `collection://94d3d31a-68e8-4966-bd0c-4bddf8e19ee0`.

- `Name`: title. `URL`: source resource URL, exposed as `userDefined:URL` in the
  current connector; it is not the system `url` identifying the Notion page.
- `Category`: multi-select. Reuse existing options.
- `Type(Manual)` is a select for ordinary Course, Paper, Resource, Article,
  Guide and Note records. The two relation-driven cases below take precedence.
- `Status`: Backlog, Ready, Learning, Ongoing, Archived. Use live options.
- Relations to existing records:
  - `Source Platform` → App Vault, `collection://e9c868d0-3310-4a06-bfc7-3035131f285a`.
  - `Publication` → Magazine Library, `collection://d399cc73-b65c-4fcd-88cb-9f4d7ee44263`.
  - `Podcast Show` → Podcast Library, `collection://28e87621-0acb-4670-aacd-2e2e662195d7`.
  - `Parent` and `Sub-items` → Knowledge Vault itself.
- `Last Reviewed` (date) and `Review Stage` (number) belong to review tracking.
  Preserve them except for an explicitly requested review-related change.
- `Type`, `Needs Review`, and `Next Review` are read-only formulas.
  `Remembered`, `Partially Recalled`, and `Forgotten` are review buttons.
  Use the dedicated `notion-review-notes` skill for the recall workflow.

## Relation-driven types

Local check for these two cases:
`{"kind":"knowledge","manual":null,"show":true,"publication":false}`.
Use verified parent presence. Only use null for a verified empty manual type.

Inspect the live `Type` formula. It checks Podcast Show first, Publication
second and falls back to Type(Manual). The ordinary Articles and Resources
views filter the manual field, so filling it would cause double listing.

| Requested entry | Required association | Expected Type | Gray icon |
| --- | --- | --- | --- |
| Magazine article | `Publication` → [Magazine Library](magazines.md) | Magazine Article | news |
| Podcast episode | `Podcast Show` → [Podcast Library](podcasts.md) | Podcast | radio |

On creation, use exactly one verified parent relation and leave
`Type(Manual)` unset. Keep the individual article or episode URL. Never
use an issue as a publication or a show URL as an episode URL. Deduplicate
by canonical item URL plus parent, title and issue or episode context.
Do not create an unlinked fallback entry when parent resolution fails.

Use a matching dedicated template only if it preserves the empty manual
type and the intended relation. When the live list contains only ordinary
templates, explicitly create without a template and apply the verified
icon above. Report the exception. Never apply Article or Resource defaults.
Refetch the manual field, parent relation, derived Type and icon. Keep a
pending formula result unverified until it settles. Do not retry creation.

On edits, preserve unrelated fields and icons. If the other parent field
or a manual type is populated, flag the conflict before reclassification.
Do not clear a manual type, unlink a parent or change a type as a side
effect. For explicit conversions show the changes and verify the resulting
classification, including what will happen when removing the last parent.

## Ordinary templates

Templates share the name New page: distinguish them by Type(Manual) defaults.
Observed gray icons: Course/movie-clapboard-play, Paper/document, Resource/package,
Article/clipping, Guide/drafts, Note/compose. All observed bodies are blank with
Backlog status. Recheck these live, not by order.

Template hints verified on 2026-12-20; refetch Type(Manual) defaults before selection:

| Type(Manual) | Template ID |
| --- | --- |
| Course | `3e63c9d3-88f6-42bd-84c9-2a6bd49c7b24` |
| Paper | `50b7314f-6365-48a9-a2c7-9c5bf757f648` |
| Resource | `3aeafcec-eb90-8058-b27b-c8c84961517c` |
| Article | `2f9afcec-eb90-80f8-869d-f2edf148e717` |
| Guide | `369afcec-eb90-80b8-9746-c10d4576cf25` |
| Note | `402afcec-eb90-8040-8cd5-ec0b36c21b99` |

## Essential safeguards

- Keep the original resource as the primary source. The only additional
  lookup supported here is GitHub for GitHub resources. Read the canonical
  repository, release or file via the available GitHub connection, public API
  or page. If retrieval fails, inspect that same resource in the browser.
  Verify owner, repository, upstream vs fork, tag or commit, path and fragment.
  Preserve pinned links. Never substitute the latest release or repository
  root for a versioned target. Use only public evidence for public searches.
  Keep private repository lookups within the authorized connection.

- Preserve resource scope: a course versus a lesson, paper versus revision, article
  versus collection, and repository versus release are not
  interchangeable. Normalize only non-identifying tracking parameters; retain
  meaningful queries/fragments and version identifiers. Same titles or broad source
  URLs alone do not prove duplication. Clarify conflicting matches before writing.
- Respect supplied Category and Type(Manual). Use evidence for delegated
  classification and clarify ambiguous choices. Resolve Source Platform to
  the verified source app or platform when requested. Category additions/removals
  preserve other memberships; replacement requires that intent. Do not change
  taxonomy, schema, formulas, or views.
- Learning status comes from the user or the creation template, not inferred progress.
  Metadata collection must not generate personal insights or source summaries in the
  body. When explicitly asked to summarize or edit notes, use the requested scope,
  cite sources, distinguish source material from personal notes, and disclose missing
  access; never claim to have read inaccessible articles, videos, or transcripts.
- Resolve requested Source Platform, Publication, Podcast Show, Parent, or
  Sub-items links to verified existing pages. Preserve unrelated members and
  clarify ambiguous records. Offer missing shows, publications or platforms
  via [selection](../common/relations.md). Keep hierarchy targets existing-only.
  Do not change unrelated links to force the Type formula.
  When changing knowledge hierarchy, verify the intended parent and child
  memberships and avoid self-links or cycles.

URL-less personal notes need no invented source URL. Keep Status Archived distinct from actual removal; clarify ambiguous archive requests.
