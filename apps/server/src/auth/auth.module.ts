import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { AuthResolver } from './auth.resolver.js';
import { GoogleCodeService } from './google-code.service.js';
import { GoogleTokenService } from './google-token.service.js';
import { SessionService } from './session.service.js';

@Module({
  imports: [UsersModule],
  providers: [
    AuthResolver,
    GoogleCodeService,
    GoogleTokenService,
    SessionService,
  ],
  exports: [SessionService],
})
export class AuthModule {}
