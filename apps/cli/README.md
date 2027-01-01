# @cthutool/cli

Package-local development reference for the `chc` command-line tool.

User-facing install, update, uninstall, command, completion, bundled-script, and
Codex config documentation lives in the docs site:

- `apps/docs/src/content/docs/client/cli.md`
- `apps/docs/src/content/docs/reference/cli.md`
- `apps/docs/src/content/docs/modules/cli.md`

## Installation Contract

Target machines only need `git`, Node.js 26.x (26.4 or later), and `npm` for the GitHub
installer and update flow. Windows installation additionally uses Windows
PowerShell 5.1 or PowerShell 7. Targets do not need `pnpm` or `bun` because the
runtime bundle is committed at `apps/cli/dist/index.js`.

For personal installation from the public GitHub repository, run the native
installer for the target shell.

```bash
curl -fsSL https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.sh | bash
```

```powershell
irm https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.ps1 | iex
```

Public raw installer execution runs in remote mode. It keeps a source checkout
at `~/.cthutool/source/CthuTool` and verifies the committed CLI bundle. The
Windows installer uses a fixed `~/.cthutool/npm` prefix and creates a
`~/.cthutool/bin/chc.cmd` launcher that selects Node 26 from `PATH`, with the
install-time Node as a fallback. This keeps `source use` on the same package
link after a Node 26 upgrade. The installer adds the launcher to the user PATH;
open a new terminal if needed. The Bash installer uses the npm global prefix.
After upgrading from Node 24 to Node 26, rerun the installer for your existing
checkout or installation mode to refresh the global command.

Run the repository installer from a checkout to install global `chc` from that
checkout:

```bash
scripts/install-chc.sh
```

```powershell
.\scripts\install-chc.ps1
```

Local file execution runs in local mode by default. It uses the repository that
contains the installer instead of cloning or updating the managed checkout.

Override defaults with environment variables:

```bash
CHC_INSTALL_MODE=remote CHC_REPO_URL=https://github.com/mickmetalholic/CthuTool.git CHC_REF=main scripts/install-chc.sh
curl -fsSL https://raw.githubusercontent.com/mickmetalholic/CthuTool/main/scripts/install-chc.sh | CHC_REF=v0.1.0 bash
CHC_INSTALL_MODE=remote CHC_REF=v0.1.0 scripts/install-chc.sh
CHC_INSTALL_MODE=remote CHC_INSTALL_DIR="$HOME/dev/CthuTool" scripts/install-chc.sh
```

```powershell
$env:CHC_INSTALL_MODE = "remote"
$env:CHC_REF = "v0.1.0"
.\scripts\install-chc.ps1
Remove-Item Env:CHC_INSTALL_MODE, Env:CHC_REF
```

`CHC_INSTALL_MODE` accepts `auto`, `local`, or `remote`. In `auto` mode, which
is the default, raw/expression execution selects `remote` and local file
execution selects `local`. `CHC_REPO_URL`, `CHC_REPO`, `CHC_REF`, and
`CHC_INSTALL_DIR` apply to `remote` mode.

Update an installed CLI in place:

```bash
chc --version
chc config get chc.source
chc update --check
chc update
chc update --ref v0.1.0
```

Use `chc --version` or `chc --version --json` for the lightweight CLI version-only check.
CHC and CthuAgent have independent release versions. `chc config get chc.source`
includes that version, automatically detects whether the running command is
linked to a local checkout or the default remote managed checkout, and reports
that source as `mode: local` or `mode: remote`. Human output groups source and
installation details with TTY-aware color and plain-text fallback. Local mode
also shows the checked-out commit's absolute committer time and bounded subject;
`--json` exposes them in `result.installationStatus` as optional `commitTime` and `commitMessage` fields. Use the legacy `chc status --install-dir <path>` to inspect a different checkout explicitly.

`chc update --check` resolves the selected remote ref and reports
`install_required`, `update_available`, or `up_to_date` without changing
checkout files or the global installation. For the running managed or local
source, the repository and ref default to the checkout's existing origin and symbolic
branch, exact tag, or detached commit. A normal clean update proceeds directly,
shows TTY-aware phase progress and a bounded commit summary, validates the
target bundle before checkout, and skips checkout plus `npm install -g` when
already current.

For `mode: local`, default update/check uses the linked Git checkout. A safe
update fast-forwards it to the planned commit without touching the managed
checkout or reinstalling global `chc`. Unrelated untracked files are preserved;
tracked edits, a divergent branch, or a path Git would overwrite block the
update. After editing CLI source locally, refresh the committed bundle with
`pnpm --filter @cthutool/cli dev`. Run either installer with
`CHC_INSTALL_MODE=remote` to switch back to managed mode.
`--install-dir`, `--repo`, and `--ref` (or their environment equivalents) remain
advanced explicit source overrides; a successful update relinks global `chc` to
the selected install directory.

The updater refuses unsafe dirty, diverged, or invalid-bundle targets and never
automatically stashes, resets, cleans, or rebases local work. Use output modes
as needed:

```bash
chc update --quiet
chc update --verbose
chc update --json
chc update --check --json
```

`--verbose` writes bounded Git and npm diagnostics to stderr. JSON mode keeps
one result value on stdout with stable status, commit identities, phases, and
bounded change or failure metadata. Update checks only run when requested; the
CLI does not install a periodic or shell-startup background checker.

## Source Switching

List and switch the checkout that supplies the global `chc` runtime bundle:

```bash
chc config get chc.source
chc config set chc.source local
chc config set chc.source .
chc config set chc.source worktree:<id>
chc config set chc.source remote
chc update
chc config set chc.source /path/to/CthuTool
```

`mode` remains `local` or `remote` for compatibility. Source output additionally
reports `sourceKind: main`, `worktree`, or `managed`; `chc config get chc.source` combines
installation diagnostics with available source selectors from
`git worktree list --porcelain`. The legacy `chc source status` accepts `--install-dir`, `--repo`, or `--ref` for explicit diagnostics. `source list` remains a hidden
compatibility alias for inventory-only output.

`chc config set chc.source .`, `chc config set chc.source <path>`, and `chc config set chc.source worktree:<id>` automatically
remember the owning main checkout after a successful selection, including when
the selected source is already active. Switching to `remote` preserves that
local anchor so `chc config set chc.source local` can return to it from any directory. Failed
switches keep the previous record; `chc config get chc.source` is read-only.
No separate registration command is needed.

Switching to a main checkout or worktree validates `package.json` and
`apps/cli/dist/index.js`, then runs `npm install -g --ignore-scripts` for the
selected path. It deliberately does not fetch, pull, checkout, stash, reset, or
build, and an explicitly selected dirty worktree is allowed. Refresh the bundle
with `pnpm --filter @cthutool/cli dev` before testing source changes.

`chc config set chc.source remote` automatically installs the managed checkout through the
safe managed flow when its path is absent. An existing valid checkout is only
relinked and is updated separately with `chc update`; an existing invalid
path is not overwritten, so repair or move it before retrying. Switch to `local`
or `remote` before deleting an active worktree. If the worktree is already gone
and `chc` cannot start, recover with the public Bash or PowerShell remote
installer from the Installation Contract section.

The older `chc source`, `chc completion`, `chc status`, and nested `chc config source`,
`chc config completion`, and `chc config menu` forms remain callable for compatibility.
Use `chc config get/set` for settings and `chc update` for updates.

## Shell Completion

The installer enables persistent zsh completion automatically when the user's
login shell is zsh. The PowerShell installer enables persistent PowerShell
completion automatically. Skip automatic setup by setting
`CHC_INSTALL_COMPLETION=none` before running either installer.

Manage completion explicitly when needed. CHC exposes the PowerShell setting
on Windows and the zsh setting on other platforms, including macOS and Linux.

```bash
chc config list completion
chc config set completion.zsh true
chc config get completion.zsh
chc config set completion.zsh false
source <(chc completion zsh)
```

```powershell
chc config set completion.powershell true
chc config get completion.powershell
chc config set completion.powershell false
chc completion powershell | Out-String | Invoke-Expression
```

The global or locally linked `chc` command must be available before loading
either completion adapter. Managed profile blocks retain the compatible
`chc completion <shell>` loader so they work with older checkouts. `chc config get completion.<shell>` reads the managed profile state, and `chc config set completion.<shell> true|false` changes it.

## Bundled Scripts

Use the discoverable catalog and canonical `run` operation:

```bash
chc scripts
chc scripts list
chc scripts list --json
chc scripts run convert-to-cbz --help
chc scripts run convert-to-cbz --input ./samples
```

Bare `chc scripts` prints group help plus an `AVAILABLE SCRIPTS` catalog.
`chc scripts list` prints that same catalog, and `--json` returns bounded
metadata for automation. The earlier forms remain supported as shorthand and
route through the same runner:

```bash
chc scripts convert-to-cbz --input ./samples
chc scripts --script convert-to-cbz --input ./samples
```

Selected-script help reads optional `help.options`, `help.notes`, and
`help.examples` from its discovered `script.json`, including in the installed
package. It never imports or runs the script or checks conversion prerequisites.
Scripts without that metadata retain the common runner help. The three sample
scripts remain contributor/test examples; `convert-to-cbz` is the conversion tool.

### Generate SRT and ASS subtitles

Use `chc scripts run generate-subtitles` with one local file or UNC path.
For media input, install FFmpeg with `libmp3lame`. Supply a read/write Anysub API token through
`ANYSUB_TOKEN` in the process environment. The read-only `anysub.token`
entry and offline doctor check report presence only. Keep tokens out of CLI
arguments, config files and prompts sent to agents.

```powershell
chc config list anysub
chc scripts run generate-subtitles --input "game.flv" --start 00:35:00 --duration 300 --preview
chc scripts run generate-subtitles --input "game.flv" --source en --nba --output ./subtitles --json --no-interactive
chc scripts run generate-subtitles --input ./subtitles/game.en.srt --translations zh.json --bilingual --output ./agent --json --no-interactive
```

`--preview` checks input paths and lists output conflicts without network
requests, extraction or writes. The default for `anysub.url` is `https://transcribe.shadowsnexus.com`.
Use `chc config set` only for trusted service origins. HTTPS is required outside
loopback. `chc config unset` restores the corresponding default.

CHC extracts the first audio track as 16 kHz mono MP3 and uploads it in
16 MiB tus chunks. Anysub retains the project and audio. The project name uses the media basename and clip range. With multiple
workspaces, select `--workspace` using an ID from `GET /api/v1/me`. The
default selects `whisper-large-turbo` from NZOTH Whisper. An explicit
`--model` takes a model ID from `GET /api/v1/models`. Check the provider
before sending audio. Only Anysub receives the bearer token.

Media input and the [subtitles skill](../../cthuagent/skills/subtitles/SKILL.md)
default to source-only subtitles, including in NBA mode. Translation requires
an explicit request. Use `--target` (default `zh-CN`) to set
the translation language and `--bilingual` to include a bilingual track.

- **Calling agent**. When translation is requested,
  the agent running the skill translates in its current session. It supplies
  a UTF-8 JSON object such as `{"1":"比赛开始","2":"公牛先攻"}`. CHC imports it
  with `--input game.en.srt --translations zh.json`. The offline import checks
  for one nonempty string per cue ID. No agent provider is required by CHC.

SRT input must be UTF-8 with consecutive IDs starting at 1 and positive,
non-overlapping timestamps. CHC preserves the input and timeline, skips
Anysub, and in translation mode writes the target and optional bilingual files. For
`game.en.srt`, these are `game.zh-CN.srt` and `game.zh-CN-en.srt`
(translation above source). Use `--output` to choose another directory.
Clip filenames include a range such as `.clip-2100-300` and their timestamps
refer to the original recording. Existing paths are skipped individually.

After a transient failure, repeat the same command. The local checkpoint
under `~/.cthutool/subtitles/` records the upload, project and transcription.
It is removed on success. Run one job
per input range at a time. Translation failures leave the source track intact.
In JSON mode, inspect `summary.mode` (`source`, `prepare`, `convert` or `import`), `status`,
`files` and `skipped`. A completed run includes `written` and `cueCount`.
Media runs also return `projectId` and `quality`.

CHC normalizes timestamps to milliseconds, sorts cues, trims overlaps and
bounds zero or reversed durations by the next start, the clip end and one
second. At coincident starts it prefers a positive interval. Malformed cues
still fail validation. Review `quality.nonPositive` (before cleanup),
`clipped`, `repaired` and `dropped`. These counts can overlap.

By default CHC collapses nearby runs of three or more cycles of one to
six cues, ignoring punctuation and case. Short chants require five cycles
unless a timing anomaly is present. Inspect `quality.repeats` for the
original recording's millisecond ranges and removed counts. Genuine repeated
speech can also match. CHC keeps one cycle and leaves any gap for review.
With `--recheck`, CHC retries up to five 10–120 second loops once each,
rounded outward to whole seconds. Each retry stores another audio excerpt
and project in the same Anysub workspace with the same model. CHC only
accepts a loop-free result with more distinct cues inside the range.
Review `retry.accepted` and the audio even after a successful retry.

For English NBA commentary, `--nba` joins related speech up to sentence
endings or pauses and normalizes known player and announcer spellings.
CHC selects shorter display phrases using punctuation, names, length and
duration. Timing inside an original cue is estimated from word positions.
It omits a sub-300 ms remnant of a repeated single cue when other cues
remain. Review the sound near recovered stretches and player introductions.

In NBA mode `quality.sentenceCount` counts sentences and `cueCount` counts timed phrases. Check `quality.corrections` for English name changes.

### Subtitle layout

`--format srt` is the default. Choose `--format ass` for styled tracks, or
`--format both` to export both files for each track. Styling never enables
translation. To restyle a recording, use its existing SRT. SRT conversion
runs offline with no audio extraction, model or token.

```powershell
chc scripts run generate-subtitles --input lecture.mp4 --source ja --format both
chc scripts run generate-subtitles --input game.en.srt --format ass --resolution 640x480
chc scripts run generate-subtitles --input lecture.zh-CN-ja.srt --source ja --target zh-CN --bilingual --format ass
chc scripts run generate-subtitles --input lecture.ja.srt --source ja --translations zh.json --bilingual --format both --style layout.json
```

With an existing SRT and no translation or context input, `--format ass`
keeps the input basename. `both` also copies the unchanged SRT to a new
output directory, or skips the original in place. For an existing two-row
bilingual SRT add `--bilingual` and specify the languages. Each cue must
have one translation row above one source row. For other multi-line SRTs,
omit `--bilingual` to preserve row breaks using the primary typography.

ASS uses one bottom-centered layout. The main text is white with a dark
outline and light shadow. Bilingual output puts the translation above the
smaller pale gold original. Font selection follows language tags (Microsoft
YaHei, Meiryo, Malgun Gothic or Segoe UI). Fonts are not embedded. Playback
depends on ASS support and installed fonts.

The script scales to a 1080-unit canvas using display aspect ratio and
rotation from local ffprobe metadata. Audio, SRT and missing metadata use
16:9. Use `--resolution WIDTHxHEIGHT` to specify the intended display ratio.
For example, use `640x480` for 4:3 even when the stored pixels are anamorphic.
Check `summary.layout.origin` for `video`, `default` or `override`.

Pass optional UTF-8 JSON overrides via `--style layout.json`. All fields
are optional. Omit fonts for language-based selection.

```json
{
  "position": "bottom",
  "margin": 64,
  "size": 56,
  "secondarySize": 42,
  "color": "#FFFFFF",
  "secondaryColor": "#FFE9AB",
  "outline": 3,
  "shadow": 1,
  "gap": 4
}
```

Use `top` or `bottom`, a vertical margin of 0–420, sizes of 20–100 and
16–100, outline and shadow of 0–8, and a gap of 0–48. Sizes and distances
are integers in script units. `font` and `secondaryFont` take font family
names. Without an explicit secondary size the original uses 75% of the
main size. Text color is `#RRGGBB`. These settings are separate from the
translation guidance in `context.json`.

ASS line breaks use estimated character widths, word boundaries and
punctuation. A slightly smaller size can prevent a third line. Review
`summary.layoutReview` per track for `dense` (more than two rows in either
language) and `fast` (over ten estimated full-width characters per second).
No text is dropped to meet a limit. SRT retains millisecond timing. ASS
rounds to centiseconds and reports `timingAdjusted` for cues shifted or
extended to avoid overlap or zero duration. Existing files are never
overwritten. Select a fresh output directory to compare layout changes.

### Reusable subtitle context

For translations with agent analysis, the skill reads the source and creates
a local `context.json` per job. When running CHC directly, supply this file
yourself or omit `--context` to keep the original behavior. For example:

```json
{
  "domain": "software-engineering",
  "description": "A lecture on asynchronous JavaScript",
  "style": "简洁的技术讲解，保留 API 名称",
  "glossary": { "event loop": "事件循环" },
  "corrections": { "Java Script": "JavaScript" }
}
```

Use a UTF-8 JSON object with at least one of these fields, up to 65536
characters. Keep values on one line. Limits for domain, description and
style are 80, 600 and 400 characters. Mapping keys and values allow 160 and
256 characters respectively. Keep this file outside the media library.
Reuse terminology across a series after checking the subject and languages.
Only include unambiguous corrections for the current recording.

```sh
chc scripts run generate-subtitles --input lesson.en.srt --context context.json --output ./work
chc scripts run generate-subtitles --input lesson.en.srt --context context.json --translations zh.json --bilingual --preview --json --no-interactive
```

- With just `--context`, `prepare` writes a separate
  `lesson.corrected.en.srt`. Media input also retains its source SRT.
  Corrections are case-sensitive, literal, longest first and single pass
  within each cue. Review `summary.correctedCueIds`. Keep using the original
  input for each command to avoid applying corrections twice.
- For imported translations, the bilingual track uses the corrected source.
  Import with `--translations` checks the supplied translation without
  rewriting it. Inspect `summary.review` during preview and rerun without
  `--preview` to export. Missing digits, consecutive identical translations
  of different cues, glossary mismatches and long lines are advisory.
- With `--nba --context`, CHC keeps basketball phrasing and uses context corrections in place of built-in names.

### Convert PDF and EPUB to CBZ

`convert-to-cbz` recursively finds `.pdf` and `.epub` files, preserves their
relative directories, and writes `.cbz` files under `<input>/.output` unless
`--output` selects another root:

```bash
chc scripts run convert-to-cbz --input ./comics
chc scripts run convert-to-cbz --input ./comics --output ./converted --json
chc scripts run convert-to-cbz --input ./comics --overwrite
```

Existing targets are skipped by default. `--overwrite` opts into validated
replacement: the command writes a sibling partial archive, checks its page
entries and image signatures, and replaces the target only after validation.
Summaries distinguish `convertedCount`, `skippedCount`, and `failureCount`
while retaining `totalFiles` and `successCount`.

Fixed-layout EPUB pages are copied in OPF spine order from XHTML `img` and SVG
`image` references (`href` and `xlink:href`). JPEG, PNG, and WebP bytes are
preserved; text-only or malformed EPUBs fail instead of producing placeholder
pages.

PDF conversion requires Poppler commands `pdfinfo`, `pdfimages`, and
`pdftoppm`. Full-page JPEG scans are extracted without re-rendering, lossless
single-image pages are emitted as PNG, and composed or uncertain pages are
rendered at the requested `--dpi` and `--format`. Poppler can be installed with
`winget install oschwartz10612.Poppler` on Windows, `brew install poppler` on
macOS, or the distribution's `poppler-utils` package on Linux.

MOBI files, PDFs nested in ZIP/RAR archives, loose image directories,
deduplication, metadata lookup, and library-specific naming are preprocessing
or organization concerns outside this command.

## Doctor

```text
chc doctor
chc doctor --details
chc doctor --offline
chc doctor --json
```

Doctor reports CHC installation health, update availability, configuration, environment variables,
MCP, Anki, Logseq and Notion connections, CthuAgent plugins, Dotfiles and completion.
Configuration shows settings managed by CHC. The read-only settings
`notion.token` and `anysub.token` appear only under **Environment Variables**
in Doctor. Both remain available in `chc config`. Credential values stay private.
Connections reports the actual probes for each endpoint.
In a supported interactive terminal, Doctor opens a dashboard with selectable
check groups, individual results, diagnostic evidence, and suggested actions.
Click a group or check to inspect it, scroll for details, and press Esc to exit
after checks finish. Use `--no-interactive` for the static terminal summary.
Use Up/Down in the focused list and Left/Right or Tab to switch between groups
and check results.
Updates and warnings include actionable guidance; failures produce exit code
1, while warnings and available updates alone produce exit code 0. Offline
mode skips network connection probes, remote update planning and planned software
health checks that might use the network. It still inspects local settings,
plugin inventories, the bound device’s live Dev Tools and prerequisites.
Offline mode uses an already available TUI runtime or the static summary.

**Environment Variables** compares the current CHC process with the saved user
settings for `GLM_API_KEY`, `DEEPSEEK_API_KEY`, `PERPLEXITY_API_KEY`, `TAVILY_API_KEY`,
`NOTION_TOKEN`, `ANYSUB_TOKEN` and `HERMES_HOME`. An unset `ANYSUB_TOKEN` is
skipped because the subtitle integration is optional.

| Platform | User settings checked |
| --- | --- |
| Windows | `HKCU\Environment` |
| macOS | `~/.config/ai-cli/environment` |
| Linux | `~/.config/environment.d/60-ai-cli.conf` |

On macOS and Linux the default Hermes home is `~/.hermes`. CHC reads literal
assignments in the listed files without running shell code. Other sources may
show up as process-only settings. Restart the terminal or parent application
if it still has an older value. These checks run offline, never print values
and do not test API access. JSON results use IDs such as `env.GLM_API_KEY`.

**Connections** separates tool discovery from data access. Under **Cthu MCP
Local**, Anki and the two Logseq graphs each report their own read result.
The local tool inventory can pass while Anki Desktop is closed. Each row
contributes its own status to the summary.
Run `chc doctor --details --no-interactive` or select a connection in the
dashboard to see the verified operation, available tools and failure stage.
JSON includes `tools` for discovered names and `verified` for the successful
read. Tool discovery does not verify permission to execute every operation.

| Connection | Diagnostic evidence |
| --- | --- |
| Cthu MCP Local | Starts the bundled `cthu` stdio server and compares `tools/list` with the 38 allowed names, including offline. |
| Anki | AnkiConnect identifies the collection and lists decks for that session. |
| Logseq | Lists notes in each available local graph independently. |
| Cthu MCP Gateway | Checks OAuth reachability or compares the visible tools with the 38 allowed names. |
| Notion | CHC verifies the API token with `GET /v1/users/me`. Use `chc dotfiles diff --only tools` to check device access. Use `chc agent status` to inspect the local Notion MCP configuration. |

JSON keeps the individual read IDs and sets their `parentId` to `cthu.local`.
The gateway retains its `cthu` ID. **Configuration** checks Obsidian Vault
readability once. **CthuAgent** checks the bundled Notion Review and Language
Feedback panels by discovering the declared tool and reading its UI resource
over stdio.

The gateway check never calls tools. An OAuth challenge confirms endpoint reachability only. Local checks remain independent.

Use `--offline` to skip network probes. Local Logseq listings still run unless
`localPath` is explicitly set to `remote`. Skips identify disabled or
inapplicable checks. Agent OAuth, unverifiable publication receipts and
unbound software plans are warnings during online checks.

Doctor discards listing contents and private error text. It never synchronizes
Anki or uses a write tool. Offline mode still checks local Markdown graphs.
Configuration rows report saved or default settings. CthuAgent rows report local
versions and activation evidence. Web publication receipts cannot verify live
account state. Host-specific tool execution requires a check inside that host.


## User configuration

Run `chc config list` for a table of supported settings, their effective values, and
where those values come from. The table includes unset settings and shows how
to configure them. It reads the active CLI source, shell profiles, Dotfiles binding, and MCP settings from their authoritative owners.

```text
chc config
chc config list
chc config list anysub
chc config list anki
chc config list logseq
chc config list mcp
chc config get mcp.anki.local.url
chc config list --json
```

The menu, list and doctor group settings by application. Anysub owns
`anysub.token` and `anysub.url`. Anki and Logseq
retain their `mcp.*` keys, so `chc config list mcp` still lists both groups.

Open `chc config` in an interactive terminal to browse settings by category,
inspect effective values and their sources, and edit writable settings. Click
Edit or press Enter to change the selected item. All configuration editors,
including Notion device selection and CHC source switching,
operate within the dashboard using the same validation as direct commands.
Esc cancels an editor or exits the dashboard. A source switch updates the global
CLI and refreshes the same dashboard using the selected checkout, even when
that checkout predates the configuration dashboard.
Use Up/Down to navigate the focused list, Right or Enter to enter the settings
list, and Left or Tab to return to the categories.

The Notion category contains the read-only `notion.token` entry, which checks whether `NOTION_TOKEN` is available in
the environment. It reports credential presence without printing the token.

Use `chc config set <key> [value]` for every writable setting. Omit the
value in a terminal to choose a supported option or enter a value. Text prompts show the current value as a placeholder and accept it when submitted empty. For example:

```shell
chc config set dotfiles.device <notion-page-id>
chc config unset dotfiles.device
chc config set mcp.anki.local.url <url>
chc config set obsidian.vaultPath <path>
```

Dotfiles follows the active `chc.source`. Run `chc config set dotfiles.device` to choose another compatible device. CthuAgent uses the shared gateway for remote access. CHC only manages local Anki, Vault and graph settings.
Use `chc config get chc.source` and `chc config set chc.source <selector>` to manage the CLI source.

## CthuAgent

CthuAgent distributes repository-owned skills as native plugins. Keep
each skill under `cthuagent/skills/` with a `distribution.yaml` beside its
`SKILL.md`. The declaration selects `targets` and can list packaged `resources`
and logical binding names in `requires`. For an example, see the
[Anki skill declaration](../../cthuagent/skills/anki/distribution.yaml).
The directory is included only on the declared targets, and the declaration
itself stays in the source. An empty target is skipped.

[`toolkit.yaml`](../../cthuagent/toolkit.yaml) holds the release version and
optional shared `icon` path. Use one square PNG, at least 128 × 128 and at most
256 KiB. ChatGPT Desktop, Antigravity, and DeepSeek Harness copy
it into their packages and reference it in their respective manifests.
ChatGPT Web keeps its app-owned icon. Hermes and Claude Desktop 3P use their native default artwork.
Each MCP server under `cthuagent/mcp/` has an `mcp.yaml` definition and a
`distribution.yaml` target list. For example, the
[local Anki declaration](../../cthuagent/mcp/anki-local/distribution.yaml) selects the five
non-web targets.
Move centralized skill lists and MCP definitions into the respective component
directories. Keep tool credentials in the target environment or account.

```powershell
chc agent distribute --dry-run
chc agent distribute --dry-run --details
chc agent distribute
chc agent distribute --target claude-3p
chc agent status
chc agent status --details
chc agent status --json
```

`distribute` and `distribute --target all` cover the five local targets
`chatgpt-desktop`, `antigravity`, `hermes`, `claude-3p`, and `deepseek-harness`.
`chc agent status` and `chc doctor` also include `chatgpt-web` using
the local publication receipt. Neither command checks the live account.
Artifacts and per-target results live under `~/.cthutool/cthuagent/`.
The first distribution moves the previous `~/.cthutool/ai-toolkit/` directory
and updates saved paths. If both directories exist, CHC stops without merging
or overwriting them. Status, doctor and dry runs leave local data in place.
The interactive distribution dashboard displays live per-target progress,
outcomes and pending actions. Click an Agent to inspect its result and press
Esc to exit after distribution finishes. With `--no-interactive`, distribution
prints the static summary, grouping targets with no selected content. Use
`distribute --details` for artifact and destination paths, or combine it with
`--dry-run` to see the packaged file list. Retry one target by naming it explicitly.
In an interactive terminal, `chc agent status` opens a dashboard. Click an
Agent and the Skills, MCP, Hooks, or Status tab to inspect its contents.
Scroll with the mouse wheel or Page Up/Down, navigate with the arrow keys
and Tab, or press Esc to return to the shell. Claude Work and Code show
their respective MCP selections when they differ. The Status tab shows the
last recorded distribution, its saved skill, MCP and hook names and pending
actions. Older records with missing inventories are marked unavailable. The
Skills, MCP and Hooks tabs preview the current source and this machine's
configuration. The Skills tab lists direct skill and MCP dependencies. The
Skills and MCP tabs show skipped components and their reasons separately.
Missing or cyclic skill dependencies block the affected target. A blocked plan is
reported separately for its target. The MCP and Status tabs inspect the local
Notion OAuth configuration in Hermes, Claude Work and DeepSeek Harness. `Configured (OAuth)`
means the local binding matches the CthuAgent declaration. Sign-in and workspace
access are verified in the agent. `Agent-managed` means the host supplies its
own Notion connection, including Claude Code. JSON keeps saved results in
`result` and reports the current release under `currentPlan`. Each entry in
`currentPlan.targets` contains its skills with `dependencies`, MCP and hook names,
and `skipped` items with reasons, or a planning error.
Use `--details` to include saved artifact and destination paths.

The OpenTUI runtime is fetched with npm on the first interactive use when
it is absent from the checkout, then cached by version in
`~/.cthutool/runtime/opentui/`. Interactive dashboards use the terminal's
default background and ANSI foreground palette, preserving its configured theme
and transparency. With `--no-interactive`, redirected output,
or an unavailable terminal UI, status prints the terminal cards and does not
require the interactive runtime. Doctor and distribution also use their static
output in these modes. Config reports when it cannot open the dashboard and
direct config commands remain available. The `--json` output remains scriptable.

The cthu gateway and shared Anki, Obsidian and Logseq skills are available on all six targets.
Targets with no package are skipped during distribution, and earlier installs
and publications remain in place.

- **ChatGPT Desktop** can stay open during upgrades. CHC stages the new
  `cthuagent` version alongside the existing cache and verifies it before
  retiring older versions. If a running session holds an old directory
  open, the upgrade still succeeds. CHC keeps that cache and its hook
  files and retries cleanup on the next Desktop distribution. Reinstalling
  the same version leaves identical cache files untouched. Open a new
  session to use updated tools if an existing MCP process is still running.
- **Hermes** installs a pinned commit from the toolkit's local Git staging
  repository. When replacing an installed version or pinned commit, CHC
  stops the active profile's running Gateway so its MCP processes release
  the plugin directory. It checks the installation and updates hooks and
  MCP settings before starting the Gateway again. A stopped Gateway stays
  stopped. Previews, first installs and unchanged revisions skip this step.
  On Windows, CHC temporarily disables an enabled `HermesGatewayWatchdog`
  scheduled task for the default `%LOCALAPPDATA%\hermes` profile and waits
  for any running check to finish. It attempts to restore the Gateway and
  then the task even after an upgrade failure. If recovery fails, check
  `hermes gateway status` and the task in Task Scheduler before retrying
  `chc agent distribute --target hermes`.
- **Antigravity** validates the package with `agy`. A Windows directory rename
  failure can fall back to the [documented global plugin directory](https://antigravity.google/docs/plugins#manual-plugin-installation).
- **Claude Desktop (3P)** uses one `claude-3p` target for **Work** and **Code**.
  Both packages contain the same selected skills and the MCP servers supported by
  each surface. Work uses the system organization plugin directory on Windows
  (`C:\Program Files\Claude\org-plugins`) and macOS
  (`/Library/Application Support/Claude/org-plugins`). Interactive distribution
  requests system administrator approval only when Work deployment requires it,
  while the dashboard stays in the current terminal. Unattended distribution
  requires sufficient permissions in advance.
  If approval is declined, Work reports a failure and the remaining installs
  continue. CHC verifies the deployed files against Claude Work's local
  organization plugin inventory, version marker and synchronized copy.
  Code uses a local CthuAgent marketplace under
  `~/.cthutool/cthuagent/` and installs the plugin at user scope through the
  `claude` CLI. A Claude account is not required when using a third-party
  provider. Distribution and status show the two results separately; retry
  with `--target claude-3p` if deployment fails. If Work is awaiting sync,
  open Claude Work and run `chc agent status` again. Both status and
  doctor recheck the local inventory automatically. Missing, conflicting or
  out-of-date copies remain unverified. No manual receipt is needed.
  Code installation is checked against
  `claude plugin list --json`. Verify invocation in a local Code session in
  Claude Desktop or the terminal.
- **DeepSeek Harness** defaults to the `desktop` profile. Distribution stages
  a tarball and uses the CLI bundled with Desktop to install or upgrade it.
  If Desktop is running and an install is needed, interactive distribution
  waits up to two minutes for you to quit it from the application menu or
  system tray, then resumes automatically. Esc in the dashboard skips the wait.
  Noninteractive, JSON and quiet runs return a pending result immediately.
  After a skip or timeout, quit Desktop and retry with
  `chc agent distribute --target deepseek-harness`.
  Reopen Desktop to load the result. Enable
  the toolkit in **Plugins** if you previously disabled it. If the bundled
  CLI is unavailable, import the staged tarball from **Plugins** and install
  the official `@deepseek-ai/dsh-notion` separately. Normal distribution
  installs that companion when missing and respects an existing disabled state.
  Connect the workspace once in **Plugins → Notion**. DSH owns the OAuth grant.
  For a CLI-managed profile, pass `--dsh-profile <name>` to use its native
  installer.
- **ChatGPT Web** has a separate release workflow. Use the repository's
  [`$publish-chatgpt-plugin`](../../.agents/skills/publish-chatgpt-plugin/SKILL.md)
  to stage a skills-only ZIP and update the existing private CthuAgent app.
  Add `preview` for a read-only build. The publisher skips uploads when the
  skills archive matches the verified release.
  For changes, the publisher reads the current release, preserves app-owned metadata and
  OAuth binding, increments the app patch version and verifies every uploaded
  file before recording the receipt. Never upload the staging ZIP as a new plugin.
  For removed skills, `chatgptUpdate.deletePaths` is derived from the
  previous verified archive for this app only.
  `~/.cthutool/cthuagent/chatgpt-publication.json` records both the CthuAgent
  `version` and independent `appVersion` along with the plugin ID, release ID,
  URL and archive hashes. `status --details --json` reports both versions.

After distribution, CHC keeps the current and previous managed artifact for
each target. Cleanup uses recorded file hashes and skips modified or untracked
packages, the most recently published Web ZIP and DSH tarballs referenced by
another profile. Dry runs and failed installations do not rotate artifacts.
All five local targets start `cthu` over Node stdio. They expose the same 38
named tools as ChatGPT Web. The skills call them directly. The server prefers
AnkiConnect and local Markdown. If a local source or a native query capability
is unavailable at the start of a task, it uses the shared gateway. A conflict,
missing note or uncertain write never triggers a retry on another source.
The two interactive panels keep their own MCP registrations where supported.
ChatGPT Web keeps its direct OAuth connection and skill-only package.

To verify a distribution, start a fresh session in the target host and invoke
one of the skills in the new package.

### Anki in the CthuAgent

The `anki` skill prefers the local AnkiConnect v1 collection at
`http://127.0.0.1:8765/api/v1`, configurable with
`mcp.anki.local.url`. All six targets share the [cthu gateway](../../cthuagent/mcp/cthu/mcp.yaml).
ChatGPT Web uses the CthuAgent app’s own OAuth connection. Notion skills use
the separately connected official Notion app. Local targets prefer AnkiConnect
and use the gateway when the local preflight is unavailable. See the
[CthuAgent setup guide](../../cthuagent/README.md) for per-host transports.

The skill checks AnkiWeb sync status before each operation and waits for any
required normal sync. After a confirmed change it immediately synchronizes
again. A failed post-write sync is reported with the affected note or card
IDs. A retry resumes synchronization for those IDs. A known full sync pauses
for a decision about which collection to keep.

### English coach

`cthuagent/hooks/language-coach/distribution.yaml` selects the hosts and
their feedback format. ChatGPT Desktop, Antigravity Desktop, and DeepSeek
Harness include the same local `language-feedback` MCP and card. They fall
back to Markdown if the card tool is unavailable. Hermes uses Markdown.
The feedback hook runs on explicit English correction requests, such as
`Please correct my English: I has a question.` or `帮我检查这句英文：I has a question.`.
Ordinary English messages, code reviews, translations and quoted commands skip
the hook. Starting a coach session requires its own explicit skill invocation.
Once started, a session accepts natural-language replies.

Run `chc agent distribute --dry-run` to see each local package's hooks. Use
`chc agent distribute --target <target>` to upgrade one coaching host.
Open a fresh session after installation. In ChatGPT Desktop or the Codex CLI,
review and trust the CthuAgent hook using the host's hook controls. Check
Antigravity's **Settings → Customizations → Hooks** if its hook is disabled.

For Hermes, distribution registers a `pre_llm_call` shell hook that runs from
the installed CthuAgent. Run `hermes hooks list` to inspect the registration.
A foreground `hermes chat` can prompt for consent for that command. For a
gateway profile, grant consent to the specific command in the intended profile
and start a fresh session. [Hermes shell-hook consent](https://hermes-agent.nousresearch.com/docs/user-guide/features/hooks#consent-model)

For DeepSeek Harness Desktop, run
`chc agent distribute --target deepseek-harness`, quit when prompted, then reopen it and
start a fresh session. Check that the composer shows one balance indicator
and an explicit English correction request produces one card. Ordinary English
tasks should stay quiet. CthuAgent includes its MCP Apps renderer and the
balance component. Retire the legacy standalone balance, coach, Notion token,
CthuTool and personal repository-market bundles when migrating an old profile.
Keep any saved feedback outside the plugin directories.

To pause coaching, disable the CthuAgent hook
through the host controls or remove its `pre_llm_call` entry in Hermes.
Redistributing a previous CthuAgent release restores its package. When rolling
back to an installer that predates Hermes hook registration, also remove the
CthuAgent hook entry in the Hermes profile.

### Logseq MCP

Run `chc logseq status` to see the effective paths for Reading and Tech Learning.
Unset paths appear in gray in `chc config` and as placeholders in the editor.
On Windows CHC checks the OneDriveConsumer
and OneDrive environment variables and `~/OneDrive`. On macOS it checks
`~/Library/CloudStorage/OneDrive-Personal` and `~/OneDrive`. Under those roots
it looks for `应用/logseq/<graph>` or `Apps/logseq/<graph>`, where the graph is
`reading` or `tech-learning`. Both `pages` and `journals` must be directories.
CHC skips an ambiguous or invalid local path and reports it in status.

```powershell
chc logseq status
chc config set mcp.logseq.reading.localPath "$env:OneDrive\应用\logseq\reading"
chc config set mcp.logseq.techLearning.localPath remote
chc config unset mcp.logseq.techLearning.localPath
```

An absolute graph directory selects local Markdown. Use `remote` to force HTTPS.
Reset restores the platform default. The gateway remains available for the same graph. Redistribute when changing local paths. Keep generated packages private.

For a standalone MCP client use `chc logseq mcp --graph reading` or
`chc logseq mcp --graph tech-learning`. These commands and `logseq call`
require a local graph. To call a local tool directly, pipe JSON on stdin.

```shell
echo '{"path":"pages/Example.md"}' | chc logseq call --graph reading --tool read_note
chc logseq call --graph tech-learning --tool list_learning_topics
```

Use `$logseq-tech-learning-learn` to explicitly open the learning coach.
It requires the Tech Learning connection. The local read-only inventory
reports page status, the next Outline block, duplicate status properties and
unreadable pages. It scans eligible Markdown pages without the literal search
limit and may download OneDrive files. Remote connections use the tools
advertised by the selected server. Check partial results before resuming.
For deferred topics, positive `todo` or `done` counts indicate prior task
markers. An unmarked outline can also have a suggested next block.

Local `search_graph` returns `hits` (up to 50 matching lines), `unreadable`,
`truncated` and `next_cursor`. Pass the cursor as `cursor` with the same query
until the final page. Restart if the continuation file changed. Results exclude
unreadable files on each page. Duplicate block UUIDs on a page require manual
disambiguation. UUIDs and bullets in fenced examples are ignored for lookup.

The local server reads UTF-8 Markdown up to 1 MiB, finds pages by filename
and blocks by stored UUID, searches literal text, and supports journal appends.
It does not run Plumber indexing or background jobs. Read before writing.
Edits, deletes and restores default to preview and require the exact version
and `dry_run: false` to commit. Backups live in `~/.cthutool/logseq-backups`.
Use `read_note` on the missing path to get deletion IDs for `restore_note`.
Local saves do not verify OneDrive sync. Avoid concurrent edits and keep
the graphs available offline to avoid downloads during full-text search.

Remote graphs use separate tool prefixes on cthu. Backend credentials stay on the server.

### Obsidian MCP

To install the repository's Obsidian Enhancer plugin into a Vault:

```powershell
chc config set obsidian.vaultPath "D:\Vault"
chc obsidian install
chc obsidian status
```

The installer preserves `data.json`. Enable the plugin in Obsidian's Community
plugins settings after installation. Repeating the install updates the plugin.

CHC uses the saved `obsidian.vaultPath` for local MCP access. Without a saved path
CHC checks the Obsidian registry and selects a single readable Vault containing
`.obsidian`. If several qualify, select one explicitly. If a saved directory is
invalid CHC skips local access. The Enhancer installer still needs an explicit path.

The local Node MCP server reads and writes Markdown while Obsidian is closed.
It needs no local URL, plugin or API key. Run `chc config get obsidian.vaultPath`
to inspect the selection and `chc doctor --offline` to check local access.

The skill selects cthu before starting if local access is unavailable. Keep writes on the selected connection.
See the [CthuAgent setup guide](../../cthuagent/README.md) for file limits.

## Local Development

For local development, install the checkout once and keep the built CLI
updated:

```bash
scripts/install-chc.sh
pnpm --filter @cthutool/cli dev
```

```powershell
.\scripts\install-chc.ps1
pnpm --filter @cthutool/cli dev
```

Then run commands through the global executable:

```bash
chc agent status
```

The `dev` script watches the TypeScript source and rebuilds
`apps/cli/dist/index.js`. The installed `chc` command runs that built
JavaScript with Node, matching the production runtime while still picking up
local changes after each rebuild.

To restore the global command to the managed checkout after local development:

```bash
CHC_INSTALL_MODE=remote scripts/install-chc.sh
```

```powershell
$env:CHC_INSTALL_MODE = "remote"
.\scripts\install-chc.ps1
Remove-Item Env:CHC_INSTALL_MODE
```

For release changes to CLI source, refresh and commit the runtime bundle in the
same change. The root pre-commit hook automatically runs this refresh and
stages `apps/cli/dist/index.js` when staged CLI bundle inputs change, but the
commands remain useful for explicit verification:

```bash
pnpm --filter @cthutool/cli build
pnpm run check:cli-dist
```

## Shared CLI Contract

For global installation, the installed `chc` command runs the committed
`apps/cli/dist/index.js` JavaScript bundle with Node.

Run focused CLI tests and type checks from the repository root:

```bash
pnpm --filter @cthutool/cli test
pnpm --filter @cthutool/cli typecheck
```

## Command Authoring Checklist

- Derive `CliContext` at the command boundary.
- Check `context.interactive` before calling prompt APIs.
- Make required inputs expressible as flags or positional arguments.
- Return `CliCommandError` values for expected command failures.
- In `--json` mode, write exactly one JSON value to stdout.
- Keep warnings and diagnostics on stderr.
- Add focused tests for non-interactive missing input and JSON output.

### Dotfiles

Run `chc dotfiles` to confirm a Notion device, inspect its live Dev Tools alongside Git-managed home files, select changes and confirm. In Config, press Space to select files, ←/→ to choose an action, M to edit a temporary draft in VS Code or Cursor, T to choose local, repository or both, D for split or unified diff and A to review before applying. `chc dotfiles diff` previews the plan. `chc dotfiles apply --yes` runs the default selection, and `chc dotfiles add <path...>` imports explicit files. Use `--only config` on diff/apply for offline reviews and `--only tools` for software. See [the dotfiles guide](../../docs/dotfiles/README.md).
