## 1. Toolkit source and release contents

- [x] 1.1 Add the isolated toolkit source and `toolkit.yaml`. Validate that the first release lists all six targets with only `distribution-check` and empty binding maps.
- [x] 1.2 Add `distribution-check` and its packaged reference. Verify that the expected marker appears in the reference, and that changing the reference yields a different marker in the next release.
- [x] 1.3 Implement target selection and package input validation using the shared skill tree. Verify that different target selections produce different contents and that missing skills, references, and required bindings identify the affected target before installation.

## 2. Target packaging and installation

- [x] 2.1 Build a stable Codex-only staging source and invoke the current Codex installer with a one-run source override. In an isolated home, verify the toolkit entry is installed and a pre-existing CthuCodex entry, cache, and saved source are preserved.
- [x] 2.2 Build the ChatGPT ZIP and document the authorized Plugin Creator handoff with the toolkit's own private plugin and guarded release updates. Verify the archive contents and the terminal's pending publication result without contacting the account in automated tests.
- [x] 2.3 Build the Antigravity plugin directory and integrate `agy` validation and installation. Verify argument forwarding, validation failure reporting, and the resulting installed plugin version.
- [x] 2.4 Package Hermes as an Agent Plugins bundle and install from a stable local Git source at a pinned commit. Verify the enabled plugin ID and the pinned revision that the installation used.
- [x] 2.5 Deploy the Claude 3P plugin with `auto_install` and `version.json`. Verify the exact destination, permission failure, and pending sync result using an isolated destination before any live elevated deployment.
- [x] 2.6 Build a DSH npm bundle with the toolkit skill provider. Verify the resulting tarball, the intended profile, and the native plugin manager's enabled state.

## 3. CLI and distribution results

- [x] 3.1 Register `chc ai-toolkit distribute` and `status` through shared command discovery. Verify help, completion, single-target selection, and `--target all`.
- [x] 3.2 Use the same plan for preview and execution and retain per-target results. Test the read-only preview, valid `--json` output, partial failure handling, and a retry limited to one target.
- [x] 3.3 Document how to change `toolkit.yaml`, distribute a release, and check pending publication or sync. Check the examples against the actual command help and the supported publication and installation entry points.

## 4. Release verification

- [x] 4.1 Verify the worktree context and run the affected CLI tests, typecheck, and build checks. Run `openspec validate apps-cli-add-cthu-ai-toolkit --strict` and confirm the protected business plugin and generated agent workflows have no changes.
- [x] 4.2 Distribute the first release and explicitly invoke `distribution-check` in a new session on local Codex, ChatGPT web and desktop Chat, Antigravity, Hermes, Claude 3P Chat or Cowork, and DeepSeek Harness. Record the observed marker and retain any unverified target as pending.
- [x] 4.3 Distribute the second version and verify the changed marker and retained plugin identity on each target. Repeat distribution and verify there is one toolkit installation per target. Compare CthuCodex source, marketplace entry, enabled setting, cache versions, and default install source, and confirm the existing `cthu-chat` release ID matches the baseline.

The packaged markers were `CTHU_TOOLKIT_FIRSTRUN_0.1.0_7F2C` and `CTHU_TOOLKIT_UPDATED_0.1.1_B9D4`. Marker verification used explicit invocations in fresh sessions.

| Target | 0.1.0 | 0.1.1 |
| --- | --- | --- |
| Local Codex | Marker verified | Marker verified |
| ChatGPT web Chat | Marker verified | Marker verified after updating the same private account plugin |
| ChatGPT desktop Chat | User confirmed the invocation worked | User confirmed the invocation worked after the account plugin update |
| Antigravity | Marker verified in `agy` | Marker verified in `agy` and Antigravity Desktop |
| Hermes | Marker verified | Marker verified |
| Claude Desktop 3P | Marker verified | Marker verified |
| DeepSeek Harness Desktop | Marker verified | Marker verified after reinstalling the same bundle ID through the app |

Repeating distribution found one Toolkit entry in each local host. The ChatGPT archive rebuilt byte-for-byte, and the account inventory contained one Toolkit entry with the original plugin ID and the new release ID `pluginrel_6b138ca39ddc8191a838e925572b1eaf`. The CthuCodex marketplace entry, enabled setting, 51 cached file hashes, and absent saved source matched the baseline. `cthu-chat` remained on release `pluginrel_6b0515e399408191b4ff9498dbc9dbd4`.

The Node build, six-target preview from the npm archive, TypeScript check, and strict OpenSpec validation passed. The full CLI suite with the pinned Bun version reproduced the same 32 Windows test failures on the unchanged baseline.
