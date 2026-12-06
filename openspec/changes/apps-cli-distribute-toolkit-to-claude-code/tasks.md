## 1. Claude package outputs

- [x] 1.1 Build Desktop organization and Code-compatible plugin variants from the same `claude-3p` selection, version, Anki skill, and MCP bridge; verify both generated packages contain matching component content and valid host-specific manifests.
- [x] 1.2 Generate and validate a stable Toolkit-owned local Claude marketplace that references the Code package; verify package and marketplace validation with the installed `claude` CLI.

## 2. Native Code installation and upgrades

- [x] 2.1 Add user-scope Code installation through native Claude marketplace and plugin commands with collision checks; verify a fresh isolated Claude configuration has one enabled Toolkit plugin and leaves unrelated entries intact.
- [x] 2.2 Add marketplace refresh, in-place upgrade, and repeat-run handling; verify an isolated installation advances to a newer Toolkit version under the same identity and a repeat run creates no duplicate.
- [x] 2.3 Handle missing Claude CLI, unsupported CLI behavior, native command failures, and Anki address validation without discarding the Desktop result; verify each failure reports a Code-specific retry action and preserves unrelated Claude configuration.

## 3. Results and user output

- [x] 3.1 Record separate Desktop and Code outcomes under `claude-3p`, read older Desktop-only receipts, and inspect Code inventory for current status; verify success, pending, disabled, absent, and failed cases in status tests.
- [x] 3.2 Update `distribute`, `status`, `--details`, `--json`, and `--dry-run` rendering to show both Claude surfaces within one target; verify preview has no side effects and mixed outcomes remain visible in human and JSON output.

## 4. Integration and repository checks

- [x] 4.1 Run affected CLI tests, typecheck, and package build; verify the packaged CLI can distribute `claude-3p` from a checkout and npm installation source.
- [x] 4.2 On a real local Claude 3P setup, verify the Code plugin is enabled and its Anki skill and MCP are discoverable in a Code session, while Desktop still reaches its existing pending-sync or loaded state; record the observed version and any remaining manual confirmation.
- [x] 4.3 Run `openspec validate apps-cli-distribute-toolkit-to-claude-code --strict` and review the changed-file list; verify generated `.agents/skills` and `.zcode/skills`, the protected `codex/plugins/cthu-codex`, and neighboring OpenSpec changes are unchanged.
