## 1. Codex package and binding

- [x] 1.1 Add the Codex `anki` binding and the `anki` skill declaration. Verify all-target preview selects the binding and skill for Codex only and preserves the `distribution-check` selection.
- [x] 1.2 Emit the Codex `.mcp.json` and manifest reference for the selected HTTPS binding. Verify the real endpoint is present in the Codex package, a missing or invalid binding fails planning, and the other five package payloads gain no skill or MCP files from this integration.
- [x] 1.3 Apply the tool allowlist under the Toolkit's Codex plugin configuration. Verify the installed plugin exposes just the listed tools and an isolated configuration with existing plugin and user-level MCP entries retains those entries across a repeat installation.

## 2. Note workflow and synchronization

- [x] 2.1 Add the `anki` skill's preflight for lookup, creation, and edits. Exercise current, normal-sync, failed, unknown, and full-sync statuses with a fixture and verify that collection operations wait for a valid starting point.
- [x] 2.2 Add schema lookup, duplicate detection, and targeted note edits. Verify that the requested deck and fields drive writes and an ambiguous write is checked before another write is attempted.
- [x] 2.3 Require immediate post-write synchronization. Verify a successful create or edit is followed by `sync`, a plain lookup has no post-write sync, a known full-sync requirement pauses, and retrying a failed post-write sync leaves the write call count unchanged.

## 3. Release verification

- [x] 3.1 Install the Toolkit into an isolated Codex profile and verify the bundled `anki` connection through read-only tool discovery or a version lookup. Verify the workflow call order and result reporting with an isolated MCP fixture, including a completed write followed by a failed or unexpected full sync.
- [x] 3.2 Document the Codex-only rollout and synchronization behavior, then run the affected CLI checks, build, typecheck, and `openspec validate apps-cli-add-toolkit-anki --strict`. Verify existing plugin files and generated OpenSpec skills retain their original contents.

## Verification record

- Codex CLI 0.169.0 loaded `cthu-ai-toolkit-codex:anki` from the `0.2.0` package in an isolated profile and exposed exactly the ten allowed tools from the HTTPS endpoint. A temporary marketplace with a unique name isolated this run from the existing Windows personal marketplace. A separate configured alias in that profile stayed independent from the plugin's `anki` binding.
- Six package builds and the built CLI preview kept `distribution-check` on every target. Only the Codex package contained the `anki` skill and its MCP declaration.
- An independent skill run recorded eight simulated collection traces. The cases covered a lookup on a current collection, normal sync before and after an add, an edit followed by a sync failure and retry, full and unknown preflight states, a failed preflight sync, an unexpected full download after an edit, and an add whose response timed out after the write. The sync retry never replayed a write. Live endpoint verification used tool discovery only.
- The affected CLI suite passed 30 tests with one platform-specific zsh skip. Skill validation, TypeScript checking, the CLI build, and strict OpenSpec validation passed.
