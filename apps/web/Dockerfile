# 빌드 컨텍스트는 저장소 루트다: docker build -f apps/web/Dockerfile .
FROM node:26-bookworm-slim AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install -g --allow-scripts=pnpm "$(node -p "require('./package.json').packageManager")"
COPY apps/cron/package.json apps/cron/
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/database/package.json packages/database/
COPY packages/graphql/package.json packages/graphql/
RUN pnpm install --frozen-lockfile --filter '@nori/web...'
COPY tsconfig.base.json ./
COPY apps/web apps/web
# 빌드할 때 결과물에 박히는 값이다. 서버가 부를 API 주소는 실행할 때 API_URL로 준다.
ARG NEXT_PUBLIC_GRAPHQL_URL=http://localhost:4000/api/graphql
ARG SITE_URL=http://localhost:3000
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @nori/web build

FROM node:26-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
# standalone 결과에는 public이 들어가지 않는다.
COPY --from=build /app/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
