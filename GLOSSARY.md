# CthuTool

CthuTool connects a local command-line tool and desktop runtime to a backend
and browser-based console.

## Language

### Runtime

**CthuTool Agent** — The local runtime that provides capabilities on a user's
machine. A coding assistant working on this repository is a **coding agent**.

**Backend** — The service that registers **CthuTool Agents** and coordinates
commands and browser sessions.

**Web console** — The interface for viewing agents and managing sessions
through the **Backend**.

### CLI

**CLI source** — The checkout that supplies the installed `chc` command. It can
be a main checkout, a linked Git worktree, or a **managed checkout**.

**Managed checkout** — A checkout maintained by `chc` for the remote source.

**Local anchor** — The remembered main checkout that `chc source use local`
returns to after a source switch.

### AI tooling

**Coding agent** — A tool such as Codex or Cursor that works on the repository.

**Project skill** — A workflow available to a **coding agent** in a particular
checkout. Its scope differs from a skill installed for a user across projects.

**CthuCodex** — The business plugin that distributes user-facing skills and
integrations independently of the repository's **project skills**.
