import type { CookieOptions, Request, Response } from 'express';
import { isProduction } from '#config';
import type { NewSession } from './session.service.js';

const COOKIE_NAME = 'nori_session';

const COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: isProduction,
  path: '/',
};

export function readSessionToken(req: Request): string | undefined {
  const prefix = `${COOKIE_NAME}=`;
  return req.headers.cookie
    ?.split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(prefix))
    ?.slice(prefix.length);
}

export function setSessionCookie(
  res: Response,
  { token, expiresAt }: NewSession,
) {
  res.cookie(COOKIE_NAME, token, { ...COOKIE_OPTIONS, expires: expiresAt });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(COOKIE_NAME, COOKIE_OPTIONS);
}
