---
title: CLI Architecture
description: Architecture boundary for the `chc` command-line tool.
---

`chc` is distributed through the repository root package and runs the built JavaScript bundle with Node.

## Command Boundary

Commands derive `CliContext` at the boundary, reserve stdout for JSON in `--json` mode, and write diagnostics to stderr.

## Install and Update

The GitHub installer keeps a source checkout, verifies the committed CLI bundle, and installs the root package globally. `chc source update --check` inspects the selected target without changing checkout files or the global command. `chc source update` safely updates that checkout and reinstalls only when its commit changes.

## Verification

`apps/cli/tests/unit/runtime.test.ts` covers command output and errors.
`apps/cli/tests/unit/cli-source-manager.test.ts` checks source switching and
failure recovery. See [CLI Commands](/reference/cli/) for flags and examples.
