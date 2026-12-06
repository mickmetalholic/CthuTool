## Context

`planToolkitTarget` already turns a target selection into a package plan. The native format builders consume that plan, so the source layout can move to per-skill declarations at the planner boundary. The archived `0.1.1` release provides a baseline for comparing package contents. The ChatGPT account updater overlays archive files onto the current release.

## Goals / Non-Goals

The same skill directory supplies its runtime instructions and distribution inputs. The packaging-only fields stay outside the installed skill. This change uses the existing target and binding vocabulary and reserves business skill migration and new MCP adapters for separate changes.

## Decisions

### Give the Toolkit a dedicated source root

Use top-level `ai-toolkit/` as the directory for the Cthu AI Toolkit distribution sources. The name matches the `chc ai-toolkit` command. Move `toolkit.yaml`, `skills/`, and the DeepSeek Harness provider together. The CLI resolves `ai-toolkit/` from the CthuTool package root in both a source checkout and an installed npm package. Update the npm `files` entry, CLI test fixture path, and README references with the move. Existing plugin IDs and the `~/.cthutool/ai-toolkit/` artifact and status directory retain their current values.

### Store distribution data beside each skill

Use `ai-toolkit/skills/<name>/distribution.yaml`. Keeping the typed lists in a separate file lets the CLI copy `SKILL.md` byte-for-byte and keeps CthuTool packaging rules independent of host skill parsers. Only directories with a declaration participate. The `targets` field is a nonempty list of unique target keys. The optional `resources` and `requires` lists default to empty.

The initial declaration at `ai-toolkit/skills/distribution-check/distribution.yaml` will be:

```yaml
targets: [codex, chatgpt, antigravity, hermes, claude-3p, deepseek-harness]
resources:
  - references/release.md
```

`toolkit.yaml` keeps the release `version` and each target's `bindings` mapping. The repository moves the centralized skill definitions and per-target lists in the same commit. The loader reports the migration when it encounters either legacy field, including in a mixed manifest, so a stale list cannot silently change package membership.

### Derive the existing target plans

Scan the Toolkit's immediate skill directories and load their declarations in stable name order. Validate the declaration shape and its target keys before planning. A declaration that cannot be read or assigned safely blocks the run with its path. Once the target list is known, report missing skill files, invalid resource paths, and missing or unsupported bindings against the affected skill and target. Preserve the current containment checks and allow unaffected target plans to proceed after target-specific failures.

For each selected target, collect its opted-in skills and the union of their declared binding names. Resolve those names using that target's `bindings` table and retain existing support checks. The six production target plans continue to use empty binding selections for `distribution-check`. An empty target reports that it has no selected skills and leaves its installed or published package alone.

### Describe removed files in the existing ChatGPT handoff

Build the new ZIP from the current plan. For a release that drops a skill, compare the previously managed skill file inventory with the new ZIP and cross-check the exact paths against the current private Toolkit release before issuing the update. Pass the removed paths as `delete_paths` with the observed release ID. Preserve account-added files and generated compatibility metadata, and verify the removed paths are absent from the new release. Require the previous managed inventory to distinguish a removal from an account-only file. This check belongs in the existing authorized publishing handoff, while the terminal still stages the ZIP.

## Risks / Trade-offs

- Moving membership into directories can turn a missing declaration into an omitted skill. The migration compares the six target payloads against `0.1.1`, and dry-run shows the resolved skill list for future changes.
- Archive timestamps and compression settings can differ across builders. Compare extracted relative paths and member bytes for each target at the same version. The comparison also checks native manifest identities and excludes `distribution.yaml` from all plugin payloads.
- The existing main spec Purpose refers to a single selection manifest. Update the Purpose directly when syncing this change, since an existing capability keeps its Purpose during delta merge.

## Migration Plan

1. Capture an isolated `0.1.1` package baseline before moving or converting the source.
2. Move the source to `ai-toolkit/`, add the declaration for `distribution-check`, update the loader, package inventory and documentation, and remove the replaced fields from `toolkit.yaml` together. Keep the reference bytes and release version for comparison.
3. Compare all six packages and exercise target subsets and publication removal with fixtures. Verify the unpacked npm CLI resolves the relocated source. Use isolated output paths and an account update fixture for these checks.
4. Roll back the directory move, manifest conversion, and planner change together. Equivalent package contents allow the installed `0.1.1` release to remain in place.
