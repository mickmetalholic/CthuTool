# Keep project workflows independent of user skill management

A fresh worktree needs shared project instructions while a developer's personal
skills follow them across repositories. Keep repository-authored workflows in
Git. The original local lockfile for third-party skills moved to the parent
workspace under [ADR 0005](0005-workspace-skills.md).
Use `chc codex skills` only for the user inventory and its separate
[manifest](../../codex/skills.manifest.json). A project restore must leave that
inventory and CthuCodex alone.

## Consequences

The two installers can use different CLI versions. On Windows the user-scope
backend runs npm's JavaScript entrypoint through Node because a command shim
cannot be launched directly by `execFile`. Preserve argument boundaries and
the explicit global Codex target. See the [backend tests](../../apps/cli/tests/unit/codex-skills-manager.test.ts)
and [real process fixture](../../apps/cli/tests/fixtures/fake-skills-npx.ts).

Restoring a checkout hook to generate skills would make discovery depend on
machine-local tooling again.
