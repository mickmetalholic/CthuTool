# CthuTool Docs

This directory contains engineering decisions, cross-package notes and shared assets.
The primary user-facing documentation lives in `../apps/docs/`.

Keep development commands in the nearest package `README.md`. Follow
[AGENTS.md](../AGENTS.md) for new work. See [the handoff](openspec-handoff.md) for historical requirements.

The browsable documentation site lives in `../apps/docs/` and provides the
user-facing deployment, installation, module usage, operations, architecture,
and reference reading paths.

## Map

| Document | Purpose |
| --- | --- |
| `../README.md` | Repository entry point: prerequisites, common commands, workspace layout, and documentation routing. |
| `../apps/docs/` | Astro Starlight documentation site for users, operators and architecture readers. |
| [AI tooling](ai-tooling.md) | Repository workflows and workspace integration. |
| [Issue tracker](agents/issue-tracker.md) | GitHub Issues, acceptance criteria and handoffs. |
| [Domain docs](agents/domain.md) | [Glossary](../GLOSSARY.md) and [architecture decision records](adr/). |
| [Web and API roadmap](roadmap/README.md) | Planned console rebuild, prerequisites, architecture decisions and future work. |
| [OpenSpec handoff](openspec-handoff.md) | One-time audit of historical requirements, regression checks and remaining manual verification. |
| `assets/cthutool-logo.png` | Repository logo used by the root README. |

## Related Docs

- `../apps/cli/README.md` documents package-local CLI development and command
  reference details.
- `../apps/api/README.md` documents Go startup, migrations and health checks.
- `../apps/web/README.md` documents the console and browser tests.
- `../cthuagent/README.md` documents CthuAgent distribution.

The [historical handoff](openspec-handoff.md) records the main branch snapshot.
For the later CthuAgent requirements and in-progress changes on the feature
branch, use `git ls-tree -r --name-only c9b8b6a -- openspec/` and
`git show c9b8b6a:openspec/<path>`.

## Reading Routes

- User or operator: start with `../apps/docs/`.
- New contributor: start with `../README.md`, then read the package README for
  the area you are changing.
- CLI implementation work: read [the CLI guide](../apps/cli/README.md) and check
  the [unit](../apps/cli/tests/unit/) and [integration](../apps/cli/tests/integration/) tests.
