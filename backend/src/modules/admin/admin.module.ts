import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { AdminAuditController } from './audit.controller';
import { AdminAuditService } from './audit.service';
import { DatabaseModule } from '../../core/database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [
    DashboardController,
    EventsController,
    UsersController,
    AdminAuditController,
  ],
  providers: [
    DashboardService,
    EventsService,
    UsersService,
    AdminAuditService,
  ],
})
export class AdminModule {}
