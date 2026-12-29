import {
  Body,
  Controller,
  type INestApplication,
  Logger,
  NotFoundException,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import {
  Args,
  Field,
  Int,
  ObjectType,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { z } from 'zod';
import { configureApp } from '#src/app.js';
import { AppModule } from '#src/app.module.js';
import { AppError, ERROR_CODE, type ErrorCode } from '#errors';

const SECRET = 'secret-db-password';

function sqlError(sqlState: string) {
  return Object.assign(new Error(SECRET), { sqlState });
}

const ERRORS: Record<string, () => Error> = {
  ...Object.fromEntries(
    Object.values(ERROR_CODE)
      .filter((code) => code !== 'INTERNAL_SERVER_ERROR')
      .map((code) => [code, () => new AppError(code, { cause: SECRET })]),
  ),
  details: () =>
    new AppError('BAD_USER_INPUT', { details: { rating: ['1~5'] } }),
  nestNotFound: () => new NotFoundException(),
  nestUnauthorized: () => new UnauthorizedException(),
  duplicate: () => sqlError('23505'),
  missingReference: () => sqlError('23503'),
  unknown: () => new Error(SECRET),
};

@ObjectType()
class ErrorTest {
  @Field(() => String)
  field: string;
}

@Resolver(() => ErrorTest)
class ErrorTestResolver {
  @Query(() => String)
  fail(@Args('kind', { type: () => String }) kind: string): string {
    throw ERRORS[kind]();
  }

  @Query(() => ErrorTest)
  parent() {
    return {};
  }

  @ResolveField(() => String)
  field(@Parent() _parent: unknown): string {
    throw new AppError('NOT_FOUND');
  }

  @Query(() => String)
  returnsNull() {
    return null;
  }

  @Query(() => Int)
  rate(@Args('rating', { type: () => Int }) rating: number): number {
    return rating;
  }
}

@Controller('validation-test')
class ValidationTestController {
  @Post()
  create(
    @Body({ schema: z.object({ rating: z.number().max(5) }) }) body: unknown,
  ) {
    return body;
  }
}

describe('API 에러', () => {
  let app: INestApplication;
  const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ValidationTestController],
      providers: [ErrorTestResolver],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });

  beforeEach(() => {
    log.mockClear();
  });

  afterAll(async () => {
    await app.close();
  });

  async function send(query: string, variables?: Record<string, unknown>) {
    const res = await request(app.getHttpServer())
      .post('/api/graphql')
      .send({ query, variables });
    expect(res.text).not.toContain(SECRET);
    expect(res.text).not.toContain('stacktrace');
    return res.body;
  }

  async function errorOf(query: string, variables?: Record<string, unknown>) {
    const { errors } = await send(query, variables);
    expect(errors).toHaveLength(1);
    return errors[0];
  }

  test.each<[string, ErrorCode]>([
    ['BAD_USER_INPUT', 'BAD_USER_INPUT'],
    ['UNAUTHENTICATED', 'UNAUTHENTICATED'],
    ['FORBIDDEN', 'FORBIDDEN'],
    ['NOT_FOUND', 'NOT_FOUND'],
    ['CONFLICT', 'CONFLICT'],
    ['EXTERNAL_SERVICE_ERROR', 'EXTERNAL_SERVICE_ERROR'],
    ['nestNotFound', 'NOT_FOUND'],
    ['nestUnauthorized', 'UNAUTHENTICATED'],
    ['duplicate', 'CONFLICT'],
    ['missingReference', 'BAD_USER_INPUT'],
  ])('%s 에러는 %s 코드로 전달한다', async (kind, code) => {
    const error = await errorOf(`{ fail(kind: "${kind}") }`);
    expect(error.extensions).toEqual({ code });
    expect(error.path).toEqual(['fail']);
    expect(log).not.toHaveBeenCalled();
  });

  test('문제가 된 항목을 details에 담는다', async () => {
    const error = await errorOf('{ fail(kind: "details") }');
    expect(error.extensions.details).toEqual({ rating: ['1~5'] });
  });

  test('모르는 에러의 내용은 숨기고 로그에 한 번 남긴다', async () => {
    const error = await errorOf('{ fail(kind: "unknown") }');
    expect(error.message).toBe('서버 내부 오류가 발생했습니다.');
    expect(error.extensions).toEqual({ code: 'INTERNAL_SERVER_ERROR' });
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).toMatchObject({ message: SECRET });
  });

  test('비어 있으면 안 되는 값이 비면 서버 오류로 전달한다', async () => {
    const error = await errorOf('{ returnsNull }');
    expect(error.extensions).toEqual({ code: 'INTERNAL_SERVER_ERROR' });
    expect(error.message).toBe('서버 내부 오류가 발생했습니다.');
    expect(log).toHaveBeenCalledTimes(1);
  });

  test('딸린 항목에서 난 에러에도 코드를 붙인다', async () => {
    const error = await errorOf('{ parent { field } }');
    expect(error.extensions).toEqual({ code: 'NOT_FOUND' });
  });

  test('입력값 검증에 실패하면 항목별 이유를 details에 담는다', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/validation-test')
      .send({ rating: 10 });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      success: false,
      message: '입력값 검증에 실패했습니다.',
      details: { rating: [expect.any(String)] },
    });
  });

  test.each([
    ['문법이 틀림', '{ health'],
    ['없는 항목', '{ nothing }'],
    ['맞지 않는 자료형', 'query ($r: Int!) { rate(rating: $r) }'],
  ])('요청문이 잘못되면 BAD_USER_INPUT이다: %s', async (_name, query) => {
    const error = await errorOf(query, { r: 'abc' });
    expect(error.extensions).toEqual({ code: 'BAD_USER_INPUT' });
  });

  test('정상 요청에는 에러가 없다', async () => {
    expect(await send('{ health }')).toEqual({ data: { health: 'ok' } });
  });

  test('GraphQL이 아닌 주소의 에러는 전과 같은 형식이다', async () => {
    const res = await request(app.getHttpServer()).get('/api/nothing');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: 'Cannot GET /api/nothing',
    });
  });
});
