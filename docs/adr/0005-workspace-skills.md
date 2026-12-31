# Manage shared engineering skills at the workspace root

This supersedes the checkout-level third-party lockfile in
[ADR 0004](0004-skill-installation-scopes.md). One workspace can coordinate
several repositories. Restoring the same skills under each repository would
duplicate maintenance and allow their versions to drift.

The workspace owns the shared skill lock and installation. Standalone users
can follow [AGENTS.md](../../AGENTS.md) without installing anything extra.
Keep repository-authored workflows in Git and leave personal skill management,
the business plugin and commit hooks independent.
