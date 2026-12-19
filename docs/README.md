# CthuTool Docs

This directory contains legacy cross-package source notes and shared assets.
The primary user-facing documentation lives in `../apps/docs/`.

Keep package-local development commands in the nearest package `README.md`, and
keep normative requirements in OpenSpec under `openspec/specs/`.

The browsable documentation site lives in `../apps/docs/` and provides the
user-facing deployment, installation, module usage, operations, architecture,
and reference reading paths.

## Map

| Document | Purpose |
| --- | --- |
| `../README.md` | Repository entry point: prerequisites, common commands, workspace layout, and documentation routing. |
| `../apps/docs/` | Astro Starlight documentation site for users, operators, architecture readers, and OpenSpec browsing. |
| `ai-tooling.md` | Committed OpenSpec Skills for Codex, Cursor, OpenCode, Pi, and ZCode; ownership and invocation reference. |
| `assets/cthutool-logo.png` | Repository logo used by the root README. |

## Related Docs

- `../apps/cli/README.md` documents package-local CLI development and command
  reference details.
- `../apps/backend/README.md` documents backend package startup and simple
  health checks.
- `../ai-toolkit/README.md` documents Cthu AI Toolkit distribution.
- `../openspec/specs/` contains the current capability requirements.

## Reading Routes

- User or operator: start with `../apps/docs/`.
- New contributor: start with `../README.md`, then read the package README for
  the area you are changing.
- CLI implementation work: read `../apps/cli/README.md` and the `apps-cli-*`
  OpenSpec specs.
