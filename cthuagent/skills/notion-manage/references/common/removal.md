# Reversible removal and dependency checks

Local check input example:
`{"kind":"remove","complete":true,"dependents":["a"],"confirmed":false}`.
Use distinct dependent page IDs. Confirmation covers only an unchanged
dependency preview. Reset it if the targets or impact changed.

Distinguish unlink, status change and moving a page to trash. Resolve exact
page IDs in the intended library. Never delete a database, empty trash or
cascade. A request to remove a credit or ingredient only changes membership.

1. Inspect live relations and incoming references, including one-way links
   from known libraries. Follow pagination and [coverage checks](duplicates.md).
   Include children, containers, reciprocal roles and effects on formulas
   and rollups. Backlinks alone cannot prove a lack of database relations.
2. Group affected records by library and property. Count distinct pages,
   list affected roles and give representative links. Explain consequences
   such as a lost Podcast classification, composer rollup or airport link.
   Distinguish unknown impact from zero. Hold affected removals if a required
   dependency check is incomplete. Continue independent checks.
3. For dependencies, present the impact and require explicit confirmation
   covering those exact targets and consequences before trashing. Reuse an
   existing confirmation for the same unchanged preview. For containers,
   resolve dependent items' destinations first. Never silently reassign,
   detach or delete dependents. Follow stricter host confirmation rules.
4. Recheck target IDs and dependencies before the write. If they changed,
   refresh the preview. Trash only the approved pages. Verify the result
   and remaining related records. Report confirmed, blocked and uncertain
   items separately with links. Do not retry an uncertain deletion blindly.
