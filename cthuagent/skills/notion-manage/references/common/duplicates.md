# Coverage and duplicate checks

Run `node scripts/check-operation.mjs` from the skill directory. Send one
JSON object per page on stdin with the [required template facts and example](templates.md).
Duplicate checks alone can return an existing match but cannot clear a new page.
Sources are `query`, `views` or `search`. Use verified exact page IDs in
`matches`. Set complete only after proving all required coverage below.

1. Verify the workspace, data source and requested scope. Use the selected
   library's identity fields, aliases, edition or event context. For private
   records compare only authorized local inputs and Notion fields.
2. Prefer a parameterized SQL or filtered rows query. Include alternate keys
   and candidates missing a catalog ID. Exhaust cursors and check for partial
   responses. Respect retry hints. When SQL and rows share an exhausted
   allowance, skip both for the rest of that allowance period.
3. Fall back to a saved view on the same source. Fetch the live view definition,
   including filters, sub-items and hidden groups. Prefer an unfiltered list.
   Otherwise take the union of views only when their effective filters cover
   the entire candidate scope. Include unclassified items and hidden statuses.
   Page each view until no more results remain. Deduplicate by page ID.
   Fetch missing properties or bodies from candidate pages. A missing cursor,
   repeated cursor, permission gap or unexplained count mismatch means partial
   coverage. Do not infer coverage from view names or stale quick filters.
4. Search plus fetch can confirm an existing match. An empty or capped search
   cannot prove absence. Return verified matches with links. A partial query
   must identify its gaps. Never claim a total from partial results.
5. Before creating, reuse a unique verified match unchanged. Clarify ambiguous
   identities. With no match, require complete candidate coverage and a
   successful per-page template check before creation.
   Otherwise hold that item, explain the missing check and continue independent
   items. Never use a quota error as evidence of absence.
6. Deduplicate within a batch and recheck immediately before writing. Record
   confirmed page IDs for later links. After a timeout or interrupted batch,
   inspect prior results and rerun the identity check before any retry.

Examples: Ideas needs both categorized and uncategorized views. Food category
views can omit blank categories. A full Dish page with another cursor needs
another read. For Knowledge Vault include child records and both relation-driven
types. A new work edition, physical unit or flight encounter may legitimately
share a title with another record.
