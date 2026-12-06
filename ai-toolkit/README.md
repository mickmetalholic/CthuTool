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
