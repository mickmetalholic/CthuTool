# Repository Codex Config Notes

This directory holds low-risk, portable Codex-facing notes for the repository.

## What belongs here

- `README.md` (this file)
- Intentionally shared, portable Codex instructions when they are not generated adapters

Follow [AGENTS.md](../AGENTS.md) for new work. Restore optional project skills
using the [AI tooling guide](../docs/ai-tooling.md#optional-matt-pocock-skills).

Generated OpenSpec workflow skills for existing changes live under the shared surface:

```text
.agents/skills/openspec-*
```

These generated Skills are committed. To upgrade them, use the OpenSpec CLI as
documented in `docs/ai-tooling.md`; no checkout setup is required.

Normal root dependency installation configures the tracked `.githooks`
directory for commit checks. If package scripts were suppressed, run
`pnpm setup:git-hooks` when those checks are wanted.

Do not hand-edit generated `openspec-*` skills. Do not recreate a parallel OpenSpec tree under `.codex/skills`.

## Related ownership

| Path | Role |
| --- | --- |
| `../docs/ai-tooling.md` | Full AI tooling ownership and invocation reference |
| `../codex/skills.manifest.json` | `chc codex skills` user-scope GitHub skill lifecycle |
| `../codex/plugins/cthu-codex` | Business plugin (protected; out of AI tooling setup scope) |

## Explicit Git workflows

Commit and pull-request actions remain explicit workflows.

## Local runtime state (do not commit)

Keep personal Codex runtime state outside the repository (or untracked), for example:

- `auth.json`
- session databases / caches / logs
- personal `config.toml`

Use `chc codex skills --json` for a read-only snapshot of the Codex
user-scope skill manifest before committing intentionally tracked Codex config
changes under `codex/`.
