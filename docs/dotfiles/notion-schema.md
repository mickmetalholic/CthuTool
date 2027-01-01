# Live Dev Tools

CHC reads the two data source IDs and API version from [live.json](../../dotfiles/notion/live.json). Keep the integration token in the environment.

| Source | Fields used |
| --- | --- |
| Devices | Title, OS, Dev Tools relation |
| Dev Tools | Title, State, Checks, Runtime, platform Install, platform Package and platform Aliases |

CHC follows the device page ID across renames. It considers compatible devices only, reads every page and relation cursor, and joins by page ID. Missing, inactive, duplicate or inaccessible linked tools block the software plan. The Apps relation is outside this workflow.

Only fixed local adapters interpret supported manager names and validated package IDs. Probe text contributes executable names. Commands in guidance, shell fragments and arbitrary URLs are never evaluated. Unsupported installation methods need manual review. Extra entries cover detected software from the accessible library and are informational.

Each preview queries Notion directly. CHC writes neither inventory snapshots nor Notion pages. Software belongs in Dev Tools, and rendering policy belongs in Git templates.
