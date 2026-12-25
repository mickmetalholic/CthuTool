# CthuTool CLI workflows

Use only the section relevant to the current task. Check that operation's live
help before execution, particularly on older installations.

## Doctor

- Run `chc doctor --json` to inspect configuration, connections, updates,
  installed Toolkit plugins, Dotfiles and shell completion.
- Use `--offline` when network checks are unavailable or unwanted.
- Distinguish warnings and available updates from failures in the diagnostic
  summary. Follow the suggested operation only when the user authorizes repair.

## Saved CLI settings

- Use `chc config list --json` or `chc config list <namespace> --json` to
  inspect effective keys and their sources. Use `chc config get <key> --json`
  for one key. Verify key names through the live list rather than guessing.
- `chc config set <key> <value>` and `chc config unset <key>` change saved
  settings. Run them only for an authorized key and value, then verify with
  `get`. Do not echo credential values into reports.
- Use `chc config get notion.token` to check `NOTION_TOKEN` in the environment.
  The entry is read-only and reports presence without showing the secret.
- Writable settings use `chc config set <key> [value]`. Omit the value for a
  human-operated selection or text prompt with the current non-secret value as
  its default. Use explicit values for automation. Dotfiles binding
  supports `set dotfiles.source <checkout> --host <id>` and
  `set dotfiles.host <id>`. Obsidian API keys use a masked prompt or `--stdin`.

Use `chc config` for interactive human configuration in a terminal. For
automation, call the direct subcommands.

## Dotfiles

- `chc dotfiles init` prepares tooling, binds a published host, and reviews
  existing home files. Inspect `--source`, `--host`, and `--migrate-from` in
  live help. Binding or adoption changes local state; inspect the current
  source and host first.
- `chc dotfiles env doctor --json` diagnoses actual machine health and Git
  identity without Notion. `chc dotfiles env setup --dry-run --json` previews
  software installation; a subsequent `setup` can install software.
- `chc dotfiles config diff --json` compares rendered templates with current
  home files. `config add` adopts explicit files; `config apply` backs up and
  applies changes with chezmoi conflict prompts. Review the diff and exact
  paths before applying or adopting.
- `chc dotfiles notion validate --json` checks the local plan snapshot offline.
  `notion auth` verifies `NOTION_TOKEN` access, `notion diff` compares API data
  with the snapshot, and `notion pull` publishes API data to local YAML and a
  manifest. This Dotfiles flow still uses `NOTION_TOKEN`; the AI Toolkit's
  OAuth Notion MCP does not replace it. `pull` does not commit or apply machine
  changes. Check `--allow-retire` for an explicitly approved retirement.

## AI Toolkit distribution

- Inspect `chc ai-toolkit status --details --json` for the last saved result.
  It describes prior distribution, not the current source contents or whether
  a host has loaded them.
- Preview from the active CHC source with
  `chc ai-toolkit distribute --target <target> --dry-run --details --json`.
  Targets are `chatgpt-desktop`, `chatgpt-web`, `antigravity`, `hermes`,
  `claude-3p`, `deepseek-harness`, or `all`. Inspect package contents and
  destination paths before an authorized distribution.
- Run the same `distribute` without `--dry-run` to build/install. The
  `--dsh-profile` option selects the DeepSeek Harness profile and defaults to
  `desktop`. Verify with `status` and a fresh host session when applicable;
  a built package alone does not prove its tools loaded.

## CLI source

- Inspect `chc config get chc.source --json` for the active path, source kind
  (`main`, `worktree`, `managed`), and available selectors.
- For an authorized CLI update, use `chc update --check --json` first,
  then `chc update --json --no-interactive` if an update is available.
  Verify the resulting source status. Preserve the existing repository/ref
  unless the user selected another one.
- For authorized switching, use `chc config set chc.source <selector> --json --no-interactive`.
  `local` selects the registered main checkout, `remote` the managed checkout,
  `.` the current checkout, and `worktree:<id>` a live listed worktree.
  An explicit checkout path is also accepted. Successful selection of `.`, a
  path, or a worktree id automatically remembers its owning main checkout, even
  when already active. Switching to `remote` retains that anchor for a later
  `chc config set chc.source local`; failed switches preserve the previous record. `config list` and `config get` are read-only. No separate registration step is needed.
- Switching relinks global npm state. It does not build source changes or
  update Git. Selecting an absent managed source can install it. A local/worktree
  source may be dirty; updates still reject unsafe tracked changes or divergence.
  Do not stash, reset, clean, or rebase as an automatic update workaround.
- A checkout must have its built runtime bundle. Switch away before removing
  an active worktree. Do not silently select a different source if it is missing.

## Logseq MCP

Use `chc logseq status` to check each local OneDrive graph before distribution.
The `mcp.logseq.reading.localPath` and `mcp.logseq.techLearning.localPath`
settings accept an absolute graph directory or `remote`. Reset shows the default OneDrive path in gray.
A local connection needs no token. For a missing remote credential, have the user run `chc config set mcp.logseq.reading.apiKey`
or `chc config set mcp.logseq.techLearning.apiKey` at a masked terminal prompt.
Use `chc doctor` to verify authentication and tool discovery, then run
`chc ai-toolkit distribute` to refresh the selected local plugins. Keep keys
out of chat, command arguments and reports.

## Obsidian MCP

The remote service defaults to `https://obsidian-mcp.shadowsnexus.com/mcp/`.
Set `mcp.obsidian.remote.url` to override the HTTPS endpoint and use
`chc config set mcp.obsidian.remote.apiKey` to enable it. Keys are
validated and stored per endpoint. Redistribute to include each configured
connection; at least one local or remote API key is sufficient. The Obsidian
skill prefers local and falls back to remote before starting work. Use
`chc doctor` to check both connections.

- Use `chc config set mcp.obsidian.local.apiKey` in a terminal to enter the Local REST API
  key. The local plugin HTTP server must be enabled. The default endpoint is
  `http://127.0.0.1:27123/mcp/`; the credential belongs to the configured URL.
  Use `chc config list mcp` to check settings and credential status.
- After changing the URL or API key, run `chc ai-toolkit distribute` and reload
  the host connection. Each local Toolkit connects directly to Obsidian.
  Follow the skill's Vault-relative `state/<skill>/` path for state files.

## Obsidian Enhancer

- Inspect `chc obsidian status --json --no-interactive` and
  `chc config get obsidian.vaultPath --json`. If a Vault is needed, resolve the
  intended directory containing `.obsidian` and set
  `chc config set obsidian.vaultPath <path>` for the authorized Vault.
- Use `chc obsidian install --json --no-interactive` to install or update
  Obsidian Enhancer from the active CHC source. Verify with
  `chc obsidian status --json`. Installation preserves plugin data and places
  the files in the Vault's community-plugin directory.
- Enable the installed plugin in Obsidian's Community plugins when needed.
  The install status verifies files on disk; check the actual application
  if enablement or runtime functionality matters.

## Bundled scripts and CBZ conversion

- Discover with `chc scripts list --json`; get target help with
  `chc scripts run <id> --help`. Prefer canonical `run` over compatibility forms.
  `contrib-sample`, `hello-world`, and `second-script` are examples.
- For authorized conversion, a typical call is:

  ```sh
  chc scripts run convert-to-cbz --input "<directory>" --json --no-interactive
  ```

- Preserve explicit input/output paths. Output defaults to `<input>/.output`,
  retains relative directories, and skips existing targets. Use `--output` when
  selected; use `--overwrite` only when replacement is authorized.
- PDF conversion requires Poppler's `pdfinfo`, `pdfimages`, and `pdftoppm`.
  EPUB-only extraction does not need Poppler. Install dependencies only when that
  is in scope; help remains usable without them.
- Fixed-layout EPUBs use referenced images in spine order. Text-only EPUB, MOBI,
  loose image directories, and PDFs nested inside archives need other handling;
  do not imply this converter supports them.
- Native PDF image extraction preserves scans when possible. Format, quality,
  and DPI affect rendered pages. Consult live help for supported values/defaults;
  the legacy `epubConcurrency` option has no separate scheduling effect.
- Inspect `summary.convertedCount`, `skippedCount`, `failureCount`, `totalFiles`,
  and output root. A zero-work success is not a completed conversion of expected
  sources. Report per-file failures and verify intended CBZ outputs.

## Shell completion

- `chc completion powershell` or `chc completion zsh` prints an adapter.
- `chc config get completion.<shell>` inspects persistent configuration.
- The configuration key is `completion.powershell` on Windows and `completion.zsh` on other platforms.
- Authorized `chc config set completion.<shell> true|false` changes shell configuration.
  Verify with `config get`. Do not evaluate generated adapters or edit profiles during
  an inspection request. Other shells have no managed adapter in this CLI.
