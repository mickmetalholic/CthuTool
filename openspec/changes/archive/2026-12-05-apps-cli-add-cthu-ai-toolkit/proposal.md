## Why

CthuTool needs a repeatable way to distribute its own skills as installable plugins across the AI tools in use. A first release with one verification skill can exercise packaging, installation, invocation, and updates before any business workflow is migrated.

## What Changes

- Introduce **Cthu AI Toolkit**, a standalone plugin with target-specific packages. The first release contains only `distribution-check` and its reference file.
- Use `toolkit.yaml` to declare the release version, the skills selected by each target, and the tool bindings those skills require. Every first-release target has an empty binding map.
- Add `chc ai-toolkit distribute --target <name|all>`, a read-only `--dry-run`, and `chc ai-toolkit status` to report the outcome for each target and support targeted retries.
- Cover local Codex, ChatGPT web and desktop Chat, Antigravity, Hermes, Claude Desktop on 3P, and DeepSeek Harness. ChatGPT uses one account package for both Chat surfaces.
- Verify a first install and in-place update through actual skill invocation. Keep the existing `cthu-codex` and `cthu-chat` plugins outside the release and migration scope of this change.

## Capabilities

### New Capabilities

- `apps-cli-ai-toolkit-distribution` provides a manifest-driven distribution and verification workflow for the Cthu AI Toolkit plugin across supported AI tools.

### Modified Capabilities

None.

## Impact

- `apps/cli` gains a public command group and uses the existing command discovery, output, and diagnostics contracts.
- Toolkit source and packaging inputs live in a separate repository directory. Target builds use the existing Codex installer, native host installers, Claude 3P directory deployment, and the authorized ChatGPT Plugin Creator flow.
- The existing CthuCodex source, registration, cache, and default install source remain the verification baseline. Business skill migration and live MCP integrations belong to subsequent changes.
