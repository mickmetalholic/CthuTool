## Why

The existing CthuCodex English coach is packaged in the legacy ChatGPT Desktop plugin. Cthu AI Toolkit needs a single place to maintain English detection and correction while letting each supported host use its own hook and feedback format.

## What Changes

- Add a shared English coach under `ai-toolkit/hooks/language-coach/` with one distribution declaration and host-specific adapters.
- Distribute automatic coaching to ChatGPT Desktop, Antigravity Desktop, and Hermes in the first release. The two desktop targets bundle the same local feedback MCP and card. Hermes uses Markdown.
- Resolve the `language-feedback` MCP as a dependency of the hook on card targets. Keep standalone MCP target selection under each standalone server's distribution declaration.
- Use the existing `chc ai-toolkit distribute` flow and extend its preview and status to include selected hooks. Preserve the existing Toolkit plugin identities and Anki bindings.

## Capabilities

### New Capabilities

- `apps-cli-ai-toolkit-language-coach` defines automatic English coaching, feedback on the selected hosts, and fallback when a card cannot be presented.

### Modified Capabilities

- `apps-cli-ai-toolkit-distribution` adds per-hook target selection, hook-owned MCP dependencies, and hook visibility in distribution previews and status.

## Impact

The change affects Toolkit source declarations, CLI planning and packaging, host-specific hook adapters, the local read-only feedback MCP, and Toolkit verification and documentation. First-release acceptance covers ChatGPT Desktop, Antigravity Desktop, and Hermes. Claude Desktop 3P, DeepSeek Harness, and ChatGPT Web retain their current Toolkit contents. The existing CthuCodex plugin and the DeepSeek English coach retain their current source and installation.
