# Keep the Web console in TanStack Start and business rules in Go

The [planned console](../roadmap/README.md) needs server rendering and
page-specific data aggregation. A future CLI client should be able to run
the same operations without depending on React routes. Use TanStack Start
in `apps/web` as the backend for frontend (BFF). Keep business validation,
transactions and integration code in one modular Go service in `apps/api`.
Only that service has access to the business database.

The first deployment serves one operator on a restricted home network.
Only the Web entry point accepts requests from the operator's devices.
Omit application accounts and sessions for this deployment. Keep the
existing Agent access controls in place for as long as that stack runs.

## Consequences

Two images can ship separately, at the cost of a network hop and a
[shared contract](0007-openapi-contract-first.md). A failed API call must
leave the console usable and traceable through a request ID.

Anyone who can reach the console can act as the operator. Verify ingress
and workload isolation before enabling writes. Revisit authentication
before admitting other users, direct clients or remote access.
