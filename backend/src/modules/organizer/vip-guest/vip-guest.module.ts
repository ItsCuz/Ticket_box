import { Module } from '@nestjs/common';
import { VipGuestController } from './vip-guest.controller';
import { VipGuestService } from './vip-guest.service';

@Module({
  controllers: [VipGuestController],
  providers: [VipGuestService],
})
export class VipGuestModule {}
