import { Module } from '@nestjs/common';
import { OrderModule } from './order/order.module';
import { PaymentModule } from './payment/payment.module';
import { FavoriteModule } from './favorite/favorite.module';
import { NotificationModule } from './notification/notification.module';
import { TicketModule } from './ticket/ticket.module';

@Module({
  imports: [
    OrderModule,
    PaymentModule,
    FavoriteModule,
    NotificationModule,
    TicketModule,
  ],
})
export class CustomerModule {}
