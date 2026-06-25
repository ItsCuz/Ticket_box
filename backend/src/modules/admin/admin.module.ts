import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { AdminAuditController } from './audit.controller';
import { AdminAuditService } from './audit.service';
import { AdminAnalyticsController } from './analytics.controller';
import { AdminAnalyticsService } from './analytics.service';
import { AdminSettingsController } from './settings.controller';
import { AdminSettingsService } from './settings.service';
import { AdminHeaderController } from './header.controller';
import { AdminHeaderService } from './header.service';
import { DatabaseModule } from '../../core/database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [
    DashboardController,
    EventsController,
    UsersController,
    AdminAuditController,
    AdminAnalyticsController,
    AdminSettingsController,
    AdminHeaderController,
  ],
  providers: [
    DashboardService,
    EventsService,
    UsersService,
    AdminAuditService,
    AdminAnalyticsService,
    AdminSettingsService,
    AdminHeaderService,
  ],
})
export class AdminModule {}
