# Keep project workflows independent of user skill management

The `chc codex` commands and user manifest described below have been retired.
See [AI tooling](../ai-tooling.md) for the current separation between
repository workflows, shared workspace skills and CthuAgent distribution.

## Historical decision

A fresh worktree needs shared project instructions while a developer's personal
skills follow them across repositories. Keep repository-authored workflows in
Git. The original local lockfile for third-party skills moved to the parent
workspace under [ADR 0005](0005-workspace-skills.md).
Use `chc codex skills` only for the user inventory and its separate
[manifest](https://github.com/mickmetalholic/CthuTool/blob/ee76f6f58d6857ff179984cf8705da7e7d50af19/codex/skills.manifest.json). A project restore must leave that
inventory and CthuCodex alone.

## Consequences

The two installers can use different CLI versions. On Windows the user-scope
backend runs npm's JavaScript entrypoint through Node because a command shim
cannot be launched directly by `execFile`. Preserve argument boundaries and
the explicit global Codex target. See the [backend tests](https://github.com/mickmetalholic/CthuTool/blob/ee76f6f58d6857ff179984cf8705da7e7d50af19/apps/cli/tests/unit/codex-skills-manager.test.ts)
and [real process fixture](https://github.com/mickmetalholic/CthuTool/blob/ee76f6f58d6857ff179984cf8705da7e7d50af19/apps/cli/tests/fixtures/fake-skills-npx.ts).

Restoring a checkout hook to generate skills would make discovery depend on
machine-local tooling again.
