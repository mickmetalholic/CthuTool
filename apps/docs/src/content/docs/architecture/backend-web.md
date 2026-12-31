---
title: Backend and Web
description: Backend service and web console architecture boundary.
---

## Request path

The browser opens the React console. TanStack Start renders the initial status on the server with a fresh Query client. Manual checks and 30-second polling call the same server function. Only the BFF knows the API origin. A failed request shows a retry action.

The Go API serves [private operational endpoints](/reference/backend-apis/). It owns migrations, database access and future business operations. Only the Go service and the migration job need PostgreSQL credentials. The API and TypeScript client share `contracts/openapi/openapi.yaml`.

## Delivery

The Web and API images can roll out independently. Deploy compatible API changes before updating their consumers. See [Deployment](/deployment/) for access restrictions and promotion.

## Checks

`apps/api/internal/httpapi/server_test.go` covers the operational routes.
`apps/web/e2e/` covers SSR, recovery and a real PostgreSQL connection interruption.
