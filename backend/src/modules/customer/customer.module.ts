import { Module } from '@nestjs/common';
import { OrderModule } from './order/order.module';
import { PaymentModule } from './payment/payment.module';
import { FavoriteModule } from './favorite/favorite.module';
import { NotificationModule } from './notification/notification.module';

@Module({
  imports: [OrderModule, PaymentModule, FavoriteModule, NotificationModule],
})
export class CustomerModule {}
