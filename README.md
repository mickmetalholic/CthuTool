# CthuTool

<p align="center">
  <img src="docs/assets/cthutool-logo.png" alt="CthuTool logo" width="560" />
</p>

CthuTool is a homelab-oriented Turborepo monorepo with backend/Web services, a
tray-owned local Agent, CLI tooling, browser automation support, and Codex-facing
assets.

For user-facing deployment, installation, module usage, operations, and architecture docs, start with the docs site in `apps/docs/`:

```bash
pnpm --filter @cthutool/docs dev
```

## Prerequisites

- **Node.js** 24.x (see `engines` and `volta` in root `package.json`).
- **pnpm** 9.15.4 (see `packageManager` in root `package.json`). Recommended:

  ```bash
  corepack enable
  corepack prepare pnpm@9.15.4 --activate
  ```
- **Bun** for CLI build and tests (`apps/cli` uses `bun build` and `bun test`).

## Install

From the repository root:

```bash
pnpm install
```

After installing dependencies, use the root commands as the canonical check
surface for the root-managed workspace:

```bash
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run build
```

## Personal CLI Install

Target machines only need `git`, Node.js 24.x, and `npm` to install or update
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
chc source status
chc source update --check
chc source update
chc source update --ref v0.1.0
```

Use `chc --version` for the lightweight version-only check. `chc source status`
includes that version together with the detected installation mode and source
checkout diagnostics. `chc source update --check` and `chc source update`
follow the checkout that provides the running command, using its existing
origin and checked-out branch, exact tag, or commit. A safe update reports the
planned commit, validates the committed bundle before checkout, and skips the
global reinstall when already current.

When `chc source status` reports `mode: local`, the command follows that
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

The older `chc status` and `chc update` forms remain accepted as undiscoverable
compatibility aliases during migration; new scripts and documentation should use
the `chc source` forms.

Switch between an existing local checkout, its Git worktrees, and the managed
remote checkout without updating Git state:

```bash
chc source list
chc source status
chc source use local
chc source use .
chc source use worktree:<id>
chc source use remote
chc source update
```

`source list` reports every candidate and marks the active source; `source
status` gives detailed diagnostics for the active or explicitly selected
installation. Source switching validates the committed CLI bundle and relinks
the global npm package, but it does not build, fetch, check out, or require a
clean development worktree. Successful `chc source use .`, `use <path>`, or
`use worktree:<id>` automatically remembers the owning main checkout, including
when already active. Selecting `remote` keeps that anchor for `use local`;
failed switches preserve the previous record. `list` and `status` are read-only.
If the managed checkout is absent, selecting `remote` creates it through the
safe managed install flow. An
existing valid remote is only relinked; update it separately with `chc source
update`. An existing invalid managed path is never overwritten automatically,
so repair or move it before retrying. Switch away before removing an active
worktree; if `chc` can no longer start after its linked worktree was removed,
rerun the public Bash or PowerShell remote installer above.

Discover command groups and bundled scripts directly from the CLI:

```bash
chc completion
chc scripts
chc scripts list
chc scripts run convert-to-cbz --input ./samples
```

`chc completion` lists the `powershell`, `zsh`, `enable`, `disable`, and
`status` operations. `chc scripts` shows `list`, `run`, and an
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
| `pnpm run lint` | Runs `biome check .` at repo root. |
| `pnpm run lint:fix` | Runs `biome check --write .` at repo root. |
| `pnpm run typecheck` | Runs `turbo run typecheck` across workspace members. |
| `pnpm run test` | Runs root Jest tests plus workspace tests via Turborepo. |

## Layout

- **`apps/`** — application packages (`apps/*` are matched by `pnpm-workspace.yaml`), including backend, Web, Agent, native tray, CLI, and docs apps.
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

The workflow triggers on `push` to `main` and on `pull_request`, so Biome and commit message gates stay consistent between local and CI.

## Biome quality gates

### Editor gate (Cursor / VS Code)

- Repository default settings are in `.vscode/settings.json`.
- Diagnostics are enabled while typing (onType via Biome language service).
- Format on save is enabled and defaults to Biome.

### Pre-commit gate

- `.husky/pre-commit` only checks staged files under `apps/` and `packages/`.
- The hook blocks commit on failure and prints a direct fix command.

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
- Package-local development notes live in package `README.md` files such as `apps/cli/README.md` and `apps/backend/README.md`.
- [Development workflow](AGENTS.md) and [optional engineering skills](docs/ai-tooling.md).
- [GitHub Issues](docs/agents/issue-tracker.md) for handoffs, [shared terms](GLOSSARY.md) and [architecture decisions](docs/adr/).
- Existing OpenSpec requirements and changes remain under `openspec/` during the transition.
