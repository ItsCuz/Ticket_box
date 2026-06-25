import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RbacGuard } from './guards/rbac.guard';
import { IdempotencyInterceptor } from './interceptors/idempotency.interceptor';
import { AuditModule } from '../audit/audit.module';
import { RedisModule } from '../redis/redis.module';
import { AuthModule } from '../../modules/auth/auth.module';
import { ResourceOwnerGuard } from './guards/resource-owner.guard';

@Module({
  imports: [AuditModule, RedisModule, AuthModule],
  providers: [
    // Apply JWT auth globally — @Public() routes bypass this
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    // Apply RBAC globally after JWT — only checks if @RequirePermissions() is set
    {
      provide: APP_GUARD,
      useClass: RbacGuard,
    },
    // Apply idempotency globally — only acts on POST /orders and POST /payments
    {
      provide: APP_INTERCEPTOR,
      useClass: IdempotencyInterceptor,
    },
    ResourceOwnerGuard,
  ],
  exports: [ResourceOwnerGuard],
})
export class GatewayModule {}
