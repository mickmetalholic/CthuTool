## Why

Script help needs to expose conversion options before running a bundled script.

## What Changes

- Render read-only script-specific help from optional bundled manifest metadata, including conversion flags, defaults, prerequisites, and examples.
- Preserve sample scripts, compatibility execution forms, and the JSON catalog.

## Capabilities

### Modified Capabilities

- `apps-cli-bundled-script-execution`: Read-only, target-specific script help using the discovered manifest catalog.

## Impact

CLI script manifests, help rendering, tests, and the committed CLI bundle.
