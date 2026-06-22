import { Module } from '@nestjs/common';
import { OrderModule } from './order/order.module';
import { PaymentModule } from './payment/payment.module';
import { FavoriteModule } from './favorite/favorite.module';

@Module({
  imports: [OrderModule, PaymentModule, FavoriteModule],
})
export class CustomerModule {}
