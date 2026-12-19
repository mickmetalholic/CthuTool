## Why

Adding a skill to several Toolkit plugins currently means editing several target lists in `toolkit.yaml`. Keeping targets with each skill makes its distribution scope visible during review. A dedicated `ai-toolkit/` directory also makes the source for `chc ai-toolkit` easy to locate.

## What Changes

- Give each distributable Toolkit skill a `distribution.yaml` beside its `SKILL.md`. It declares target keys, packaged resources, and any required logical MCP binding names.
- Move the Toolkit source from `ai/cthu-ai-toolkit/` to the repository's top-level `ai-toolkit/`. Update the CLI source lookup and npm package contents to use the new location.
- Keep the Toolkit release version and target-specific binding definitions in `toolkit.yaml`. Derive each target's skill list from the per-skill declarations.
- **BREAKING for Toolkit source manifests**. Replace centralized skill definitions and `targets.<target>.skills` with the per-skill format in one repository update. Preserve the CLI commands and installed plugin identities.
- Use `distribution-check` to compare package contents for all six targets against the existing `0.1.1` baseline. Verify target filtering and the private ChatGPT update handoff with isolated test data.
- Keep the existing CthuCodex and CthuChat plugins outside this change. Their migration will have its own change.

## Capabilities

### New Capabilities

### Modified Capabilities

- `apps-cli-ai-toolkit-distribution`: Resolve package membership from each skill's distribution declaration and handle a removed skill in the existing publication workflow.

## Impact

- Toolkit source layout, CLI source lookup and planning, npm package contents, packaging checks, and distribution documentation.
- The in-repo `distribution-check` skill adopts the new declaration. Its runtime instructions, packaged reference, and release marker stay the same for the equivalence check.
- The six target adapters keep their native package formats. ChatGPT web and desktop Chat continue to use the same private account plugin.
