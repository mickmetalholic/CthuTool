## Context

The current `chc codex install` discovers and synchronizes every enabled plugin from its selected source. The CLI already supports a one-run source override. ChatGPT account publication uses an authorized Plugin Creator session. See [the proposal](proposal.md) for the release scope and [the distribution spec](specs/apps-cli-ai-toolkit-distribution/spec.md) for the behavior contract.

## Goals / Non-Goals

- Give one command group ownership of toolkit packaging, distribution, and reporting while leaving host installers responsible for native installation.
- Keep source identity, target identity, and release version stable across retries and updates.
- Reserve production MCP integrations, business skill migrations, and a standalone ChatGPT account publisher for follow-up work. The initial release needs no live tool binding.

## Decisions

### Own target selections in one manifest

Place the new source under `ai/cthu-ai-toolkit/`. Keep the release version and explicit target selections in `toolkit.yaml`, the skill in `skills/distribution-check/`, and host-specific packaging inputs alongside it. The package builder derives each platform's manifest from these inputs so membership changes are reviewed in one place. Checked-in OpenSpec workflows retain their existing ownership.

Each target declares `skills` and `bindings`. Use logical capability IDs for dependencies when a skill requires a tool, such as `anki-write`. A target then maps that capability to its actual MCP connection or platform app. Keep credentials in the host environment or account. All first-release maps are empty. Validate references and missing or unsupported required bindings before a target is installed. Concrete tool adapters can be added with the workflows that first use them.

### Delegate installation to each host

Keep **Cthu AI Toolkit** as the display name. Give local Codex and ChatGPT distinct IDs, `cthu-ai-toolkit-codex` and `cthu-ai-toolkit-chatgpt`, so the desktop client's local and account plugin entries can coexist. The other hosts can use `cthu-ai-toolkit` in their respective catalogs.

| Target | Packaging and installation |
| --- | --- |
| `codex` | Build a stable standalone source containing only the toolkit under `codex/plugins`. Pass that source through the existing one-run `--repo-root` override. The normal CthuCodex source and its discovery rules stay intact. |
| `chatgpt` | Stage a portable plugin ZIP. In an authorized session, create the private account plugin once and retain its plugin ID and current release ID for guarded updates. A terminal run can prepare the same ZIP and report pending publication. [Existing archive contract](../../../.agents/skills/chatgpt-plugin-exporter/references/packaging-and-upload.md) |
| `antigravity` | Build a native plugin directory and run `agy plugin validate --strict` and `agy plugin install`. If Windows denies the native installer's directory rename, deploy the validated package to the documented global plugin directory and verify it with `agy plugin list`. [Antigravity documentation](https://antigravity.google/docs/plugins#manual-plugin-installation) |
| `hermes` | Build an Agent Plugins directory. Use a stable local Git repository and pinned commits for same-machine validation, then install and enable the toolkit through Hermes. The local package stays reviewable without requiring a public catalog entry. [Hermes documentation](https://hermes-agent.nousresearch.com/docs/developer-guide/plugins#portable-agent-plugins-v1-packages) |
| `claude-3p` | Deploy the expanded directory to `C:\Program Files\Claude\org-plugins\cthu-ai-toolkit\` with `installationPreference: auto_install` and a release-matched `version.json`. Scope Windows elevation to the copy step. Confirm client discovery after sync. [Claude 3P documentation](https://claude.com/docs/third-party/claude-desktop/extensions#organization-plugins-admin) |
| `deepseek-harness` | Build a DSH npm bundle with a skill provider and install it into the intended profile. The installed DSH version reserves the `desktop` profile to the app, so stage its tarball for the desktop plugin manager and report pending install until the enabled bundle is observed. The native CLI handles other profiles. [DSH plugin manager](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/client/ui-plugin-manager/README.md) |

### Separate the plan, distribution result, and invocation evidence

Use the same resolved target plan for dry-run and execution. The dry-run reports the expected destination and inputs without creating artifacts or changing user state. Record each selected target's actual result and version. Use per-target execution so a failed host can be retried independently. Preserve the existing CLI JSON contract for automation. Keep publication and activation distinct from a successful fresh-session `distribution-check` result.

## Risks / Trade-offs

- Account publication may be unavailable from a plain terminal. Keep its result pending and publish the ZIP through the authorized connector when available.
- The Claude destination requires Windows administrator rights, and Claude loads a copied release on a subsequent sync. Report permission failure or pending sync with the exact target and version.
- Native installers may accept a package before their clients expose a skill. Verify discovery and invocation in a fresh session before recording the release as verified.

## Migration Plan

Build and verify `0.1.0` with the reference marker. Distribute `0.1.1` with a different marker under the same IDs, confirm the update in a fresh session, and repeat the distribution to check that it creates no duplicates. Check the existing CthuCodex entries and cache before and after the run. If the new release needs to be rolled back, use the target's supported reinstall or disable path for the toolkit ID and retain its prior artifact. Business migration can start after this verification in a separate change.
