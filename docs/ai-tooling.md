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
| Repository authors | `.agents/skills/codex-skill-promoter` | Codex, Cursor, OpenCode, Pi |
| Repository authors | `.agents/skills/chatgpt-plugin-exporter` | Codex and compatible local agents with Plugin Creator tools |
| Repository authors | `.cursor/skills/commit`, `.cursor/skills/create-pull-request` | Cursor |
| `chc codex skills` | `codex/skills.manifest.json` | Codex user scope |
| Business plugin | `codex/plugins/cthu-codex` | CthuCodex plugin |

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

`chc codex skills` manages only user-scope, manifest-backed GitHub Skills.
Project skills and the CthuCodex business plugin have separate owners.

## Local Skill promotion

Invoke `$codex-skill-promoter` from a CthuTool checkout to review locally
authored Codex Skills and eligible local Hermes Skills for promotion.
The repository owns this maintenance workflow under
`.agents/skills/codex-skill-promoter`; it is not bundled with CthuCodex and
`chc codex install` does not install it. Selected promoted Skills still
target `codex/plugins/cthu-codex/skills`.

Discovery is read-only and independent of the caller's Git state. One
confirmed candidate selection authorizes an isolated task branch, implementation,
verification in Codex and Hermes, guarded original retirement, and one PR.
If either replacement cannot be loaded, originals remain active and the run stops.

## ChatGPT web plugin export

Invoke `$chatgpt-plugin-exporter` to review the repository's CthuCodex skills
for web Chat. It first looks for the existing `cthu-chat` plugin and compares its
installed skills with the repository. The review shows compatibility,
dependencies, and proposed additions or updates. The repository plugin is
read-only input to this workflow.

When the existing private plugin and selected changes are clear, the skill
creates the update ZIP and export report, applies the update through Plugin
Creator, and verifies the resulting release. For a ZIP-only request, it returns
the archive and report. For a new plugin, it prepares a standalone archive.
Local stdio servers, CLI authentication, browser sessions, and
filesystem persistence do not transfer to Chat. Upload success and actual Chat
runtime verification are reported separately. This maintenance skill is not
bundled with CthuCodex or installed by `chc codex install`.
