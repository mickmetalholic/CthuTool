# Relation and multi-select writes

## Resolve missing links

For queries and existing-only requests, report missing targets without
creating anything. For a requested write, link a unique verified existing
match directly. Ambiguous matches require disambiguation. Never turn an
unresolved match, partial read or quota error into a new page.

Group verified missing candidates across the batch by data source plus
stable identity. Show one numbered list with target library, role, source
record and distinguishing evidence. Offer add all, selected numbers or
names, and skip. If the UI already accepts free text, show only add all
and skip as buttons. Default to skip. Silence never selects a candidate.
Honor explicit prior choices without asking again. Do not expand the batch
to all people, releases, episodes, ingredients or supported platforms.

Eligible targets include credited people, organizations, book series,
game developers and series, classical works, publications, podcast shows,
food ingredients, aircraft types and airports. Only offer indexed libraries
needed for the requested link. Access, devices, unlisted libraries and
automatic creation of parent notes or containers are excluded. Keep
personal facts private. Do not infer missing links from a rollup.

Treat each selection as a separate direct request. Read the target guide,
run [duplicate checks](duplicates.md) again and apply [its template](templates.md).
Create prerequisites first and verify each ID before linking. Resolve
dependencies once, with cycle detection. Do not recursively create
unselected pages. If skipped or blocked, leave optional links untouched
and hold records requiring that parent. Complete independent items.
Record successful page IDs and pending links for recovery. Never recreate
a successful page or undo another user's edits after a partial failure.

## Write memberships

Local check input example:
`{"kind":"membership","complete":true,"before":["a"],"current":["a"],"requested":["b"],"mode":"add"}`.
Use stable IDs in both complete snapshots. Modes are add, remove and
replace. Only send `"explicit":true` for a requested replacement.

1. Resolve exact target IDs and the owning property. Validate the live target
   data source, allowed cardinality and any inverse field. Keep separate roles
   distinct. Clarify single-value conflicts and ambiguous names. Never write a
   rollup or update both sides of a reciprocal relation independently.
2. Read the complete current membership. Check pagination, truncation and
   inaccessible entries. If needed, page the property through a supported
   value reader or reconstruct it through a verified complete inverse query.
   Schema metadata alone says nothing about membership. **Block a whole-set
   write on incomplete membership**, even if the requested addition is clear.
3. Compute by page ID or exact option identity. Add means union. Remove means
   subtract only named members. Replace or clear requires explicit intent.
   Preserve unrelated members and order. Skip an unchanged set. Reject self
   or descendant links in hierarchies. Never treat an unresolved ID as empty.
4. Refetch just before writing. If membership changed, discard the stale plan
   and recompute from a complete fresh read. Pause on conflicting intent.
   Prefer a supported targeted mutation. For replacement-only tools send the
   complete computed array once. Respect limits and never split a full-set
   replacement into batches that would overwrite one another.
5. Verify the entire resulting set, retained members, applicable inverse links
   and affected derived fields. Inspect uncertain writes before retrying.
   Report a discrepancy without overwriting a concurrent edit to fix it.
