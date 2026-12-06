## Context

The Toolkit planner currently selects skills and standalone MCP servers. Its only MCP declaration shape is remote HTTP with an Anki URL configuration key, and its package builders generate no hook files. Desktop installation already copies the full plugin into its cache, resolves legacy hook command paths, and sets the working directory for bundled stdio MCPs. The legacy hook and read-only card provide the behavioral baseline.

## Goals / Non-Goals

**Goals**

- Keep the detector, feedback instructions, and card implementation in shared Toolkit sources.
- Select the coaching targets and their presentation in one declaration. Package the resulting files through each host's native installer.
- Validate the upgrade with the existing plugin IDs and Anki configuration.

**Non-Goals**

- This rollout excludes coaching adapters for Claude Desktop 3P, DeepSeek Harness, and ChatGPT Web.
- Legacy plugin changes, automatic hook trust, and a new `chc config` key are outside this change.

## Decisions

### Put target selection on the hook

Use `ai-toolkit/hooks/language-coach/distribution.yaml` as the release source for the targets, with `markdown` as the plain-text option and an MCP ID as the card option.

```yaml
targets:
  chatgpt-desktop:
    feedback: language-feedback
  antigravity:
    feedback: language-feedback
  hermes:
    feedback: markdown
```

Keep the MCP definition, Node entry point, and card resource under `ai-toolkit/mcp/language-feedback/`. The hook declaration links the MCP into each card target, so the component needs no second list of targets. Standalone MCPs such as Anki continue to declare their own targets. This keeps the feedback format and dependency selection together and avoids two declarations drifting. `toolkit.yaml` keeps the release version and shared artwork. Published packages contain host-native files, while declarations remain in the source tree.

Extend package planning to resolve a selected hook, its adapter, and its declared companion before any write for that target. Validate supported target and transport, named dependency, and the allowed component-relative paths for scripts and resources. Distinguish local stdio and remote HTTP configuration in the plan. The read-only `language-feedback` tool needs no local URL or credential. Preserve the remote Anki address handling and allowlist when both servers are present. Include hook IDs and companion MCP names in plan output and counts in the human summaries.

### Share behavior through host-specific adapters

Move the English detection and prompt guidance into a shared Node module in the Toolkit source based on the legacy behavior. Keep adapter code responsible for reading the host input, emitting its expected output shape, and recognizing the first event for a user turn. The shared instructions preserve the original task. They request the existing versioned card payload on card targets and produce the same Markdown fallback across hosts.

| Target | Package and execution |
| --- | --- |
| ChatGPT Desktop | Emit `hooks/hooks.json` with `UserPromptSubmit` and add a local `language-feedback` entry to the existing `.mcp.json`. Reuse the existing local plugin install and cache path handling. Verify the hook in a fresh session after the user trusts it. |
| Antigravity Desktop | Emit root `hooks.json` with a `PreInvocation` handler. Read `lastUserInput` and gate injection to the first model invocation of the user turn. Verify that gating against a multi-tool turn and two separate turns with identical wording. Configure the local stdio server in `mcp_config.json` using the host's plugin-relative launch convention. |
| Hermes | Bundle a Node adapter in the existing portable Toolkit Git revision. After native installation succeeds, register the bundled command as a Hermes shell hook under `hooks.pre_llm_call` in the same profile's `config.yaml`. Read `extra.user_message` and return context for Markdown feedback. Use a bounded timeout and a command path inside the installed Toolkit. |

Hermes prefers a native `plugin.yaml` over a portable `plugin.json` when both are present. The portable loader reads `mcp.json` for Anki and does not import Python plugin code. Shell-hook registration keeps a single Toolkit installation and preserves that MCP binding. Insert or update only the Toolkit-owned entry with a YAML-aware edit and leave existing profile settings and hooks intact. An update without the coach removes only that entry. Use Hermes' normal per-hook consent and document how to disable that entry separately or allow it for the intended profile if the runtime cannot prompt.

A shared MCP Apps resource gives both card targets the same rendering code and payload without making the detector responsible for UI. Preserve the existing tool name and versioned payload. Use the standard MCP Apps resource and bridge for rendering and limit host-specific presentation metadata to the host that uses it.

[OpenAI plugin hooks](https://developers.openai.com/plugins/build/plugins#bundled-mcp-servers-and-lifecycle-hooks) · [Antigravity hooks](https://antigravity.google/docs/hooks/#preinvocation) · [Antigravity MCP Apps](https://antigravity.google/docs/mcp-apps) · [Hermes shell hooks](https://hermes-agent.nousresearch.com/docs/user-guide/features/hooks#shell-hooks)

## Risks / Trade-offs

- Antigravity calls the hook on each model invocation. Gate by the host's turn and invocation fields and test that identical text in distinct turns still receives feedback.
- A missing Node runtime, malformed hook payload, or adapter timeout can prevent coaching. Leave the task flow intact. If coaching qualifies and only card presentation is unavailable, put the feedback at the start of the final answer.
- ChatGPT Desktop may require trust after installation or after the hook definition changes. Hermes can also skip unapproved shell hooks. Report the host action and verify actual invocation separately from installation.
- Old CthuCodex and Toolkit hooks could both be enabled on a machine retaining the legacy plugin. Document the user-controlled cutover and verify with only the Toolkit hook active. The installer keeps the legacy plugin's cache and settings intact.

## Migration Plan

1. Stage the new Toolkit release with the existing per-target IDs and check the six package plans before installation.
2. Upgrade the three coaching targets through their existing installers. Complete each host's activation or trust steps and run a fresh-session check for positive, silent, and fallback cases.
3. To pause rollout, disable the Toolkit hook through the host where supported or redistribute the prior Toolkit release. For a Hermes rollback, remove the Toolkit-owned shell-hook entry if the rollback installer predates its management.
