## 1. Baseline and source layout

- [x] 1.1 Capture the existing Toolkit `0.1.1` package contents for all six targets in isolation. Verify the baseline records each native manifest and the packaged `distribution-check` files.
- [x] 1.2 Add `distribution.yaml` beside `distribution-check/SKILL.md` and move its list of six targets and release reference there. Verify that `toolkit.yaml` contains the release version and target bindings and that the runtime skill and reference retain their bytes.
- [x] 1.3 Move `ai/cthu-ai-toolkit/` to `ai-toolkit/` and update CLI source lookup, test fixtures, the npm `files` entry, and README paths. Verify that the runtime source and packaged asset paths now point to `ai-toolkit/`.

## 2. Distribution planning

- [x] 2.1 Discover per-skill declarations and derive stable target plans. Verify subset selection, the shared ChatGPT target, omission of undeclared skills, and empty targets that leave existing plugins intact.
- [x] 2.2 Validate declarations, resources, and bindings. Verify actionable errors for unknown or duplicate target IDs, legacy central membership, invalid files or paths, and missing or unsupported bindings, while preserving isolated retries for target-specific failures.
- [x] 2.3 Feed the derived plans into the existing builders and CLI output. Verify that `--dry-run` lists the intended files and destinations without writes and that the source declaration stays outside each package.

## 3. Publication handoff and release equivalence

- [x] 3.1 Document the per-skill format and the existing ChatGPT handoff for exact `delete_paths`. Exercise the handoff with an isolated account update fixture and verify it removes the previously managed skill files, preserves unrelated files, and keeps the plugin identity.
- [x] 3.2 Build the six `distribution-check` packages at the baseline version in an isolated directory. Compare relative paths and extracted member bytes, including native manifests and the release marker, and record the result for each target. Run a six-target dry-run from the unpacked npm CLI to verify the relocated source is included and resolves outside the checkout.
- [x] 3.3 Run the affected CLI tests, typecheck, build, and `openspec validate apps-cli-declare-toolkit-targets-per-skill --strict`. Verify the existing plugin source and generated workflow skills are unchanged and document the packing checks without publishing or reinstalling the live plugins.

The new packages matched the `0.1.1` baseline from commit `27d30f8` in plugin identity, relative member paths, and SHA-256 of every member. The marker remained `CTHU_TOOLKIT_UPDATED_0.1.1_B9D4`.

| Target | Matching package members |
| --- | ---: |
| Codex | 3 |
| ChatGPT | 3 |
| Antigravity | 3 |
| Hermes | 3 |
| Claude Desktop 3P | 4 |
| DeepSeek Harness | 6 |

The unpacked npm CLI planned all six targets from outside the checkout. The affected CLI suite passed 25 tests and skipped one zsh completion test on Windows. The TypeScript check, CLI build, and strict OpenSpec validation passed. The verification used isolated package output and a simulated ChatGPT account update.
