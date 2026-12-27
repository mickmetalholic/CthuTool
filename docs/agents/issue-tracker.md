# GitHub Issues

Track work in [mickmetalholic/CthuTool](https://github.com/mickmetalholic/CthuTool/issues).
Small changes can go directly to implementation. For work that spans sessions,
reuse an existing issue or draft one with a user-visible outcome and acceptance
criteria. Include a reproducer for bugs.

- Check the target with `gh repo view --json nameWithOwner`. Search open issues
  with `gh issue list --search "<keywords>"`. Read the issue and discussion with
  `gh issue view <number> --comments`.
- For `to-spec` and `to-tickets`, keep drafts in the conversation until publishing
  is authorized. Use the repository's `bug` or `enhancement` label when applicable.
  Skip `ready-for-agent` and other triage labels. PRs as a request surface: no.
- Publish an approved draft through GitHub or `gh issue create --title "<title>" --body-file <file>`.
  Link a parent and blockers using GitHub relationships where available.
  Otherwise write `Part of #123` and `Blocked by #124` in the child issue.
- Link changes with `Refs #123`. Use `Closes #123` only when the PR completes the
  acceptance criteria. Keep any pending manual checks visible in the handoff.

For an existing OpenSpec change, link to its directory and keep the task list
there. Avoid copying the same checklist into GitHub.
