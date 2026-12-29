# 빌드 컨텍스트는 저장소 루트다: docker build -f apps/server/Dockerfile .
FROM node:26-bookworm-slim AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install -g --allow-scripts=pnpm "$(node -p "require('./package.json').packageManager")"
COPY apps/cron/package.json apps/cron/
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/database/package.json packages/database/
COPY packages/graphql/package.json packages/graphql/
RUN pnpm install --frozen-lockfile --filter '@nori/server...'
COPY tsconfig.base.json ./
COPY packages/database packages/database
COPY apps/server apps/server
RUN pnpm --filter '@nori/server...' build
# 운영 의존성과 @nori/database의 빌드 결과(dist)만 /out에 모은다.
RUN pnpm --filter @nori/server deploy --prod /out

# 마이그레이션은 서버 시작과 따로 실행한다(--target migrate). Prisma CLI는 여기에만 있다.
FROM build AS migrate
WORKDIR /app/packages/database
USER node
CMD ["./node_modules/.bin/prisma", "db", "migrate"]

FROM node:26-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4000
COPY --from=build /out/package.json ./
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /app/apps/server/dist ./dist
USER node
EXPOSE 4000
CMD ["node", "dist/main.js"]
