# Recovering from a partial apply

1. Inspect failed or skipped items. Refresh inventory and resolve missing prerequisites first. Recheck PATH after an installation.
2. If home files changed since preview, inspect the new diff. Use `chc dotfiles add <path>` to adopt a local version or merge a template. Review Git before sharing the change.
3. For an overwritten file, the verified outcome lists its private JSON backup. Inspect the recorded target and restore the previous content and permissions after reviewing any newer edits.
4. To correct a device, use `chc config set dotfiles.device`. To switch templates, change `chc.source` and start CHC again. Rerun `chc dotfiles diff` before retrying. Previously installed software stays in place.
