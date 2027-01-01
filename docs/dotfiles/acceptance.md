# Dotfiles acceptance

Run from the repository root with the project's Node, Bun and pnpm versions.

```sh
pnpm check:dotfiles
pnpm check:cli-dist
pnpm --filter @cthutool/cli exec bun test --timeout 120000 tests/unit/dotfiles.test.ts tests/unit/dotfiles-bootstrap.test.ts tests/integration/dotfiles-command.test.ts
```

Set `CHC_TEST_CHEZMOI` to an absolute chezmoi binary for the isolated renderer tests. The bootstrap launcher scenario requires a POSIX host with Git, SSH, Bash and npm.

On a disposable machine, confirm the hostname suggestion, preview both groups, deselect a file and check the confirmation list. Cancel once before approving changes. Verify installed tools, file contents and backups. Repeat the preview and check that verified items have cleared. Disconnect Notion and repeat `chc dotfiles diff --only config`.
