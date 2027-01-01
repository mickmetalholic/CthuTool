# Relation and multi-select writes

## Resolve missing links

For queries and existing-only requests, report missing targets without
creating anything. For a requested write, link a unique verified existing
match directly. Ambiguous matches require disambiguation. Never turn an
unresolved match, partial read or quota error into a new page.

Eligible targets include credited people, organizations, book series,
game developers and series, classical works, publications, podcast shows,
food ingredients, aircraft types and airports. Only offer indexed libraries
needed for the requested link. Access, devices, unlisted libraries and
automatic creation of parent notes or containers are excluded. Keep
personal facts private. Do not infer missing links from a rollup.

## Wait for an explicit choice in every library

1. Deduplicate verified missing candidates across the batch by data source
   and stable identity. Respect explicit instructions already covering these
   candidates. Ask only about undecided candidates, including optional links.
   Do not expand the scope to unrelated records.
2. Ask one question with a numbered list of names, target libraries, roles,
   source records and distinguishing evidence. Keep the numbering stable.
   Offer `全部添加` and `都不添加` and accept names or multiple numbers in
   free text. Use the built-in text field if available. Preselect `都不添加`
   only if the UI requires a default.
3. Keep the question pending until the user explicitly answers it. Tool
   acknowledgement (`accepted: true`), a preselected button, silence, timeout,
   or an unrelated instruction such as changing viewing status never counts
   as a choice. Clarify ambiguous names, invalid numbers or conflicting replies.
4. Finish independent work while waiting. If the choice UI is unavailable or
   still unanswered when that work is done, **repeat the same numbered list
   and choices in the chat message itself and pause for the user's reply**.
   Include any saved page link. Do not send a completion report, assume a
   skip, or repeatedly open prompts. Resume the same batch on reply.
5. Before acting on a choice or reporting completion, check the current list
   with the local helper when available. For example, a pending list uses
   `{"kind":"selection","count":19,"submitted":false}`. Only an explicit
   user answer for this list permits `submitted:true` with `choice` set to
   `"all"`, `"none"` or selected one-based numbers (e.g. `[1,4]`). Map unique
   names to their numbers. A block keeps the question open. Apply the same
   checks on hosts without scripts.

Treat each selection as a separate direct request. Read the target guide and
repeat the [duplicate](duplicates.md) and [template checks](templates.md)
with `kind: "create"` for each missing target. Use that target's live templates
and `template_id`. Never inherit the source page's template or exception.
Create prerequisites first and verify each ID and template outcome before linking. Resolve
dependencies once, with cycle detection. Do not recursively create
unselected pages. If explicitly declined or blocked, leave optional links untouched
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
