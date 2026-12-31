# Define the Go and TypeScript HTTP contract in OpenAPI

The [Web BFF and Go API](0006-web-bff-go-backend.md) roll out independently.
A change to a response can compile in Go and still break a running Web
image. Keep the wire contract in `contracts/openapi/` as OpenAPI 3.1.
Generate Go handler interfaces and models with `oapi-codegen` and TypeScript
types with `openapi-typescript`. Use `openapi-fetch` in `packages/api-client`.
Keep page-specific Server Functions private to the BFF.

## Consequences

Each API change starts with the contract. Pin the generators and check
generated output and compatibility in CI. Add optional fields first and
deploy a compatible provider before a consumer starts using them. Remove
old fields only after the previous consumers have left the rollback window.

Generation adds a build step. Static types cannot validate network input.
Validate requests at the Go boundary and exercise a generated client against
the running service, including error responses and request IDs.
