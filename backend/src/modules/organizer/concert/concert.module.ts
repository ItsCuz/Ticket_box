import { Module } from '@nestjs/common';
import { ConcertController } from './concert.controller';
import { ConcertService } from './concert.service';
import { TicketTypeController } from './ticket-type.controller';
import { TicketTypeService } from './ticket-type.service';

@Module({
  controllers: [ConcertController, TicketTypeController],
  providers: [ConcertService, TicketTypeService],
  exports: [ConcertService, TicketTypeService],
})
export class ConcertModule {}
