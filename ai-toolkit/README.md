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

`language-feedback` is a companion stdio MCP for the `language-coach` hook.
It is packaged only when the hook selects it as `feedback` for a target and
the MCP's own `distribution.yaml` enables that target. It is not distributed
as a standalone MCP. Targets using `feedback: markdown` do not need it.

The `anki-create-english-expression-card` and `anki-create-japanese-card`
skills use the Toolkit's `anki` connection on its five local targets. The
Japanese skill covers vocabulary and grammar sentence notes. Both display
created fields, note IDs, and sync status in chat; they do not request a local
Anki Browser window or use the old CthuCodex batch-validation tool.

Claude Desktop (3P) has two Toolkit installations under the `claude-3p`
target. Work loads the organization plugin. Code uses the user plugin in local
sessions, including those opened inside Claude Desktop.

The Notion workflows (`notion-manage`, `notion-review-notes`, and
`english-story-retelling`) are packaged for all six targets. Hermes and Claude
Work receive the official Notion OAuth MCP. Claude Code and other targets use a
Notion connection already available in their host. The skills check for that
connection at use time and do not read `NOTION_TOKEN`. The separate Dotfiles
Notion CLI remains a token-based workflow.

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
