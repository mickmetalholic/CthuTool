FROM node:26.15.1-bookworm-slim AS build
WORKDIR /src
RUN npm install --global pnpm@9.15.4
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY scripts/install-git-hooks.mjs scripts/
COPY apps/web/package.json apps/web/
COPY packages/api-client/package.json packages/api-client/
RUN CTHUTOOL_DISABLE_GIT_HOOKS=1 pnpm install --frozen-lockfile
COPY apps/web/ apps/web/
COPY packages/api-client/ packages/api-client/
RUN pnpm --filter @cthutool/web build

FROM node:26.15.1-bookworm-slim
WORKDIR /app
COPY --from=build /src/apps/web/.output ./.output
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
