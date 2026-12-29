# CHC installation and recovery

Use this procedure when an authorized CHC operation needs a working installation.
Identify the machine and shell where the user wants the operation to run.
If the host only provides a temporary sandbox or has no shell access, explain
which host needs CHC and give the corresponding installation steps.

## Diagnose before installing

1. Check command resolution with `Get-Command chc -ErrorAction SilentlyContinue`
   in PowerShell or `command -v chc` in POSIX shells. Run
   `chc --version --json` (older builds support `chc --version`).
2. If it works, inspect `chc config get chc.source --json` when source selection
   or installation health is relevant. Use the existing installation.
3. If command resolution fails, check the known user launcher. On Windows
   it is `$env:USERPROFILE\.cthutool\bin\chc.cmd`; on POSIX check
   `~/.cthutool/bin/chc` and the existing npm global bin directory. If the
   appropriate launcher exists and runs, use it and diagnose PATH.
4. If the command cannot start, inspect its error and distinguish an unsupported
   Node runtime, a missing build bundle, a missing checkout, and a PATH issue.
   JSON startup errors include `unsupported_node` and `missing_bundle`.

## Install prerequisites

The standalone CHC installers need Git, Node.js 26.x (26.4 or later), and npm.
Check each with `git --version`, `node --version`, and `npm --version`.
On Windows run the installer in PowerShell; on macOS and Linux use Bash.
If a dependency is missing or incompatible, use the machine's existing
package manager or Node version manager to prepare the required version,
then repeat the checks. For example, where mise is already installed,
`mise exec node@26.15.1 -- node --version` prepares and checks a compatible
runtime; execute the installer with that Node and npm on PATH. Use the
repository's current documented runtime requirement when installing another ref.

## Install CHC from the official repository

Unless the user requests a particular checkout or ref, use the managed
GitHub source at `https://github.com/mickmetalholic/CthuTool.git`, ref `main`.
The installer maintains the checkout in `~/.cthutool/source/CthuTool` and
installs the global CLI from the committed bundle. It does not require workspace
dependencies or a local build. Preserve a user's specified repository, ref,
and install location using the installer's documented environment options.

Download the appropriate official installer to a temporary file and inspect it
before executing it. For a saved installer outside the repository, explicitly
select remote mode.

**Windows (PowerShell):**

```powershell
$installer = Join-Path ([IO.Path]::GetTempPath()) ("chc-install-" + [guid]::NewGuid() + ".ps1")
Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.ps1' -OutFile $installer
```

After inspecting the downloaded file, run the following in the task's shell
with the verified dependencies available:

```powershell
$previousMode = $env:CHC_INSTALL_MODE
try {
    $env:CHC_INSTALL_MODE = 'remote'
    & $installer
} finally {
    $env:CHC_INSTALL_MODE = $previousMode
}
```

**macOS or Linux (Bash):**

```bash
installer="$(mktemp)"
curl -fsSL https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.sh -o "$installer"
```

After inspecting the downloaded file:

```bash
CHC_INSTALL_MODE=remote bash "$installer"
```

Installers manage completion for the supported login shell by default. If
the user wants to skip completion setup, set `CHC_INSTALL_COMPLETION=none`
for the installer process. For a requested ref other than main, obtain the
installer from that ref and set `CHC_REF` to the same ref.

For a user-selected development checkout, inspect its runtime bundle first.
When missing, prepare dependencies and run `pnpm --filter @cthutool/cli build`
in that checkout, then run its local `scripts/install-chc.ps1` or
`scripts/install-chc.sh`. The installed command follows that checkout.

## Verify and resume

- Re-check command resolution in a fresh target shell if PATH changed, or use
  the verified launcher from the installation result.
- Run `chc --version --json` and `chc config get chc.source --json`.
  Confirm the selected checkout/ref and that the runtime bundle is present.
- Run `chc doctor --json --no-interactive` for connection and installation
  diagnostics. Use `--offline` when network checks are outside the request.
- Once the CLI works, resume the user's original authorized operation using the
  installed help and the applicable workflow.

If the installer reports a dirty checkout, missing build bundle, or checkout
conflict, retain the existing checkout and inspect the specific problem.
Repair a local build in its selected source. For managed installations, retry the
official installer with the intended source after resolving the blocker. Report
any dependency installation, authentication, or machine access that still
prevents completion.
