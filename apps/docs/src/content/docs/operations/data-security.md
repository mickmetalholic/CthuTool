---
title: Data and Security
description: Ownership boundaries for deployment access and operational data.
---

CthuOps owns ingress and TLS configuration. Route external Web and Backend
traffic through Cloudflare Access and Tunnel. Keep deployment credentials in
CthuOps-managed secrets.

Keep credentials and private content out of request logs, telemetry fields,
and metric labels. See [Observability](/operations/observability/) for the
logging and metrics boundary.
