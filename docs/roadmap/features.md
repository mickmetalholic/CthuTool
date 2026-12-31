# Future work

These are candidates beyond the [initial platform](README.md). The [directory and monitor](../../apps/web/HOMEPAGE.md) implement the first
workflow. Add shared UI or scheduling infrastructure as new workflows require it.
Capture the user's action, the expected result and a recoverable failure
in the corresponding issue.

| Candidate | Decision that would justify starting |
| --- | --- |
| Shared preferences | Multiple screens need to persist settings across devices |
| Shared tables, forms and dialogs | Two screens repeat the same interaction |
| Learning dashboard, Anki, Logseq or Notion | Select one concrete workflow and identify where its data lives |
| NAS browsing and file management | Define reachable shares and which operations may change files |
| AI task monitoring | Identify an active task producer and the status data it can expose |
| River worker | A task needs durable retries or scheduling beyond an HTTP request |

## Later scaling decisions

Keep Go modules in one service until independent scaling, resource isolation
or release cadence justifies a split. Evaluate ConnectRPC for typed service
calls and NATS JetStream for durable cross-service events. Evaluate Redis or
Valkey when a measured workload needs shared caching. Add streaming updates
only when ordinary refreshes cannot meet a screen's latency needs.

Any additional client or wider network access requires a review of the
[single-user trust boundary](architecture.md). These candidates do not
authorize restoring retired services or modifying external data.
