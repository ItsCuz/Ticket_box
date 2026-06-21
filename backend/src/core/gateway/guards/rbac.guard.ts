import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator';
import { Permission } from '../../common/constants/permissions.constants';
import { UserContext } from '../../common/types/user-context.type';
import { AuditService } from '../../audit/audit.service';
import { AUDIT_ACTIONS } from '../../audit/audit-events.enum';
import { Request } from 'express';
import { REDIS_KEYS } from '../../redis/redis-keys.constants';
import { RedisService } from '../../redis/redis.service';

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private auditService: AuditService,
    private redisService: RedisService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Skip guard for non-HTTP contexts (e.g., RabbitMQ, WebSockets)
    if (context.getType() !== 'http') {
      return true;
    }

    const requiredPermissions = this.reflector.getAllAndOverride<Permission[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    // No permission requirement defined → allow
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const user = request.user as UserContext | undefined;

    if (!user) {
      throw new ForbiddenException({
        code: 'INSUFFICIENT_PERMISSIONS',
        message: 'You do not have permission to access this resource.',
      });
    }

    const hasPermission = requiredPermissions.every((perm) =>
      user.permissions?.includes(perm),
    );

    if (!hasPermission) {
      const ip =
        (request.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
        request.socket.remoteAddress ||
        'unknown';

      // Async audit log (non-blocking)
      this.auditService.publish({
        action_code: AUDIT_ACTIONS.UNAUTHORIZED_ACCESS_ATTEMPT,
        status: 'FAILED',
        user_id: user.sub,
        ip_address: ip,
        user_agent: request.headers['user-agent'] || '',
        payload: {
          endpoint: `${request.method} ${request.path}`,
          required_permissions: requiredPermissions,
          user_permissions: user.permissions,
        },
      });

      // Intrusion detection: track repeated permission failures
      const counterKey = REDIS_KEYS.SUSPECT_INTRUDER(user.sub);
      const count = await this.redisService.incrementIntrusionCounter(
        `intrusion_counter:${user.sub}`,
      );
      if (count >= 3) {
        await this.redisService.markIntruder(counterKey);
      }

      throw new ForbiddenException({
        code: 'INSUFFICIENT_PERMISSIONS',
        message: 'You do not have permission to access this resource.',
      });
    }

    return true;
  }
}
