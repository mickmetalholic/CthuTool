# Internal HTTP contract

Edit [openapi.yaml](openapi.yaml) first. Preserve the operational paths
and request ID header. The JSON in [examples](examples/) is synthetic.
The service identifier and Prometheus prefix remain compatible with the
retired shell. New business operations should use /api/v1/.

Run the following at the repository root. Go downloads and caches the
pinned versions of oapi-codegen and sqlc on first use. The initial build
can take several minutes.

```sh
pnpm api:generate
pnpm --filter @cthutool/api-client check:generated
pnpm --filter @cthutool/api-client test
pnpm --filter @cthutool/api test
```

Track the TypeScript declarations, strict Go handlers and sqlc output.
CI checks regeneration and uses oasdiff against the PR base when a contract
exists there. The first version relies on the compatibility tests. See
[ADR 0007](../../docs/adr/0007-openapi-contract-first.md).

The pinned openapi-typescript generator is deprecated upstream. It runs as a development dependency against the repository contract only. Review a replacement before the next generator upgrade.
