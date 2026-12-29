# 빌드 컨텍스트는 저장소 루트다: docker build -f apps/cron/Dockerfile .
FROM node:26-bookworm-slim AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install -g --allow-scripts=pnpm "$(node -p "require('./package.json').packageManager")"
COPY apps/cron/package.json apps/cron/
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/database/package.json packages/database/
COPY packages/graphql/package.json packages/graphql/
RUN pnpm install --frozen-lockfile --filter '@nori/cron...'
COPY tsconfig.base.json ./
COPY packages/database packages/database
COPY apps/cron apps/cron
RUN pnpm --filter '@nori/cron...' build
# 운영 의존성과 @nori/database의 빌드 결과(dist)만 /out에 모은다.
RUN pnpm --filter @nori/cron deploy --prod /out

FROM node:26-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /out/package.json ./
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /app/apps/cron/dist ./dist
USER node
# 한 번 실행하고 끝난다. 다른 작업은 명령을 바꿔 실행한다.
CMD ["node", "dist/scripts/sync-daily.js"]
