# Shadowsnexus

Open `/` for the service directory. Press `/` or Ctrl/Cmd+K to search
by service name, host or platform. Press Enter to open the first match
in a new tab and Escape to close search. The theme preference stays in this
browser. The CPU and memory strip expands the monitor. Use the pulse icon
in the header to check API and database readiness. Both panels open above
the directory. Press Escape or use the collapse button to close either one.
The old `/monitor` and `/status` bookmarks open the matching panel on `/`.

## Local setup

From the repository root, import an existing CthuOps Homepage ConfigMap once.

```sh
node scripts/import-homepage.mjs ../CthuOps/apps/host-services/homepage-config.yaml
pnpm dev:web
```

The importer reads the service list, writes `apps/api/homepage.local.json`
and refuses to overwrite an existing file. Alternatively copy
[homepage.example.json](../api/homepage.example.json) to that path and
replace the example addresses. Set `hosts` to an empty array to use only
local measurements. Keep this file private. Git and the Docker build
context exclude it. The server sends the names, group names and destination
URLs to the browser. Keep credentials out of these fields.

The development watcher loads this file when present and enables `LOCAL`
by default. Local metrics describe the environment running Go, including
the filesystem at its drive root. Set `HOMEPAGE_LOCAL_METRICS=0` to disable
them. Without configuration, the directory shows unavailable shortcuts.
Database access is optional for these screens.

## Serving on the home network

Mount the JSON file read-only and set `HOMEPAGE_FILE` on the API process.
Restart the process after changing the file. Outside development, local
collection is opt-in with `HOMEPAGE_LOCAL_METRICS=1`. Expose only the Web
entry point on the trusted network. This application has no login. Switching
the existing CthuOps ingress is a separate deployment step.

- `GET /api/v1/home` reads the latest snapshots. Go checks configured
  `monitor` URLs every 30 seconds, with six concurrent requests and a
  three-second timeout per check. It validates TLS and stops at redirects.
  Success, redirects, HTTP 401 and HTTP 403 count as reachable. The number
  measures response time from Go to the response headers. Services with
  only an `href` show an external-link arrow. A failed probe leaves the link
  usable. A directory refresh failure preserves previously loaded links in
  the current view and clears the old latency readings.
- `GET /api/v1/monitor` returns the first configured host by default.
  Supply a configured `host` name and `minutes` of 5, 15, 60 or 1440 to include
  history, cores and Pod details. Omitting the window returns a compact
  summary. The browser refreshes every five seconds. Pausing freezes the view.
  Selecting another host or window resumes it. Readings at or above 90%
  CPU, memory or disk usage trigger an inline warning. There are no external
  notifications.
- Local sampling runs every five seconds. CPU and throughput need two
  samples. Remote hosts use a fixed Prometheus instant query every 15 seconds.
  Each API process retains up to 24 hours in memory. History starts empty
  after a restart and is downsampled to the last observation per chart bucket.
  Older gaps stay empty. Current samples expire after 45 seconds.

## Remote measurements

Each entry in `hosts` needs a unique display name, a private Prometheus base
URL accessible by Go and a node_exporter `instance` label. Reserve `LOCAL`
for development. The first configured host appears in the header. The URL
must accept the query directly without a login redirect. Metric selectors
and URLs are configured server-side.

The query reads target `up`, idle CPU time, total and available memory,
root filesystem capacity, disk counters and network counters from Linux
node_exporter. The optional `node` value must match the Kubernetes node
label on cAdvisor series for CPU usage and memory working set. The panel
combines the top ten Pods for each metric by namespace and Pod name.
A Pod outside a metric's top ten has a gap for that metric. Sorting changes
the trend column. Missing collectors or fields produce dashes. Provisioning
the exporters and Prometheus remains an infrastructure task.

## Verification

After building Web, run `pnpm --filter @cthutool/web e2e` for the
controlled directory, search, layout, recovery and monitoring scenarios.
Run again with `E2E_LOCAL=1` to exercise a real Go process, the generated
client, local host measurements and the BFF on loopback. Neither suite uses
the private directory file.
