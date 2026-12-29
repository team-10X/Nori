import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { User } from '../../users/user.model.js';
import type { GraphQLContext } from '../graphql-context.js';

// LoginGuard가 확인한 회원. 가드 없이 쓰면 서버 오류로 알린다.
export const LoginUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): User => {
    const { user } =
      GqlExecutionContext.create(context).getContext<GraphQLContext>();
    if (!user) throw new Error('@LoginUser()는 LoginGuard와 함께 쓴다.');
    return user;
  },
);
