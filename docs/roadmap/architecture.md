# Web and API boundaries

This is the target deployment for the [first five work items](README.md).
[ADR 0006](../adr/0006-web-bff-go-backend.md) explains the service boundary.
The existing Backend retains its access controls until cutover.

```text
Personal device
  -> HTTPS / restricted Traefik ingress
  -> apps/web (React + TanStack Start BFF)
  -> apps/api (Go, internal HTTP service)
  -> PostgreSQL
```

The [Web application](web.md) owns rendering, navigation, browser interactions
and aggregation for individual views. The [Go API](api.md) owns validation of
business operations, transactions, external integrations and business data.
Only Go gets business database credentials. Separate images let the two
services roll back independently while the API stays compatible.

## Single-user access

The first release has no application accounts, login, session store, roles
or tenant columns. Everyone who can reach the console can act as its owner.
Before enabling writes, verify access from a trusted device and denial from
an untrusted network. Keep TLS, same-origin protections for writes, input
validation and log redaction. Limit access to the Go service at the network
layer, including traffic from other workloads. A ClusterIP alone does not
restrict which pods can connect.

Give only the Web service a user-facing route. Keep probes, metrics and
diagnostic ingestion private. Reassess identity and network access before
supporting direct CLI or MCP clients, additional users or remote access.

## Contract and delivery

Follow [ADR 0007](../adr/0007-openapi-contract-first.md). Capture the
post-retirement probe responses, diagnostic event format, request ID header
and metric names before removing the old implementations. Keep the existing
operational paths. Omit checks for retired Agent capabilities.
Reserve `/api/v1/` for business operations and use stable operation IDs,
request correlation and problem details for new API errors.

Generate types for `packages/api-client` and Go handlers from the same
contract. Pin generators, check for stale output and incompatible changes,
and exercise serialization across both runtimes. Keep the TypeScript
generator's compiler dependency isolated from the Web build if necessary.

CthuTool builds and tests images for `cthutool-web` and `cthutool-api`.
CthuOps owns trusted ingress, workload network rules, database provisioning,
backups and image digest promotion.
Validate the Web-to-API path before moving the existing root route. Retain
the previous image digest and routing configuration for rollback.
