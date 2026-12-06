## Context

The DeepSeek Harness target already installs a native Toolkit bundle with a skill provider and an Anki MCP. An isolated DeepSeek Harness 0.2.2-rc.5 Web profile rendered the unmodified Toolkit HTML with dsh-mcp-apps 0.3.1. The desktop shell and browser use variants of the same client, with separate profiles.

## Goals / Non-Goals

**Goals**

- Use the shared detector, instructions, feedback MCP, and HTML under the existing Toolkit plugin ID.
- Register coaching for the first model step of an original user turn. Preserve the normal turn and offer the common Markdown fallback when presentation is unavailable.
- Install the necessary renderer through the package and keep Anki and the previous coach's data intact through cutover.

**Non-goals**

- Porting the previous coach's card component, separate assessment request, or stored assessment format.
- Modifying CthuCodex or the generated OpenSpec skills.

## Decisions

- Select DeepSeek Harness in the existing hook distribution file. Keep its turn adapter small and invoke the same `coach.mjs` as the other targets.
- Use a pinned general MCP Apps dependency. Register its backend and client from the Toolkit bundle and resolve the feedback server script relative to the installed package.
- Treat disabling the standalone coach as a separate cutover step after acceptance. Keep saved feedback available for rollback.

## Risks / Trade-offs

The renderer depends on DeepSeek Harness client APIs. Test plugin loading, card rendering, and packaged paths on the supported release. Clipboard behavior depends on the host sandbox. The shared UI can select the suggested wording for manual copying.
