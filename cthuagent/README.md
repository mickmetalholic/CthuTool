# CthuAgent distribution declarations

Every authored `skills/*/distribution.yaml`, `mcp/*/distribution.yaml`, and
`hooks/*/distribution.yaml` must declare **all six** canonical targets. An
unsupported target is `false`. Do not omit a target or use the CLI aliases
`codex` and `chatgpt` in these files.

For skills and MCP servers, use `true` for a supported target:

```yaml
targets:
  chatgpt-desktop: true
  chatgpt-web: false
  antigravity: false
  hermes: true
  claude-3p: true
  deepseek-harness: false
```

For hooks, replace `true` with the target's feedback configuration:

```yaml
targets:
  chatgpt-desktop:
    feedback: language-feedback
  chatgpt-web: false
  antigravity: false
  hermes:
    feedback: markdown
  claude-3p:
    feedback: markdown
  deepseek-harness: false
```

Each declaration must enable at least one target. The CLI rejects missing,
unknown, or invalid target values while reading the release.

## Skill dependencies

Each skill lists its direct dependencies in its own `distribution.yaml`.

| Key | Effect on this target |
| --- | --- |
| `requiresSkills` | Resolve all named skills recursively. Missing declarations, disabled prerequisites and dependency cycles fail the target with the dependency path. |
| `requires` | All named MCPs must be included. |
| `requiresAny` | At least one of the named MCPs must be included. |
| `whenAny` | All names must be declared for this target. If none is configured, omit the skill and its dependents. |

For example, both card skills declare `requiresSkills: [anki]`. The shared
`anki`, `obsidian` and `logseq` skills require `cthu`. The five coaches
reuse `obsidian`. The technical coach uses only the Tech Learning graph.

Use `chc agent status` to see direct dependencies, skipped components
and the reasons for those omissions. A missing host-managed Notion connection
is handled at use time. A workflow's dependency on the `notion` skill never
forces a host to install a second Notion server.

For explicit-only skills, set `policy.allow_implicit_invocation: false` in
`agents/openai.yaml` and include it in the skill's resources. The DeepSeek
provider maps the policy to model invocation while keeping user invocation
available. A missing policy defaults to allowing automatic selection.
The language coach hook runs only for explicit English feedback requests.

`language-feedback` is a companion stdio MCP for the `language-coach` hook.
It is packaged only when the hook selects it as `feedback` for a target and
the MCP's own `distribution.yaml` enables that target. It is not distributed
as a standalone MCP. Targets using `feedback: markdown` do not need it.

Anki workflows prefer the active local collection through `cthu`. Start
Anki Desktop with an add-on version that exposes AnkiConnect v1 on
`127.0.0.1:8765` without API key authentication. The default local URL is
`http://127.0.0.1:8765/api/v1`. Use
`chc config set mcp.anki.local.url <url>` to change the loopback endpoint.
Use the same AnkiWeb collection for local and remote access. Keep the same connection for the entire task.
Verify collection sync before each operation and immediately after each write.

## Cthu gateway

The shared `cthu` gateway at `https://mcp.shadowsnexus.com/mcp` serves all six
targets. The private CthuAgent app for ChatGPT Web already owns the
gateway connection. `chc agent distribute` only manages the five local
targets. `chc agent status` and `chc doctor` cover all six. The repository's
`$publish-chatgpt-plugin` stages skills and updates the app in place, leaving its `.app.json`,
presentation and OAuth settings intact. Avoid embedding MCP manifests, which
can make a cloud plugin desktop-only. Connect official Notion separately.
The Web app uses `assets/icon-web.png` (256 × 256, under 10 KB) at creation.
Keep this file out of skill updates. Local plugins use `assets/icon.png` where
the host supports a logo. All five local targets use the plugin ID `cthuagent`
and the display name `CthuAgent` where supported. Claude Code uses
`cthuagent@cthuagent`. The Web app retains its assigned ID. Run `chc agent`
to see the available commands.
Authorize CthuAgent on a network where the hostname resolves to Cloudflare.
The private LAN route does not handle the Cloudflare Access login callback.
Use Refresh tools in the app settings to verify discovery after connecting.
All five desktop targets start one local Node stdio server named `cthu`.
It accesses AnkiConnect, the Obsidian Vault and both Logseq graphs in process.
The `notion-review` and `language-feedback` panels remain separate where supported.
Official Notion access is independent.

Desktop and Web use the same 38 tool names, input schemas and output schemas.
Call `anki_get_deck_names`, `obsidian_vault_read` or `logseq-reading_read_note`
directly. Discovery reads `mcp/cthu/tools.json` offline. `mcp/cthu/mcp.yaml`
remains the allowlist. Update the snapshot from the trusted HTTP gateway's
`tools/list` when its schemas change. Review changes before distribution.

AnkiConnect v1 has no status-only sync endpoint. Local `anki_get_sync_status`
requests a normal sync (`required: 1`) before data access. AnkiConnect confirms
collection completion without distinguishing no changes from a normal merge.
The adapter reports a normal sync as `merged` and records this limitation in
`server_message`. A pending full sync requires a decision in Anki. Confirmed
edits sync immediately. Do not repeat an edit to recover from a sync failure.

The desktop session chooses a source separately for the Vault and each graph.
It prefers local Markdown for file operations, simple search and Logseq page,
block and keyword lookups. Native Obsidian metadata, document maps, targeted
reads and patches, and specialized Logseq queries require the gateway. Start
such a session with the specialized query or the document map. Once selected,
the source stays pinned. Never carry a version token between sources. A missing
file, conflict or uncertain write must be resolved on the original source.
Local work needs no gateway login. The pinned `mcp-remote` OAuth client starts
through npm when remote initialization returns HTTP 401.
Sign in through the client when prompted. Backend keys belong on the gateway.
CHC ignores retired backend addresses and keys. It leaves old user data untouched.

[CthuOps](https://github.com/mickmetalholic/CthuOps/tree/main/apps/mcp-gateway)
owns the gateway Deployment, private backend Service routes and Tunnel
adapter. Both network paths use the same 38 business tools. When changing
`mcp/cthu/mcp.yaml`, verify the exact tool names against the gateway's
`tools.txt` and the Cloudflare Portal policy. Keep the four Portal server
IDs stable. They provide tool prefixes and are not client endpoints.
Run `pnpm check:mcp` from a checkout beside CthuOps to compare both lists.
Use `pnpm check:mcp --ops <CthuOps-checkout> --portal -` to also verify the
current Cloudflare Portal JSON from stdin. A path in place of `-` reads a
file. Supply one Portal object or the API response wrapping it in `result`.
The check compares enabled tools by server ID, requires new tools to be
disabled by default and fails on missing, extra or duplicate names. Without
`--portal` only the two repositories are compared. No policies are changed.

Use `chc doctor` to check gateway discovery. A login challenge confirms only
reachability. The expected list contains 19 Anki tools, 9 Obsidian tools and
5 tools per Logseq graph. Use the exact server IDs including hyphens as
prefixes. Never retry a write through another connection.

A detected OneDrive graph or configured directory uses the local Markdown
adapter. Select `remote` on a graph to skip local access. Run `chc logseq status`
and redistribute after changing paths.

Use `$logseq` to list Tech Learning items by status or subject. For example,
“在学和待学的有哪些？” groups the results by status and subject.
“前端有哪些待学的，排除构建工具？” filters across subjects before counting
each page once. Categories are inferred for the query and never saved.
Use `$logseq-tech-learning-learn` to start the technical learning workflow
or request a recommendation within a subject.
Only `logseq-tech-learning` is eligible for study records.
Use `logseq-tech-learning_list_notes` and `logseq-tech-learning_read_note` to
inspect page properties and Outline progress without updating the graph.

Obsidian uses the local file adapter in `cthu` on the five local targets, including Claude Work and Code. It reads and writes Markdown without the Obsidian app, Local REST API, or a local API key. CHC uses the saved `obsidian.vaultPath` first. Otherwise it checks the Obsidian registry on Windows, macOS or Linux for exactly one readable Vault with a `.obsidian` directory. Set the path explicitly when several Vaults are available. An invalid saved path never selects another local Vault.

```shell
chc config get obsidian.vaultPath
chc config set obsidian.vaultPath "D:\Vault"
chc agent distribute
```

Only the Vault path is supplied to the server. No notes are bundled. Hidden paths, links, non-Markdown files, and notes larger than 4 MiB are excluded from local editing. Local tools support listing, literal search, reading, create-only writes, version-checked replacement, append and literal patch. State stays under `<Vault>/state/<skill>/`. Existing Vault skills remain untouched. The server does not initiate cloud sync.

The desktop server checks the local root first. ChatGPT Web uses the gateway directly.

The CthuAgent includes five Obsidian learning coaches:
`english-coach`, `english-englishpod`, `english-pmpec`,
`japanese-coach`, and `japanese-shin-kanzen-n3`. Each distributes its
instructions and static references to all six targets. The shared
`obsidian` skill starts one operation per task and keeps the selected source.
Course materials and learning records are read and updated through the
selected MCP. The coaches with separate learning state use
`state/<skill>/` relative to the Vault root. PMPEC keeps its existing
per-lesson exercise records beside the course notes.

Claude Desktop (3P) has two CthuAgent installations under the `claude-3p`
target. Work loads the organization plugin. Code uses the user plugin in local
sessions, including those opened inside Claude Desktop.

The shared `notion` skill and its business workflows (`notion-manage`,
`notion-review-notes`, and `english-story-retelling`) are packaged for all six
targets. The base skill selects the connection, checks available tools, and
provides live schema, template, and read/write verification guidance. Hermes, Claude
Work and DeepSeek Harness receive the official Notion OAuth MCP. DeepSeek Harness
uses the official `@deepseek-ai/dsh-notion` companion installed by CHC. Connect
it in **Plugins → Notion**. Claude Code and other targets use a
Notion connection already available in their host. The skills check for that
connection at use time and do not read `NOTION_TOKEN`. The separate Dotfiles
Notion CLI remains a token-based workflow.

The DSH package includes the account balance indicator from
`deepseek-harness/account-balance/`. Its Host reads the signed-in account
through DSH and returns only wallet amounts, timestamps and a usage link.
The composer refreshes every 30 seconds while visible. No separate balance
bundle, API key or MCP tool is required.

[`notion-manage`](skills/notion-manage/SKILL.md) activates automatically
for requests about the 28 personal Notion libraries. Users can also invoke
`$notion-manage` directly. Note review still requires `$notion-review-notes`.
The index includes people and organizations, book series,
magazines and issues, podcasts, classical works, game series, developers
and emulators, food, consumables, variety shows, ideas, aircraft types,
airports and personal aircraft encounters. A lookup for an existing relation
does not authorize creating the related record. Articles and podcast episodes
remain in Knowledge Vault. Ideas and flight logs stay private.

The [common guides](skills/notion-manage/references/common/) define coverage,
relation changes, options, deletion impact and templates. SQL and rows can
share a quota. Use verified paginated views when needed. Incomplete coverage
blocks creation and whole-set writes. Every new page, including a selected
relation, needs its own [live template check](skills/notion-manage/references/common/templates.md).
Only Apps, Belongings and relation-driven Knowledge entries have documented
exceptions. The local preflight helper checks only
facts supplied by the agent and has no Notion connection. Hosts without
JavaScript use the same documented decisions.

`nas-library` and `notion-manage` requests use the [metadata skill](skills/metadata/SKILL.md) and its [per-field lookup sequence](skills/metadata/references/workflow.md).
Read each library's primary sources in order. Try the same source in the
host browser when retrieval is incomplete, then consult supplemental sources
for unresolved fields. Hosts without a browser continue with the next source.
The optional album helper reports failures by service. No additional MCP
or API key is required for the shared workflow.

For ChatGPT Web, connect the official Notion plugin under **Settings → Plugins**
and authorize the workspace containing your libraries. The CthuAgent ZIP provides
the skills. Notion access comes from the connection available in the conversation,
which may expose only read operations. See [Notion app setup in ChatGPT](https://help.openai.com/en/articles/12532955-notion-app-and-setup-in-chatgpt).

`notion-review` is a standalone presentation MCP. It is packaged for ChatGPT
Desktop, Antigravity App, Claude Work, and DeepSeek Harness, with a text fallback
for hosts that do not render MCP Apps or accept `ui/message`. DSH asks for
approval before the panel may submit a message. The DSH 0.4 package includes
`@nechao/dsh-mcp-apps` 0.4.3 for both panels. Do not add a second MCP Apps
bundle to the same profile because both would register the same routes.
Select `--dsh-profile web` to
distribute it to the DSH Web profile. Hermes uses the numbered text
flow; Claude Code omits the panel server. ChatGPT Web receives the review skill without the local panel because its
plugin package cannot start a local stdio server; a hosted HTTPS MCP would be a
separate deployment.

## NAS library

The five local targets include `nas-library`. Search checks the authorized UGOS endpoint and verifies ranked multilingual matches. Use `audit-nas.mjs` on a single work for read-only media checks. Add `--checks metadata,ignore,subtitles,health` for sidecar, exclusion and stream evidence. XML parsing requires Python 3. Media probing requires ffprobe and optional decoding requires ffmpeg. Use `compare-libraries.mjs` with local Emby, Jellyfin and Plex exports for a JSON or Markdown report. See the skill's `references/media-validation.md` for the snapshot contract. Use `plan-nas.mjs` to preview an explicit copy plan. Only `import-nas.mjs` with the confirmed plan hash can execute a copy. Requested Notion comparisons use the host connection for read-only lookups. ChatGPT Web includes shared `metadata` without the NAS scripts.
