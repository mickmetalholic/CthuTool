# syntax=docker/dockerfile:1

# ── Builder stage ──────────────────────────────────────────────
FROM node:24-alpine AS builder
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
WORKDIR /app

# Install dependencies (cache layer)
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json tsconfig.json ./
COPY apps/backend/package.json apps/backend/
COPY scripts/install-git-hooks.mjs scripts/
RUN CTHUTOOL_DISABLE_GIT_HOOKS=1 pnpm install --frozen-lockfile

# Copy source and build workspace dependencies first, then backend
COPY apps/backend/ apps/backend/
RUN pnpm --filter @cthutool/backend build

# ── Production stage ───────────────────────────────────────────
FROM node:24-alpine
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
WORKDIR /app

# Copy only what's needed at runtime
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./


# Backend built output (outDir: ./dist/apps/backend)
COPY --from=builder /app/apps/backend/dist/apps/backend ./dist
COPY --from=builder /app/apps/backend/package.json ./

EXPOSE 3000

HEALTHCHECK --interval=10s --timeout=3s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "dist/main.js"]
