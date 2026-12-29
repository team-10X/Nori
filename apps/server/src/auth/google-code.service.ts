import { Injectable, Logger } from '@nestjs/common';
import { gaxios, OAuth2Client } from 'google-auth-library';
import { config } from '#config';
import { AppError } from '#errors';

const TIMEOUT_MS = 10_000;

@Injectable()
export class GoogleCodeService {
  private readonly logger = new Logger(GoogleCodeService.name);

  // 인가 코드를 Google ID 토큰으로 바꾼다.
  async exchange(code: string, redirectUri: string): Promise<string> {
    const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = config;
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
      throw new AppError('SERVICE_UNAVAILABLE');
    }

    const client = new OAuth2Client({
      clientId: GOOGLE_CLIENT_ID,
      clientSecret: GOOGLE_CLIENT_SECRET,
      transporterOptions: { timeout: TIMEOUT_MS },
    });
    const { tokens } = await client
      .getToken({ code, redirect_uri: redirectUri })
      .catch((error: unknown) => {
        const reason = googleErrorOf(error);
        // 코드가 틀렸거나, 만료되었거나, 이미 쓴 것이다.
        if (reason === 'invalid_grant') throw new AppError('UNAUTHENTICATED');
        // 패키지의 에러에는 비밀값과 코드가 들어 있어 이유만 남긴다.
        this.logger.error(`Google 인가 코드 교환 실패: ${reason}`);
        throw new AppError('EXTERNAL_SERVICE_ERROR');
      });
    // 동의 화면에서 openid 범위를 요청하지 않으면 ID 토큰이 없다.
    if (!tokens.id_token) throw new AppError('UNAUTHENTICATED');
    return tokens.id_token;
  }
}

function googleErrorOf(error: unknown): string {
  if (!(error instanceof gaxios.GaxiosError)) return 'unknown';
  const data: unknown = error.response?.data;
  return typeof data === 'object' &&
    data !== null &&
    'error' in data &&
    typeof data.error === 'string'
    ? data.error
    : (error.code?.toString() ?? 'unknown');
}
