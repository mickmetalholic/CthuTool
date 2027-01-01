# Remember the main checkout after a verified source switch

A linked worktree can disappear, and a user running the managed CLI may be
outside any Git repository. Keep one [local anchor](../../GLOSSARY.md#cli)
and discover worktrees from Git on demand. A successful local selection records
its owning main checkout, including when the requested checkout is already active.
Separate registration would let the saved preference drift from the installed CLI.

## Consequences

`chc config set chc.source remote` provisions a missing checkout and reuses a valid one.
Fetching updates remains an explicit `chc update` operation. A failed
validation, relink or target check must leave the previous anchor intact.
Saving the anchor and relinking through npm cannot form one atomic transaction.
See the [source tests](../../apps/cli/tests/unit/cli-source-manager.test.ts).
