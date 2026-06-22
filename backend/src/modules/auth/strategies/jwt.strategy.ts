import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UserContext } from '../../../core/common/types/user-context.type';
import { RedisService } from '../../../core/redis/redis.service';
import { REDIS_KEYS } from '../../../core/redis/redis-keys.constants';
import { createHash } from 'crypto';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private redisService: RedisService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET', 'changeme'),
      passReqToCallback: true,
    });
  }

  async validate(
    request: Request & { headers: Record<string, string> },
    payload: UserContext,
  ): Promise<UserContext> {
    // Extract the JWT signature (last segment) for blacklist check
    const authHeader = request.headers['authorization'] || '';
    const token = authHeader.replace('Bearer ', '');
    const tokenSignature = token.split('.')[2] || '';
    const sigHash = createHash('sha256')
      .update(tokenSignature)
      .digest('hex')
      .slice(0, 32);

    // Check token blacklist (logout)
    const blacklistKey = REDIS_KEYS.BLACKLIST_JWT(sigHash);
    const isBlacklisted =
      await this.redisService.isJwtBlacklisted(blacklistKey);

    if (isBlacklisted) {
      throw new UnauthorizedException({
        code: 'TOKEN_BLACKLISTED',
        message: 'Token has been invalidated. Please login again.',
      });
    }

    return {
      sub: payload.sub,
      email: payload.email,
      roles: payload.roles,
      permissions: payload.permissions,
      iat: payload.iat,
      exp: payload.exp,
    };
  }
}
