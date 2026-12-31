# Own PostgreSQL migrations and typed queries in the Go API

The [Go service](0006-web-bff-go-backend.md) owns transactions. Keep
PostgreSQL schema changes in versioned Goose SQL migrations. Give sqlc
the same migration directory and the application's SQL queries to generate
Go accessors for pgx. Use pgxpool to bound concurrent connections. This
keeps each change to the schema and the SQL that uses it reviewable together.

## Consequences

The team maintains SQL explicitly, including dynamic filters, and runs
generation when a query or table changes. Database rows stay internal to
Go. Map them to the [HTTP contract](0007-openapi-contract-first.md) so
schema changes can ship independently of the console.

Run migrations once per deployment. Add schema changes that both the new
and previous API images can use, then remove obsolete structures after
the rollback window. A database outage makes the API unready while its
process stays live. See the [persistence plan](../roadmap/api.md).
