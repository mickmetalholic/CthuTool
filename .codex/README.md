# Repository Codex Config Notes

This directory holds low-risk, portable Codex-facing notes for the repository.

## What belongs here

- `README.md` (this file)
- [CthuTool local environment](environments/environment.toml) for the Codex desktop app
- Intentionally shared, portable Codex instructions when they are not generated adapters

## Local Web development

Select **CthuTool** in the project's local environment settings. New worktrees
run `pnpm install --frozen-lockfile`. On an existing checkout run that command
once if dependencies are missing. Install Node.js 26.15.1, pnpm 9.15.4, Go
with automatic toolchain selection and Docker with Compose first.

Use these actions in the Codex toolbar or run the commands from the same
worktree's root. Leave the start terminal open for logs.

| Action | Command | Behavior |
| --- | --- | --- |
| Start Stack | `pnpm dev:stack` | Start PostgreSQL 18, apply migrations and launch the Web and Go watchers. |
| Stop Stack | `pnpm dev:stack:stop` | Stop both watchers and PostgreSQL. Keep the data volume. |
| Restart Stack | `pnpm dev:stack:restart` | Wait for shutdown, then start the stack in the new terminal. |
| Stack Status | `pnpm dev:stack:status` | Show the launcher phase for this worktree. |
| Start Database | `pnpm db:start` | Prepare local settings and start only PostgreSQL without migrations. |
| Stop Database | `pnpm db:down` | Stop PostgreSQL alone and keep the data volume. |

Open http://localhost:3000. Check http://127.0.0.1:8080/health/ready for
database readiness. Both start actions can start Docker Desktop when the
active `desktop-linux` engine is stopped.

Repeated starts report the current phase. **Stop Stack** lets an in-progress
database setup or migration finish before shutdown. It only controls a stack
started with **Start Stack** or **Restart Stack** in this worktree. Use Ctrl+C
for a separate `pnpm dev:web` session. Stop the current stack before switching
worktrees because the default ports are shared.

The launcher creates `apps/api/.env` only when it is missing. Each generated
file has a random password and a separate Compose project name. Keep the file
if you want to reuse the same data volume. Existing settings are preserved.
For an external database use the [API instructions](../apps/api/README.md)
and `pnpm dev:web`. Private [homepage links](../apps/web/HOMEPAGE.md)
must be configured separately in a new checkout.

Follow [AGENTS.md](../AGENTS.md) for new work. Restore optional project skills
using the [AI tooling guide](../docs/ai-tooling.md#optional-matt-pocock-skills).

Repository-authored skills are available directly from `.agents/skills/`.

Normal root dependency installation configures the tracked `.githooks`
directory for commit checks. If package scripts were suppressed, run
`pnpm setup:git-hooks` when those checks are wanted.

## Related ownership

| Path | Role |
| --- | --- |
| `../docs/ai-tooling.md` | Full AI tooling ownership and invocation reference |
| `../cthuagent` | CthuAgent distribution source |

## Explicit Git workflows

Commit and pull-request actions remain explicit workflows.

## Local runtime state (do not commit)

Keep personal Codex runtime state outside the repository (or untracked), for example:

- `auth.json`
- session databases / caches / logs
- personal `config.toml`
