# AI Tooling Reference

## Everyday development

Follow [AGENTS.md](../AGENTS.md). Fix a clear bug with a reproducer and a
regression test. For a feature that spans sessions, capture the outcome in
[GitHub Issues](agents/issue-tracker.md) and link it from the PR. Use the
[glossary and ADR conventions](agents/domain.md) for shared terminology and
long-lived design decisions.

## Workspace skills

The parent workspace owns the shared engineering skills, version pins and
installation. Start the agent there to use them. For a standalone checkout,
follow [AGENTS.md](../AGENTS.md) directly. Keep issue drafts local unless
publication is authorized, including when using a workspace skill.

Older checkouts can have untracked third-party copies in `.agents/skills/`.
Review them before staging changes. Keep those copies out of commits.

## Skill ownership

| Owner | Path | Consumers |
| --- | --- | --- |
| Repository authors | `.agents/skills/publish-chatgpt-plugin` | Codex and compatible local agents with Plugin Creator tools |
| Repository authors | `.cursor/skills/commit`, `.cursor/skills/create-pull-request` | Cursor |
| Business plugin | `cthuagent/` | CthuAgent hosts |

Codex, Cursor, OpenCode, Pi and Reasonix discover project skills under
`.agents/skills/`. Pi requires project trust. Keep machine-local Reasonix
settings out of Git. Use `AGENTS.md` for project policy across hosts.

Git hooks remain for commit checks. `pnpm setup:git-hooks` installs them after
`pnpm install --ignore-scripts` if desired; no hook regenerates Skills.

## Other Skills

UI/UX Pro Max is not installed by default. To opt in explicitly:

```bash
npx skills add nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max -a codex -a cursor -a opencode
```

## Toolkit distribution

Use `chc agent distribute` for the five local CthuAgent targets. See [distribution and Web publication](../apps/cli/README.md#cthuagent).

Use `$publish-chatgpt-plugin` to update the existing private ChatGPT Web
app from this checkout. Keep its app-owned connection and presentation.
The [repository skill](../.agents/skills/publish-chatgpt-plugin/SKILL.md)
uses the shared planner directly, verifies the Plugin Creator update and records
the publication. Use `$publish-chatgpt-plugin preview` for a read-only plan.
