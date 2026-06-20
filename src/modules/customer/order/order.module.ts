import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../../core/database/database.module';
import { RedisModule } from '../../../core/redis/redis.module';
import { OrderService } from './order.service';
import { OrderExpirationService } from './order-expiration.service';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [DatabaseModule, RedisModule, ScheduleModule.forRoot()],
  providers: [OrderService, OrderExpirationService],
  exports: [OrderService],
})
export class OrderModule {}
