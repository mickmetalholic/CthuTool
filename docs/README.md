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
| [AI tooling](ai-tooling.md) | Optional engineering skills, project workflows and ownership. |
| [Issue tracker](agents/issue-tracker.md) | GitHub Issues, acceptance criteria and handoffs. |
| [Domain docs](agents/domain.md) | [Glossary](../GLOSSARY.md) and [architecture decision records](adr/). |
| [OpenSpec handoff](openspec-handoff.md) | One-time audit of historical requirements, regression checks and remaining manual verification. |
| `agent-migration.md` | Safe migration from legacy CthuDesktop data into environment-scoped Agent storage. |
| `agent-deployment-security.md` | Personal-use public-deployment and static Agent-secret boundary. |
| `agent-release.md` | Signed UI-free Agent bundle, publication, and rollback contract. |
| `agent-local-network-access.md` | Browser local-network permission and one-time bridge launch troubleshooting. |
| `browser-auth.md` | Source notes for browser auth profile ownership across backend, Agent, and CLI. |
| `assets/cthutool-logo.png` | Repository logo used by the root README. |

## Related Docs

- `../apps/cli/README.md` documents package-local CLI development and command
  reference details.
- `../apps/backend/README.md` documents backend package startup and simple
  health checks.
- `../codex/plugins/cthu-codex/README.md` documents the repository-managed
  CthuCodex plugin.

## Reading Routes

- User or operator: start with `../apps/docs/`.
- New contributor: start with `../README.md`, then read the package README for
  the area you are changing.
- Agent or browser implementation work: read `agent-migration.md`,
  `agent-deployment-security.md`, `browser-auth.md`, and the relevant package tests.
- CLI implementation work: read [the CLI guide](../apps/cli/README.md) and check
  the [unit](../apps/cli/tests/unit/) and [integration](../apps/cli/tests/integration/) tests.
