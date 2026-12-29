import { Injectable } from '@nestjs/common';
import { db } from '#prisma/db.js';
import { AppError } from '#errors';
import type { User } from './user.model.js';

export type GoogleProfile = {
  // Google 계정 식별값. 이메일은 바뀔 수 있어 이 값으로 회원을 구분한다.
  sub: string;
  name: string;
  email: string;
};

@Injectable()
export class UsersService {
  // 처음 온 회원은 만들고, 다시 온 회원은 이메일만 Google의 값으로 맞춘다.
  // 이름은 회원이 고쳤을 수 있어 바꾸지 않는다.
  saveGoogleUser({ sub, name, email }: GoogleProfile): Promise<User> {
    return db.orm.public.User.select('id', 'name').upsert({
      create: { googleSub: sub, name, email },
      update: { email },
      conflictOn: { googleSub: sub },
    });
  }

  async updateName(id: number, name: string): Promise<User> {
    const user = await db.orm.public.User.select('id', 'name')
      .where({ id })
      .update({ name });
    // 로그인을 확인한 뒤에 회원이 지워졌을 수 있다.
    if (!user) throw new AppError('UNAUTHENTICATED');
    return user;
  }

  // 세션, 댓글, 좋아요도 DB에서 함께 지워진다. 하나라도 지우지 못하면 모두 그대로 남는다.
  async delete(id: number): Promise<void> {
    const user = await db.orm.public.User.select('id').where({ id }).delete();
    // 같은 요청이 동시에 와서 먼저 지워졌을 수 있다.
    if (!user) throw new AppError('UNAUTHENTICATED');
  }
}
