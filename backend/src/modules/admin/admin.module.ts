import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { DatabaseModule } from '../../core/database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [DashboardController, EventsController, UsersController],
  providers: [DashboardService, EventsService, UsersService],
})
export class AdminModule {}
