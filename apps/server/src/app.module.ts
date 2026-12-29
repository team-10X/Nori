import { fileURLToPath } from 'node:url';
import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { isDevelopment } from '#config';
import { formatGraphQLError } from '#errors';
import type { GraphQLContext } from './common/graphql-context.js';
import { AuthModule } from './auth/auth.module.js';
import { CommentsModule } from './comments/comments.module.js';
import { PlacesModule } from './places/places.module.js';
import { HealthController } from './health/health.controller.js';
import { HealthResolver } from './health/health.resolver.js';
import { DatabaseShutdown } from './prisma/database-shutdown.js';

const schemaFile = fileURLToPath(
  new URL('../../../packages/graphql/schema.graphql', import.meta.url),
);

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      // 개발할 때만 켜질 때마다 스키마 파일을 갱신한다. 테스트와 배포 환경에서는 메모리에서만 만든다.
      autoSchemaFile: isDevelopment ? schemaFile : true,
      sortSchema: true,
      useGlobalPrefix: true,
      graphiql: { url: '/api/graphql' },
      // 로그인 쿠키를 보내려면 응답도 필요하다.
      context: ({ req, res }: GraphQLContext) => ({ req, res }),
      formatError: formatGraphQLError,
      // Nest의 자동 변환은 예외의 원래 내용을 응답에 담으므로 끈다.
      autoTransformHttpErrors: false,
      includeStacktraceInErrorResponses: false,
    }),
    PlacesModule,
    AuthModule,
    CommentsModule,
  ],
  controllers: [HealthController],
  providers: [HealthResolver, DatabaseShutdown],
})
export class AppModule {}
