import { Injectable } from '@nestjs/common';
import { OAuth2Client, type TokenPayload } from 'google-auth-library';
import { config } from '#config';
import { AppError } from '#errors';
import type { GoogleProfile } from '../users/users.service.js';

@Injectable()
export class GoogleTokenService {
  private readonly client = new OAuth2Client();

  async verify(idToken: string): Promise<GoogleProfile> {
    if (!config.GOOGLE_CLIENT_ID) {
      throw new Error('환경 변수 GOOGLE_CLIENT_ID가 없습니다.');
    }

    const payload = await this.readPayload(idToken);
    // 성과 이름이 나뉘어 있지 않은 계정은 등록된 이름을 그대로 쓴다.
    const name = payload?.given_name?.trim() || payload?.name?.trim();
    if (!payload?.sub || !payload.email || !name) {
      throw new AppError('UNAUTHENTICATED');
    }
    return { sub: payload.sub, name, email: payload.email };
  }

  private async readPayload(
    idToken: string,
  ): Promise<TokenPayload | undefined> {
    // Google에 연결하지 못한 것과 토큰이 잘못된 것을 구분하려고 공개 키를 먼저 받는다.
    const { certs } = await this.client
      .getFederatedSignonCertsAsync()
      .catch((cause: unknown) => {
        throw new AppError('EXTERNAL_SERVICE_ERROR', { cause });
      });

    try {
      const ticket = await this.client.verifySignedJwtWithCertsAsync(
        idToken,
        certs,
        config.GOOGLE_CLIENT_ID,
        this.client.issuers,
      );
      return ticket.getPayload();
    } catch {
      // 패키지의 에러에는 토큰이 들어 있어 원인으로 남기지 않는다.
      throw new AppError('UNAUTHENTICATED');
    }
  }
}
