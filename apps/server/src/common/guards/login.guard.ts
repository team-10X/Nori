import {
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { AppError } from '#errors';
import { readSessionToken } from '../../auth/session-cookie.js';
import { SessionService } from '../../auth/session.service.js';
import type { GraphQLContext } from '../graphql-context.js';

// 로그인이 필요한 쿼리와 뮤테이션에 @UseGuards(LoginGuard)로 붙인다.
// 쓰는 모듈의 imports에 AuthModule이 있어야 한다.
@Injectable()
export class LoginGuard implements CanActivate {
  constructor(
    @Inject(SessionService) private readonly sessionService: SessionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const graphql =
      GqlExecutionContext.create(context).getContext<GraphQLContext>();
    const user = await this.sessionService.findUser(
      readSessionToken(graphql.req),
    );
    if (!user) throw new AppError('UNAUTHENTICATED');
    graphql.user = user;
    return true;
  }
}
