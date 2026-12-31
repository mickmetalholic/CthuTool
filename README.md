# CthuTool

<p align="center">
  <img src="docs/assets/cthutool-logo.png" alt="CthuTool logo" width="560" />
</p>

CthuTool is a homelab-oriented Turborepo monorepo with Go and Web services,
CLI tooling, and CthuAgent for AI hosts.

For the [Go API](apps/api/README.md) and [Web console](apps/web/README.md), use Go 1.27.5, Node 26.15.1 and pnpm 9.15.4. Run `pnpm install --frozen-lockfile` and `pnpm dev:web`, then open http://localhost:3000. Vite refreshes the UI and Air restarts Go after edits. See the [Shadowsnexus guide](apps/web/HOMEPAGE.md) to import service links and configure monitoring.

For PostgreSQL, copy `apps/api/.env.example` to `apps/api/.env` once, choose a local password, then run `pnpm db:up` and `pnpm db:migrate`. See [local database setup](apps/api/README.md#local-development) and the [roadmap](docs/roadmap/README.md).

For user-facing deployment, installation, module usage, operations, and architecture docs, start with the docs site in `apps/docs/`:

```bash
pnpm --filter @cthutool/docs dev
```

## Prerequisites

- **Node.js** 26.x, version 26.4 or later (see `engines` and `volta` in root `package.json`).
- **pnpm** 9.15.4 (see `packageManager` in root `package.json`). Recommended:

  ```bash
  npm install --global pnpm@9.15.4
  ```
- **Bun** for CLI build and tests (`apps/cli` uses `bun build` and `bun test`).

## Install

From the repository root:

```bash
pnpm install
```

## Development workflow

Describe the outcome in your own words. Include a failing command or example
when you have one. Keep each worktree focused on one task. Codex follows
[AGENTS.md](AGENTS.md) even without optional skills.

| Example request | What to expect |
| --- | --- |
| “Fix this failure in `chc source use`. Here is the error.” | Reproduce the failure, isolate the cause, add a regression test and verify the fix. |
| “Add a usage example to `chc source status --help`.” | Make the change directly and check the help output. |
| “Help me design a new CLI module. Plan only.” | Clarify the behavior, review module boundaries and propose a testable first step. |
| “Split this feature into issues. Keep them as drafts.” | Check for existing [issues](docs/agents/issue-tracker.md), then outline independently testable outcomes, acceptance criteria and blockers. |
| “Review my changes against `main`.” | Report defects, risks and missing tests. |
| “Commit this fix and push the current branch.” | Check the branch, review the diff, run relevant checks and publish only the requested work. |

For work that spans sessions, keep acceptance criteria in the issue. Use the
[glossary](GLOSSARY.md) for shared terms. When a decision is costly to reverse
and its rationale is easy to miss, record it with the [ADR template](docs/adr/template.md).
For example, [ADR 0002](docs/adr/0002-cli-source-selection.md) explains why the
CLI remembers the main checkout. The [source manager tests](apps/cli/tests/unit/cli-source-manager.test.ts)
verify that a failed switch preserves the previous selection.

### Verify and hand off

1. Update the affected tests, contracts and user docs alongside the code.
   Run the package checks first, such as `pnpm --filter @cthutool/docs validate`
   for docs changes.
2. Review the diff and keep unrelated changes out of the commit. In the PR,
   summarize what changed, what you verified and any pending manual checks.
   Use `Refs #123` for related work or `Closes #123` when all acceptance
   criteria are met.

Run the full workspace checks from the repository root when a change spans
packages or affects shared tooling.

```bash
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run build
```

### Optional agent skills

After [restoring the optional Matt Pocock skills](docs/ai-tooling.md#optional-matt-pocock-skills)
in a worktree, Codex can select a matching skill or you can name it directly.

| Invocation | Skills |
| --- | --- |
| Codex can choose based on the task | `$diagnosing-bugs`, `$tdd`, `$code-review`, `$codebase-design`, `$domain-modeling`, `$grilling` |
| Request explicitly for design and planning | `$grill-with-docs` to refine a design, `$to-spec` to capture an agreed outcome, `$to-tickets` to split the work |
| Request explicitly for maintenance | `$improve-codebase-architecture` for an architecture review, `$setup-matt-pocock-skills` to reconfigure the project |

For example, ask “`$to-tickets` Split this plan into draft issues.” Agents
keep drafts local until you authorize publication. Specify whether you want
a commit, push or pull request when the work is ready.

## Personal CLI Install

Target machines only need `git`, Node.js 26.x (26.4 or later), and `npm` to install or update
the global `chc` CLI. Windows installation additionally uses Windows
PowerShell 5.1 or PowerShell 7. The installers use the committed
`apps/cli/dist/index.js` bundle and do not run `pnpm` or `bun` on the target
machine.

On macOS or Linux:

```bash
curl -fsSL https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.sh | bash
chc --help
```

On Windows from PowerShell:

```powershell
irm https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.ps1 | iex
chc --help
```

The Bash installer enables persistent zsh completion when the login shell is
zsh. The PowerShell installer enables persistent PowerShell completion. Set
`CHC_INSTALL_COMPLETION=none` to skip profile changes.

Public raw installer execution runs in remote mode. It clones or updates
`https://github.com/mickmetalholic/CthuTool.git` into
`~/.cthutool/source/CthuTool`, verifies the committed CLI bundle, and runs
`npm install -g --ignore-scripts` for the root package that exposes `chc`.

For local checkout development, run the installer from the checkout:

```bash
scripts/install-chc.sh
pnpm --filter @cthutool/cli dev
chc --help
```

```powershell
.\scripts\install-chc.ps1
pnpm --filter @cthutool/cli dev
chc --help
```

Local script execution runs in local mode by default. It installs global `chc`
from the repository containing the installer, so the command follows that
checkout while the `dev` script rebuilds `apps/cli/dist/index.js`.

To restore global `chc` to the managed checkout after local development:

```bash
CHC_INSTALL_MODE=remote scripts/install-chc.sh
```

```powershell
$env:CHC_INSTALL_MODE = "remote"
.\scripts\install-chc.ps1
Remove-Item Env:CHC_INSTALL_MODE
```

Use environment variables to install a different source or version:

```bash
curl -fsSL https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.sh | CHC_REF=v0.1.0 bash
CHC_INSTALL_MODE=remote CHC_REF=v0.1.0 scripts/install-chc.sh
CHC_INSTALL_MODE=remote CHC_REPO_URL=https://github.com/mickmetalholic/CthuTool.git CHC_INSTALL_DIR="$HOME/.cthutool/source/CthuTool" scripts/install-chc.sh
CHC_INSTALL_COMPLETION=none scripts/install-chc.sh
```

```powershell
$env:CHC_INSTALL_MODE = "remote"
$env:CHC_REF = "v0.1.0"
.\scripts\install-chc.ps1
Remove-Item Env:CHC_INSTALL_MODE, Env:CHC_REF
```

`CHC_INSTALL_MODE` accepts `auto`, `local`, or `remote`. In `auto` mode, which
is the default, raw stdin/expression execution selects `remote` and local file
execution selects `local`. Repository, ref, and install-dir overrides apply to
`remote` mode. The Bash installer accepts `auto`, `zsh`, or `none` for
`CHC_INSTALL_COMPLETION`. The PowerShell installer also accepts `powershell`
and selects it when set to `auto`.

After the first install, update from the CLI:

```bash
chc --version
chc config get chc.source
chc update --check
chc update
chc update --ref v0.1.0
```

Use `chc --version` or `chc --version --json` for the lightweight CLI version-only check.
CHC and CthuAgent have independent release versions. `chc config get chc.source`
includes that version together with the detected installation mode and source
checkout diagnostics. `chc update --check` and `chc update`
follow the checkout that provides the running command, using its existing
origin and checked-out branch, exact tag, or commit. A safe update reports the
planned commit, validates the committed bundle before checkout, and skips the
global reinstall when already current.

When `chc config get chc.source` reports `mode: local`, the command follows that
development checkout. Default update/check commands fetch its remote and a safe
update fast-forwards that checkout without changing the separate managed
checkout or reinstalling the global command. Unrelated untracked local files
remain; tracked edits, a diverged branch, an invalid bundle, or an untracked
file that Git would overwrite block the update. After editing CLI source
locally, refresh `apps/cli/dist/index.js` with
`pnpm --filter @cthutool/cli dev`. Use either installer with
`CHC_INSTALL_MODE=remote` to switch back to managed mode. Advanced callers can
select another source with `--install-dir`, `--repo`, and `--ref`; a successful
apply relinks the global command to that directory. Update checks are explicit;
the CLI does not run a periodic background checker.

The older `chc status` and `chc source` forms remain callable for compatibility.
Use `chc config get chc.source` to inspect the runtime and `chc update` to update it.

Switch between an existing local checkout, its Git worktrees, and the managed
remote checkout without updating Git state:

```bash
chc config get chc.source
chc config set chc.source local
chc config set chc.source .
chc config set chc.source worktree:<id>
chc config set chc.source remote
chc update
```

`chc config get chc.source` reports every candidate, marks the active source, and gives
detailed installation diagnostics. For explicit installation overrides, the legacy `chc status` command remains available. `source list` remains a hidden inventory-only
compatibility alias. Source switching validates the committed CLI bundle and relinks
the global npm package, but it does not build, fetch, check out, or require a
clean development worktree. Successful `chc config set chc.source .`, `set chc.source <path>`, or
`set chc.source worktree:<id>` automatically remembers the owning main checkout, including
when already active. Selecting `remote` keeps that anchor for `chc config set chc.source local`;
failed switches preserve the previous record. `status` is read-only.
If the managed checkout is absent, selecting `remote` creates it through the
safe managed install flow. An
existing valid remote is only relinked; update it separately with `chc update`. An existing invalid managed path is never overwritten automatically,
so repair or move it before retrying. Switch away before removing an active
worktree; if `chc` can no longer start after its linked worktree was removed,
rerun the public Bash or PowerShell remote installer above.

Discover command groups and bundled scripts directly from the CLI:

```bash
chc config
chc config list
chc doctor
chc config list completion
chc scripts
chc scripts list
chc scripts run convert-to-cbz --input ./samples
```

`chc config` opens the interactive configuration menu. `chc config list` shows
all settings, and `chc config set <key> [value]` updates a setting. Shell
completion uses `completion.powershell` on Windows and `completion.zsh` on other platforms.
`chc doctor` checks CHC, configuration, connection health, Toolkit plugin
versions, updates, Dotfiles and shell profiles without applying repairs.
`chc scripts` shows `list`, `run`, and an
`AVAILABLE SCRIPTS` catalog. Existing `chc scripts <id>` and
`chc scripts --script <id>` forms remain supported as shorthand for
`chc scripts run <id>`.

For full install, update, uninstall, and command usage docs, use the docs site
under `apps/docs/src/content/docs/client/cli.md` and
`apps/docs/src/content/docs/modules/cli.md`.

When changing CLI source, refresh and commit the runtime bundle in the same
change. The pre-commit hook automatically runs this refresh and stages
`apps/cli/dist/index.js` when staged CLI bundle inputs change, but the commands
remain useful for explicit verification:

```bash
pnpm --filter @cthutool/cli build
pnpm run check:cli-dist
```

## Common commands

| Command | Description |
| --- | --- |
| `pnpm run build` | Runs `turbo run build` across workspace members. |
| `pnpm run check:cli-dist` | Verifies the committed CLI bundle matches source. |
| `pnpm run lint` | Runs package lint checks via Turborepo. |
| `pnpm run lint:fix` | Runs `biome check --write .` at repo root. |
| `pnpm run typecheck` | Runs `turbo run typecheck` across workspace members. |
| `pnpm run test` | Runs the root Vitest suite, then workspace tests via Turborepo. |

## Layout

- **`apps/`** — application packages (`apps/*` are matched by `pnpm-workspace.yaml`), including API, Web, CLI, and docs apps.
- **`packages/`** — libraries and tooling packages (`packages/*`), including shared protocol and package tooling.
- **Package names** — use the `@cthutool/*` scope (see **Naming** below).

### Naming and directories

- Put apps under `apps/<name>/` with a `package.json` named `@cthutool/<name>` (or your chosen suffix under the scope).
- Put libraries under `packages/<name>/` with `name`: `@cthutool/<name>`.
- Ensure `pnpm-workspace.yaml` globs (`apps/*`, `packages/*`) cover new folders; you do **not** need to duplicate root scripts — `pnpm run build` / `pnpm run test` already orchestrate the whole workspace via Turborepo.

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs:

- Commitlint (on `pull_request` and `push`)
- `pnpm run lint` (Biome)
- `pnpm run typecheck` (Turborepo)
- `pnpm run test` (with `SKIP_ROOT_WORKSPACE_CHECK=true`)
- `pnpm run build` and `pnpm run test:cov`

The workflow triggers on `push` to `main` and on `pull_request`, so Biome and commit message gates stay consistent between local and CI.

## Biome quality gates

### Editor gate (Cursor / VS Code)

- Repository default settings are in `.vscode/settings.json`.
- Diagnostics are enabled while typing (onType via Biome language service).
- Format on save is enabled and defaults to Biome.

### Pre-commit gate

- [The pre-commit hook](.githooks/pre-commit) refreshes the CLI bundle when
  its inputs change, then runs Biome through `lint-staged` on matching staged
  files under `apps/` and `packages/`. A failed check blocks the commit.
- If you installed dependencies with `pnpm install --ignore-scripts`, use
  `pnpm setup:git-hooks` to enable the repository hooks.

### Commitlint boundary

- Commitlint validates commit message format.
- Biome validates source formatting and lint rules.
- The two gates run independently to avoid responsibility overlap.

## More documentation

- User and operator docs site: `apps/docs/` (`pnpm --filter @cthutool/docs dev`).
- Homelab deployment and operations: `apps/docs/src/content/docs/deployment/` and `apps/docs/src/content/docs/operations/`.
- Client installation: `apps/docs/src/content/docs/client/`.
- Module usage: `apps/docs/src/content/docs/modules/`.
- Architecture: `apps/docs/src/content/docs/architecture/`.
- Documentation source boundaries: `docs/README.md`.
- Package-local development notes live in package `README.md` files such as `apps/cli/README.md` and `apps/api/README.md`.
- [Development workflow](#development-workflow) and [AI tooling](docs/ai-tooling.md).
- [Historical requirements and verification checklist](docs/openspec-handoff.md).
