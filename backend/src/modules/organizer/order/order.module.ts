import { Module } from '@nestjs/common';
import { OrganizerOrderController } from './order.controller';
import { OrganizerOrderService } from './order.service';

@Module({
  controllers: [OrganizerOrderController],
  providers: [OrganizerOrderService],
})
export class OrganizerOrderModule {}
