import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { db } from '#prisma/db.js';
import type { User } from '../users/user.model.js';
import { readSessionToken } from './session-cookie.js';

const SESSION_DAYS = 7;

export type NewSession = { token: string; expiresAt: Date };

@Injectable()
export class SessionService {
  async create(userId: number): Promise<NewSession> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    await db.orm.public.Session.create({
      tokenHash: hash(token),
      userId,
      expiresAt,
    });
    return { token, expiresAt };
  }

  // 토큰이 없거나 세션이 없거나 만료되었으면 null이다.
  async findUser(token: string | undefined): Promise<User | null> {
    if (!token) return null;
    const session = await db.orm.public.Session.where({
      tokenHash: hash(token),
    })
      .where((row) => row.expiresAt.gt(new Date()))
      .include('user', (user) => user.select('id', 'name'))
      .first();
    return session?.user ?? null;
  }

  // 비회원도 쓸 수 있어 LoginGuard를 붙이지 않는 쿼리에서 회원을 확인한다.
  async findUserId(req: Request): Promise<number | undefined> {
    const user = await this.findUser(readSessionToken(req));
    return user?.id;
  }

  async delete(token: string): Promise<void> {
    await db.orm.public.Session.where({ tokenHash: hash(token) }).delete();
  }
}

// 토큰은 추측할 수 없는 긴 값이라 비밀번호처럼 느린 해시를 쓰지 않아도 된다.
function hash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
