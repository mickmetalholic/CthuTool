## Why

DeepSeek Harness currently uses a separate English coach with its own model request and card UI. Distributing the Toolkit coach to DeepSeek Harness lets it share the existing rules and feedback card.

## What Changes

- Enable English coaching in the existing DeepSeek Harness Toolkit package.
- Reuse the Toolkit feedback MCP and HTML through a general MCP Apps host. Use the common Markdown format when the card tool is unavailable.
- Document how to switch off the old coach after desktop acceptance while retaining its data.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `apps-cli-ai-toolkit-language-coach` adds DeepSeek Harness as a card target and defines the cutover from the separate coach.

## Impact

Toolkit hook declarations and the DeepSeek Harness package builder change. The package gains a pinned generic MCP Apps renderer. The existing Toolkit package identity and Anki binding are retained.
