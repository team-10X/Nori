import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  DATABASE_URL: z.string().min(1),
  // 키는 쓰는 명령에서만 필요하므로 없어도 실행된다.
  TOUR_API_KEY: z.string().optional().default(''),
  // 한 번 실행할 때 TourAPI의 기능 하나를 부를 수 있는 횟수.
  // 개발용 키의 하루 한도는 기능마다 1,000번으로 본다.
  TOUR_API_CALL_LIMIT: z
    .string()
    .optional()
    .transform((limit) => limit || '950')
    .pipe(z.coerce.number<string>().int().positive()),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z
    .string()
    .optional()
    .transform((model) => model || 'gemini-3.5-flash-lite'),
});

const parseEnvironment = () => {
  try {
    return envSchema.parse({
      NODE_ENV: process.env.NODE_ENV,
      DATABASE_URL: process.env.DATABASE_URL,
      TOUR_API_KEY: process.env.TOUR_API_KEY,
      TOUR_API_CALL_LIMIT: process.env.TOUR_API_CALL_LIMIT,
      GEMINI_API_KEY: process.env.GEMINI_API_KEY,
      GEMINI_MODEL: process.env.GEMINI_MODEL,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const { fieldErrors } = z.flattenError(error);
      console.error('환경 변수 검증 실패:', fieldErrors);
    }
    process.exit(1);
  }
};

export const config = parseEnvironment();
