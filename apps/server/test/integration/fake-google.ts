import { generateKeyPairSync, sign } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import { config } from '#config';

const KEY_ID = 'test-key';
const HOUR = 60 * 60;

const newKeys = () => generateKeyPairSync('rsa', { modulusLength: 2048 });
const googleKeys = newKeys();
const otherKeys = newKeys();

type Claims = Record<string, unknown>;

const now = () => Math.floor(Date.now() / 1000);

// Google을 호출하지 않고, 테스트용 키를 Google의 공개 키로 쓴다. 토큰은 실제 코드로 검사한다.
export function fakeGoogle() {
  config.GOOGLE_CLIENT_ID = 'nori-test-client';
  const publicKey = googleKeys.publicKey.export({
    type: 'spki',
    format: 'pem',
  });
  return vi
    .spyOn(OAuth2Client.prototype, 'getFederatedSignonCertsAsync')
    .mockResolvedValue({ certs: { [KEY_ID]: publicKey as string } } as never);
}

export function googleToken(
  claims: Claims = {},
  { isForged = false } = {},
): string {
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const content = [
    encode({ alg: 'RS256', kid: KEY_ID, typ: 'JWT' }),
    encode({
      iss: 'https://accounts.google.com',
      aud: config.GOOGLE_CLIENT_ID,
      sub: 'google-1',
      email: 'emma@example.com',
      name: 'Emma Smith',
      given_name: 'Emma',
      family_name: 'Smith',
      iat: now(),
      exp: now() + HOUR,
      ...claims,
    }),
  ].join('.');
  const { privateKey } = isForged ? otherKeys : googleKeys;
  const signature = sign('RSA-SHA256', Buffer.from(content), privateKey);
  return `${content}.${signature.toString('base64url')}`;
}

export const expiredClaims = () => ({
  iat: now() - 3 * HOUR,
  exp: now() - 2 * HOUR,
});
