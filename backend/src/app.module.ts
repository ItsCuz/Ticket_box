import { CustomerModule } from './modules/customer/customer.module';
import { UploadModule } from './modules/upload/upload.module';
import { StaffModule } from './modules/staff/staff.module';
import { AdminModule } from './modules/admin/admin.module';
import { OrganizerModule } from './modules/organizer/organizer.module';
import { PublicModule } from './modules/public/public.module';
import {
  Module,
  MiddlewareConsumer,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import { DatabaseModule } from './core/database/database.module';
import { RedisModule } from './core/redis/redis.module';
import { AuditModule } from './core/audit/audit.module';
import { NotificationCoreModule } from './core/notification/notification-core.module';
import { AuthModule } from './modules/auth/auth.module';
import { GatewayModule } from './core/gateway/gateway.module';
import { RateLimiterMiddleware } from './core/gateway/middleware/rate-limiter.middleware';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '../.env',
    }),
    DatabaseModule,
    RedisModule,
    AuditModule,
    NotificationCoreModule,
    AuthModule,
    GatewayModule,
    AdminModule,
    OrganizerModule,
    CustomerModule,
    StaffModule,
    UploadModule,
    PublicModule,
    ScheduleModule.forRoot(),
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Cookie parser (needed for HttpOnly refresh token)
    consumer.apply(cookieParser()).forRoutes('*');

    // Rate limiter applied to all routes (logic inside determines bypass/apply)
    consumer
      .apply(RateLimiterMiddleware)
      .forRoutes({ path: '*', method: RequestMethod.ALL });
  }
}
