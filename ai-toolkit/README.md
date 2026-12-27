# AI Toolkit distribution declarations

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
`anki` skill owns `requires: [anki-local, anki]`. These checks cover package
contents. Runtime availability and synchronization follow the skill's rules.
The five coaches depend on the `obsidian` skill. Its `whenAny` condition
determines whether any of them are included. The technical learning coach
also requires a specific graph even when Reading enables the base skill.

Use `chc ai-toolkit status` to see direct dependencies, skipped components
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

Anki workflows prefer the active local collection through `anki-local`. Start
Anki Desktop with an add-on version that exposes AnkiConnect v1 on
`127.0.0.1:8765` without API key authentication. The default local URL is
`http://127.0.0.1:8765/api/v1`. Use
`chc config set mcp.anki.local.url <url>` to change the loopback endpoint.
Use the same AnkiWeb collection for local and remote access. The remote
fallback defaults to `https://anki.shadowsnexus.com/mcp`. Override it with
`chc config set mcp.anki.remote.url <url>`.
The old `mcp.anki.url` setting is read for compatibility and migrated on the
next Anki configuration write.

The five Anki targets ship the local and remote connections. An absent
loopback listener or an unavailable local
tool uses the Toolkit's remote `anki` MCP when available. A running add-on
without v1 needs an update or an explicit choice to use remote. The local MCP
waits for a verified collection sync before accessing notes and immediately
after each write. A native sync prompt pauses the operation until resolved.
The English and Japanese card skills report the note IDs, stored fields, and
synchronization status in the conversation.

For an OAuth-protected remote endpoint, ChatGPT Desktop and Antigravity use
native MCP OAuth. Hermes, Claude Work and Code, and DeepSeek Harness retain the
tool allowlist in the local stdio adapter, which uses the pinned
`mcp-remote` OAuth client through npm when the endpoint returns HTTP 401.
Complete the browser sign-in and allow the loopback callback in the OAuth
provider. No Anki API key is managed by CHC.

Logseq selects a transport per graph on the five local targets, including
Claude Work and Code. Run `chc logseq status` before distributing. A detected
OneDrive graph or configured local directory uses a standalone stdio server
with no bearer credential. HTTPS requires the corresponding graph's key.
Redistribute after changing the selection. The shared `logseq` skill declares
`whenAny: [logseq-reading, logseq-tech-learning]` in its distribution file.
CHC includes it when at least one of those bindings is present. An unconfigured
graph is omitted. ChatGPT Web receives neither the skill nor the connections.
The skill routes requests by graph and keeps failed operations on their original
graph. See the CLI README for setup and credential handling.

Use `$logseq-tech-learning-learn` to start the technical learning workflow.
Only `logseq-tech-learning` is eligible for study records.
Reading-only installations keep the general
`logseq` skill. The local technical server offers `list_learning_topics` to
inspect page properties and Outline progress without updating the graph.

Obsidian uses native Streamable HTTP MCP connections for the five local Toolkit
targets, including Claude Work and Code. Either local or remote credentials
enable the Obsidian skill and its coaches. If neither key is available,
distribution omits these components and continues. For local access, enable **Local REST API with MCP** in the open
Vault and enable its HTTP server on the loopback interface.

```shell
chc config set mcp.obsidian.local.apiKey
chc ai-toolkit distribute
```

The endpoint defaults to `http://127.0.0.1:27123/mcp/`. Use
`chc config set mcp.obsidian.local.url <url>` to select a different loopback
endpoint. CHC normalizes root URLs to `/mcp/`, verifies the MCP connection when
saving the API key, and stores credentials by endpoint in the local credential
store. Distribution injects the endpoint and bearer authentication into the
host's native MCP configuration. Hermes uses a profile environment variable
for the key, keeping it out of the local Git staging history. Other local
installation artifacts contain the authorization header and are private to the
machine. ChatGPT Web receives no Obsidian MCP configuration or API key.

If the URL or API key changes, configure the new value and run
`chc ai-toolkit distribute` again, then reload the host connection. Use
`chc config list mcp` to check credential status. For HTTPS loopback URLs, the
certificate must be trusted by the host.

The remote endpoint defaults to
`https://obsidian-mcp.shadowsnexus.com/mcp/`. Configure its API key to enable
the connection, or override the HTTPS URL for a different service:

```shell
chc config set mcp.obsidian.remote.apiKey
chc ai-toolkit distribute
```

The key is validated against the remote endpoint and stored separately from the
local key. Distribution includes only connections with a readable credential.
Remote-only installations include `obsidian-remote`; local-only installations
include `obsidian`; both are included when both keys are available. An endpoint
without a key is omitted as long as the other endpoint has one. `chc config unset
mcp.obsidian.remote.url` restores the default address.
Both connections use the same Vault only if their servers
actually serve the same Vault. `chc doctor` checks configured connections.

Skill state belongs under `<Vault>/state/<skill>/`, as directed by the skill.
Obsidian Sync treats state as ordinary Vault files. The native MCP exposes the
Vault selected in Obsidian and uses the host's tool permissions. Existing Vault
skills and files remain managed in Obsidian.

The Toolkit includes five Obsidian learning coaches:
`coach-english`, `coach-english-englishpod`, `coach-english-pmpec`,
`coach-japanese`, and `coach-japanese-shin-kanzen-n3`. Each distributes its
instructions and static references to the five local targets. The shared
`obsidian` skill selects the local MCP first and falls back to the remote
connection if the local connection is unavailable before a session begins.
Course materials and learning records are read and updated through the
selected MCP. The coaches with separate learning state use
`state/<skill>/` relative to the Vault root. PMPEC keeps its existing
per-lesson exercise records beside the course notes.

Claude Desktop (3P) has two Toolkit installations under the `claude-3p`
target. Work loads the organization plugin. Code uses the user plugin in local
sessions, including those opened inside Claude Desktop.

The shared `notion` skill and its business workflows (`notion-manage`,
`notion-review-notes`, and `english-story-retelling`) are packaged for all six
targets. The base skill selects the connection, checks available tools, and
provides live schema, template, and read/write verification guidance. Hermes and Claude
Work receive the official Notion OAuth MCP. Claude Code and other targets use a
Notion connection already available in their host. The skills check for that
connection at use time and do not read `NOTION_TOKEN`. The separate Dotfiles
Notion CLI remains a token-based workflow.

`nas-library` and explicit `$notion-manage` requests use the [metadata skill](skills/metadata/SKILL.md) and its [per-field lookup sequence](skills/metadata/references/workflow.md).
Read each library's primary sources in order. Try the same source in the
host browser when retrieval is incomplete, then consult supplemental sources
for unresolved fields. Hosts without a browser continue with the next source.
The optional album helper reports failures by service. No additional MCP
or API key is required for the shared workflow.

For ChatGPT Web, connect the official Notion plugin under **Settings → Plugins**
and authorize the workspace containing your libraries. The Toolkit ZIP provides
the skills. Notion access comes from the connection available in the conversation,
which may expose only read operations. See [Notion app setup in ChatGPT](https://help.openai.com/en/articles/12532955-notion-app-and-setup-in-chatgpt).

`notion-review` is a standalone presentation MCP. It is packaged for ChatGPT
Desktop, Antigravity App, Claude Work, and DeepSeek Harness, with a text fallback
for hosts that do not render MCP Apps or accept `ui/message`. DSH asks for
approval before the panel may submit a message. Select `--dsh-profile web` to
distribute it to the DSH Web profile. Hermes uses the numbered text
flow; Claude Code omits the panel server. ChatGPT Web receives the review skill without the local panel because its
plugin package cannot start a local stdio server; a hosted HTTPS MCP would be a
separate deployment.

## NAS library

The five local targets include `nas-library`. Search checks the authorized UGOS endpoint and verifies ranked multilingual matches. Use `audit-nas.mjs` for read-only media checks and `plan-nas.mjs` to preview an explicit copy plan. Only `import-nas.mjs` with the confirmed plan hash can execute a copy. Requested Notion comparisons use the host connection for read-only lookups. ChatGPT Web includes shared `metadata` without the NAS scripts.
