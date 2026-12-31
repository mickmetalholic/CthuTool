# OpenSpec handoff

This one-time inventory covers the 72 capability files and eight active changes
at `a1f16ea`. The local annotated tag `archive/openspec-final` preserves the
same OpenSpec tree as `5ac3395`, including 147 archived changes. Read the
snapshot even after a checkout no longer carries those files with
`git show archive/openspec-final:openspec/specs/<capability>/spec.md`.

If the tag is unavailable in a clone, use `a1f16ea` in its place. The
migration is complete. The workflow instructions and transition notes below
describe the snapshot at that commit.

The inventory counts 528 requirement headings and 1,434 scenario headings.
Each row links to a representative check or owner. This is a capability-level
review. A passing test does not establish coverage of every scenario.
Keep this snapshot fixed. Track new work through [the development workflow](../AGENTS.md).

## Disposition of the eight changes

| Change | Handoff |
| --- | --- |
| `add-cthu-codex-language-feedback-ui` | [Issue #103](https://github.com/mickmetalholic/CthuTool/issues/103) tracks the remaining real-host acceptance in task 5.4. The [browser harness](../apps/cli/tests/integration/language-feedback-mcp-server.test.ts) covers the card in isolation. |
| `apps-cli-fix-windows-codex-skills-spawn` | Missing from the main spec. Retain the [pinned argument fixture](../apps/cli/tests/fixtures/fake-skills-npx.ts) and [process diagnostics test](../apps/cli/tests/integration/cli-command-diagnostics.test.ts). |
| `apps-cli-improve-agent-usage` | Five requirements already match the main specs. Check [command discovery](../apps/cli/tests/unit/command-discovery.test.ts) and the [CLI skill](../codex/plugins/cthu-codex/skills/cthutool-cli/SKILL.md). |
| `apps-cli-remove-source-register` | Seven requirements match. Keep `register` out of public help and preserve the previous anchor after failed switching. See [ADR 0002](adr/0002-cli-source-selection.md). |
| `apps-cli-simplify-obsidian-agents` | The old adoption scenario conflicts with current behavior. Preserve occupied directories and request manual relocation. See [ADR 0003](adr/0003-obsidian-vault-ownership.md). |
| `apps-cli-streamline-source-selection` | Later lifecycle changes supersede parts of this proposal. [Command tests](../apps/cli/tests/integration/source-command.test.ts) reject `--bootstrap` and `register` while retaining `source status` and `source update`. |
| `apps-root-automate-ai-tooling-worktree-bootstrap` | Superseded by the committed snapshot. Replaying this change would reintroduce a checkout hook. |
| `apps-root-commit-openspec-skills` | Five requirements match. Keep the snapshot through this transition and isolate optional skill installation. See [ADR 0004](adr/0004-skill-installation-scopes.md). |

## Before retiring the old workflow

- Keep the three overlapping areas separate from bulk sync. The two source changes
  touch `apps-cli-source-switching`. The two tooling changes touch both
  `apps-cli-ai-tooling-standardization` and `apps-root-engineering-config`.
- Replace the adapter assertions in [hook tests](../tests/contract/git-hooks.test.ts)
  and the scoped proposal/archive steps in [archived Skill promotion](https://github.com/mickmetalholic/CthuTool/blob/ee76f6f58d6857ff179984cf8705da7e7d50af19/.agents/skills/codex-skill-promoter/SKILL.md)
  and its contract together. Preserve confirmation, narrow staging, replacement
  verification and reversible retirement.
- Update the [docs validation command](../apps/docs/package.json) and
  [index](https://github.com/mickmetalholic/CthuTool/blob/5ac33955529b088cb01e4533653fc4b0e516368a/apps/docs/src/content/docs/capability-specs/index.md) together.
  Keep route and link checks. Review remaining references before removing any files.
- Use [Notion live-test notes](notion-skill-live-tests.md) to distinguish verified
  operations from untested ones. The reference files below guide manual review.
  No live service writes or desktop acceptance are inferred from repository tests.

## Capability inventory

| Route | Count | How to read it |
| --- | ---: | --- |
| Test | 36 | A focused automated check exists for a key behavior. |
| Mixed | 14 | Automated checks cover part of the contract. A live host, release job or external service supplies additional evidence. |
| Manual | 16 | The primary evidence is an instruction or manual example. No direct automated end-to-end check was identified. |
| Transition | 6 | The spec contains superseded behavior or depends on the current OpenSpec workflow. Resolve that distinction before removal. |

### Agent and backend

| Capability | Route | Evidence | What to preserve or check |
| --- | --- | --- | --- |
| `apps-agent-environment-routing` | Test | [self-use-config.spec.ts](../packages/agent-runtime/src/self-use-config.spec.ts) | One self-use profile and its configured origin. Keep environment switching separate from self-use. |
| `apps-agent-local-bridge` | Test | [local-bridge.spec.ts](../packages/agent-runtime/src/local-bridge.spec.ts) | Loopback access, origin checks and one-time launch tickets. |
| `apps-agent-native-bootstrap-ui` | Mixed | [agent-setup/src/app_state.rs](../apps/agent-setup/src/app_state.rs) | Native origin verification and recovery. Exercise the wizard on the target OS. |
| `apps-agent-release-artifacts` | Mixed | [publication.spec.ts](../packages/agent-release/src/publication.spec.ts) | Publish verified bundles only. Signing and clean-host receipts need release infrastructure. |
| `apps-agent-runtime` | Test | [runtime-service.spec.ts](../packages/agent-runtime/src/runtime-service.spec.ts) | Agent readiness, exclusive ownership and clean shutdown. |
| `apps-agent-tray` | Mixed | [agent-tray/src/supervisor.rs](../apps/agent-tray/src/supervisor.rs) | Bounded restarts and exit. Check the menu and launch on a real desktop. |
| `apps-backend-agent-command-gateway` | Test | [agent-command-gateway.service.spec.ts](../apps/backend/src/modules/agent/command-gateway/agent-command-gateway.service.spec.ts) | Correlate commands while isolating transport details. |
| `apps-backend-agent-registry` | Test | [agent-registry.e2e-spec.ts](../apps/backend/e2e/agent-registry.e2e-spec.ts) | Registration, heartbeat and disconnection. |
| `apps-backend-browser-auth` | Test | [desktop-browser-runtime.service.spec.ts](../apps/backend/src/modules/browser/desktop-runtime/desktop-browser-runtime.service.spec.ts) | Preserve interactive authentication challenges. |
| `apps-backend-browser-content` | Test | [browser-content.service.spec.ts](../apps/backend/src/modules/browser/content/browser-content.service.spec.ts) | Restrict retrieval to allowed origins and handle blocked content. |
| `apps-backend-browser-public-api` | Test | [browser-public-api.service.spec.ts](../apps/backend/src/modules/browser/public-api/browser-public-api.service.spec.ts) | Route actions to the right session and close it safely. |
| `apps-backend-browser-service` | Test | [browser.service.spec.ts](../apps/backend/src/modules/browser/browser.service.spec.ts) | Keep workflow policy behind the browser facade. |
| `apps-backend-desktop-browser-runtime` | Test | [desktop-browser-runtime.service.spec.ts](../apps/backend/src/modules/browser/desktop-runtime/desktop-browser-runtime.service.spec.ts) | Translate browser operations and errors over the generic transport. |
| `apps-backend-douban-movie-info` | Test | [douban-movie-info.parser.spec.ts](../apps/backend/src/modules/douban-movie-info/douban-movie-info.parser.spec.ts) | Parse captured fixtures independently of live site access. |
| `apps-backend-image-ci` | Mixed | [ci-workflow.test.ts](../tests/contract/ci-workflow.test.ts) | PR build and publication boundaries. Publishing requires CI. |
| `apps-backend-observability` | Test | [metrics.e2e-spec.ts](../apps/backend/e2e/metrics.e2e-spec.ts) | Expose scrape-compatible metrics. |
| `apps-backend-single-user-agent-access` | Test | [agent-access.e2e-spec.ts](../apps/backend/e2e/agent-access.e2e-spec.ts) | Check operator and agent access from private peers. |
| `apps-backend-sites-config` | Test | [sites-config.service.spec.ts](../apps/backend/src/modules/sites-config/sites-config.service.spec.ts) | Centralize validated site configuration. |

### CLI

| Capability | Route | Evidence | What to preserve or check |
| --- | --- | --- | --- |
| `apps-cli-agent-contract` | Test | [runtime.test.ts](../apps/cli/tests/unit/runtime.test.ts) | Noninteractive execution, single JSON result and command errors. |
| `apps-cli-agent-lifecycle` | Mixed | [agent-lifecycle-service.test.ts](../apps/cli/tests/unit/agent-lifecycle-service.test.ts) | Lifecycle changes and rollback. Exercise user-session integration on each OS. |
| `apps-cli-ai-tooling-standardization` | Transition | [git-hooks.test.ts](../tests/contract/git-hooks.test.ts) | Keep the committed adapters and commit checks during transition. See ADR 0004. |
| `apps-cli-bundled-script-execution` | Test | [run-bundled-script.test.ts](../apps/cli/tests/unit/run-bundled-script.test.ts) | Preserve parsed script arguments and CLI context. |
| `apps-cli-codex-config` | Test | [codex-config-command.test.ts](../apps/cli/tests/integration/codex-config-command.test.ts) | Resolve the Codex root explicitly. |
| `apps-cli-codex-plugin-management` | Test | [codex-plugin-manager.test.ts](../apps/cli/tests/unit/codex-plugin-manager.test.ts) | Preserve plugin assets and surface cache lock failures. |
| `apps-cli-codex-skill-management` | Test | [codex-skills-manager.test.ts](../apps/cli/tests/unit/codex-skills-manager.test.ts) | Inventory, pinned backend, reviewed scope and lifecycle arguments. |
| `apps-cli-comic-conversion` | Test | [safe-output-and-cleanup.test.ts](../apps/cli/src/tests/scripts/convert-to-cbz/integration/safe-output-and-cleanup.test.ts) | Preserve existing outputs and clean up interrupted conversions. |
| `apps-cli-command-discovery` | Test | [command-discovery.test.ts](../apps/cli/tests/unit/command-discovery.test.ts) | Keep public help and completions aligned. |
| `apps-cli-cross-agent-skill-absorption` | Test | [codex-skill-promoter-scan.test.ts](https://github.com/mickmetalholic/CthuTool/blob/ee76f6f58d6857ff179984cf8705da7e7d50af19/apps/cli/tests/integration/codex-skill-promoter-scan.test.ts) | Read-only discovery and package provenance before any retirement. |
| `apps-cli-distribution-ci` | Mixed | [ci-affected-workflow.test.ts](../tests/contract/ci-affected-workflow.test.ts) | Select bundle-affecting paths. Packaging remains a CI check. |
| `apps-cli-dotfiles-host-binding` | Test | [dotfiles.test.ts](../apps/cli/tests/unit/dotfiles.test.ts) | Keep the bound source stable across CLI switches. |
| `apps-cli-dotfiles-notion-credentials` | Test | [dotfiles.test.ts](../apps/cli/tests/unit/dotfiles.test.ts) | Preserve the token cache on replacement failure. |
| `apps-cli-dotfiles-notion-sync` | Test | [dotfiles.test.ts](../apps/cli/tests/unit/dotfiles.test.ts) | Validate complete snapshots and recover interrupted publication. |
| `apps-cli-dotfiles-runtime` | Mixed | [dotfiles-command.test.ts](../apps/cli/tests/integration/dotfiles-command.test.ts) | Separate review from apply. Live host changes need host acceptance. |
| `apps-cli-machine-bootstrap` | Mixed | [dotfiles-bootstrap.test.ts](../apps/cli/tests/unit/dotfiles-bootstrap.test.ts) | Retry SSH onboarding safely. Clean machines require separate checks. |
| `apps-cli-observability` | Test | [cli-command-diagnostics.test.ts](../apps/cli/tests/integration/cli-command-diagnostics.test.ts) | Keep diagnostics off JSON stdout. |
| `apps-cli-obsidian-agents-link` | Transition | [obsidian-agents-topology.test.ts](../apps/cli/tests/integration/obsidian-agents-topology.test.ts) | Reject occupied directories. The old adoption scenario is obsolete. |
| `apps-cli-self-installation` | Mixed | [install-chc-powershell-script.test.ts](../tests/contract/install-chc-powershell-script.test.ts) | Verify launcher and bundle selection. Retain POSIX installer checks too. |
| `apps-cli-shell-completion` | Mixed | [completion-command.test.ts](../apps/cli/tests/integration/completion-command.test.ts) | Completion candidates and quoting. Check real profile loading in each shell. |
| `apps-cli-source-switching` | Transition | [cli-source-manager.test.ts](../apps/cli/tests/unit/cli-source-manager.test.ts) | Provision absent remote sources on selection. Explicit bootstrap is obsolete. |
| `apps-cli-update-experience` | Test | [self-update-manager.test.ts](../apps/cli/tests/unit/self-update-manager.test.ts) | Separate availability checks from updates and preserve local changes. |

### Documentation, workspace and Web

| Capability | Route | Evidence | What to preserve or check |
| --- | --- | --- | --- |
| `apps-docs-site` | Transition | [content.test.ts](../apps/docs/tests/content.test.ts) | Maintain document links. The capability index covers historical work only. |
| `apps-root-engineering-config` | Transition | [root-package-scripts.test.ts](../tests/contract/root-package-scripts.test.ts) | Preserve build and test contracts. OpenSpec setup checks are transitional. |
| `apps-runtime-structured-logs` | Test | [agent-runtime/src/observability.spec.ts](../packages/agent-runtime/src/observability.spec.ts) | Correlate events and redact local diagnostics. |
| `apps-web-agent-console` | Test | [agent-route-security.spec.ts](../apps/web/src/lib/agent-route-security.spec.ts) | Keep the bridge session confined to the trusted route. |
| `apps-web-observability` | Test | [observable-fetch.spec.ts](../apps/web/src/lib/observable-fetch.spec.ts) | Propagate request context and report transport failures. |
| `apps-web-project-shell` | Test | [shell.test.ts](../apps/web/tests/shell.test.ts) | Render the console and its backend health state. |

### CthuCodex and promotion

| Capability | Route | Evidence | What to preserve or check |
| --- | --- | --- | --- |
| `codex-plugins-cthu-codex-anki-mcp` | Mixed | [anki-mcp-server.test.ts](../apps/cli/tests/integration/anki-mcp-server.test.ts) | Protocol and note operations. Live collection and browser review need a host. |
| `codex-plugins-cthu-codex-cli-skill` | Manual | [cthutool-cli/SKILL.md](../codex/plugins/cthu-codex/skills/cthutool-cli/SKILL.md) | Verify supported commands and permission boundaries in a user session. |
| `codex-plugins-cthu-codex-english-expression-skill` | Manual | [anki-create-english-expression-card/SKILL.md](../codex/plugins/cthu-codex/skills/anki-create-english-expression-card/SKILL.md) | Review card content and tags before note creation. |
| `codex-plugins-cthu-codex-japanese-sentence-skill` | Manual | [anki-create-japanese-sentence-card/SKILL.md](../codex/plugins/cthu-codex/skills/anki-create-japanese-sentence-card/SKILL.md) | Check sentence fields and tag selection. |
| `codex-plugins-cthu-codex-japanese-vocabulary-skill` | Manual | [anki-create-japanese-vocabulary-card/SKILL.md](../codex/plugins/cthu-codex/skills/anki-create-japanese-vocabulary-card/SKILL.md) | Check dictionary forms and tag selection. |
| `codex-plugins-cthu-codex-language-coach` | Mixed | [language-coach-hook.test.ts](../apps/cli/tests/integration/language-coach-hook.test.ts) | Test routing and silence separately from live UI delivery in [#103](https://github.com/mickmetalholic/CthuTool/issues/103). |
| `codex-plugins-cthu-codex-notion-album-skill` | Mixed | [album-metadata-resolver.test.ts](../apps/cli/tests/integration/album-metadata-resolver.test.ts) | Check resolver provenance separately from live music release writes. |
| `codex-plugins-cthu-codex-notion-animation-library-skill` | Manual | [references/animation.md](../codex/plugins/cthu-codex/skills/notion-manage/references/animation.md) | Verify credits, identity and preservation of personal fields. |
| `codex-plugins-cthu-codex-notion-app-vault-skill` | Manual | [references/apps.md](../codex/plugins/cthu-codex/skills/notion-manage/references/apps.md) | Limit membership edits to the requested app. |
| `codex-plugins-cthu-codex-notion-book-library-skill` | Manual | [references/books.md](../codex/plugins/cthu-codex/skills/notion-manage/references/books.md) | Verify edition identity, shared relations and personal notes. |
| `codex-plugins-cthu-codex-notion-channel-skill` | Manual | [references/channels.md](../codex/plugins/cthu-codex/skills/notion-manage/references/channels.md) | Check stable channel identity and preserve video relations. |
| `codex-plugins-cthu-codex-notion-comic-library-skill` | Manual | [references/comics.md](../codex/plugins/cthu-codex/skills/notion-manage/references/comics.md) | Check creators, reading data and cover handoff. |
| `codex-plugins-cthu-codex-notion-documentary-library-skill` | Manual | [references/documentaries.md](../codex/plugins/cthu-codex/skills/notion-manage/references/documentaries.md) | Check scope, catalog links and cover verification. |
| `codex-plugins-cthu-codex-notion-drama-library-skill` | Manual | [references/dramas.md](../codex/plugins/cthu-codex/skills/notion-manage/references/dramas.md) | Verify one record per season and preserve personal values. |
| `codex-plugins-cthu-codex-notion-game-library-skill` | Manual | [references/games.md](../codex/plugins/cthu-codex/skills/notion-manage/references/games.md) | Protect ownership relationships and personal play data. |
| `codex-plugins-cthu-codex-notion-knowledge-skill` | Manual | [references/knowledge.md](../codex/plugins/cthu-codex/skills/notion-manage/references/knowledge.md) | Check resource identity and verify scoped edits. |
| `codex-plugins-cthu-codex-notion-management` | Mixed | [set-cover.test.mjs](../codex/plugins/cthu-codex/tests/set-cover.test.mjs) | Cover helper only. Verify live schema, templates and containment separately. |
| `codex-plugins-cthu-codex-notion-movie-library-skill` | Manual | [references/movies.md](../codex/plugins/cthu-codex/skills/notion-manage/references/movies.md) | Check duplicates and protect personal values and cast relationships. |
| `codex-plugins-cthu-codex-notion-people-reference` | Manual | [references/people-organizations.md](../codex/plugins/cthu-codex/skills/notion-manage/references/people-organizations.md) | Reuse the correct entity type and preserve existing relations. |
| `codex-plugins-cthu-codex-persistent-task` | Manual | [persistent-task/references/examples-and-tests.md](../codex/plugins/cthu-codex/skills/persistent-task/references/examples-and-tests.md) | Exercise explicit activation, checkpoints and resumption on each host. |
| `codex-plugins-cthu-codex-skill-promoter` | Transition | [codex-skill-promoter-contract.test.ts](https://github.com/mickmetalholic/CthuTool/blob/ee76f6f58d6857ff179984cf8705da7e7d50af19/apps/cli/tests/integration/codex-skill-promoter-contract.test.ts) | Preserve confirmation and reversible retirement. This retired workflow required OpenSpec. |

### Shared packages

| Capability | Route | Evidence | What to preserve or check |
| --- | --- | --- | --- |
| `packages-agent-protocol` | Test | [agent-protocol/src/index.spec.ts](../packages/agent-protocol/src/index.spec.ts) | Keep lifecycle envelopes generic and redact credential metadata. |
| `packages-browser-client-sdk` | Test | [browser-client/tests/client.test.ts](../packages/browser-client/tests/client.test.ts) | Keep the SDK bound to the backend and surface errors consistently. |
| `packages-browser-runtime-protocol` | Test | [browser-runtime-protocol/src/index.spec.ts](../packages/browser-runtime-protocol/src/index.spec.ts) | Validate crawler actions, challenges and extraction descriptors. |
| `packages-config-browser-sites` | Test | [config/src/index.spec.ts](../packages/config/src/index.spec.ts) | Validate site configuration and exclude sensitive authentication data. |
| `packages-config-observability` | Test | [config/src/index.spec.ts](../packages/config/src/index.spec.ts) | Validate observability settings and redaction. |
