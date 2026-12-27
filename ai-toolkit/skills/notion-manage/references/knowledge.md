# Knowledge

## Target and fields

Database: `https://app.notion.com/p/c81eca90c18a4a0b8cb8bb42098f665f`.
Data source: `collection://94d3d31a-68e8-4966-bd0c-4bddf8e19ee0`.

- `Name`: title. `URL`: source resource URL, exposed as `userDefined:URL` in the
  current connector; it is not the system `url` identifying the Notion page.
- `Category`: multi-select. Reuse existing options.
- `Type(Manual)`: select. Supported creation types: Course, Paper, Resource, Article, Guide, Note.
  Create only these types; live schema discovery does not expand this list.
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
  clarify missing or ambiguous records. Do not create/edit related pages or
  force the Type formula by changing unrelated relationships.
  When changing knowledge hierarchy, verify the intended parent and child
  memberships and avoid self-links or cycles.

URL-less personal notes need no invented source URL. Keep Status Archived distinct from actual removal; clarify ambiguous archive requests.
