import { Module } from '@nestjs/common';
import { GatewayModule } from '../../core/gateway/gateway.module';
import { ArtistDocumentModule } from './artist-document/artist-document.module';
import { ConcertModule } from './concert/concert.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { LayoutModule } from './layout/layout.module';
import { OrganizerOrderModule } from './order/order.module';
import { OrganizerController } from './organizer.controller';
import { OrganizerService } from './organizer.service';
import { OrganizerReportModule } from './report/report.module';
import { VipGuestModule } from './vip-guest/vip-guest.module';

@Module({
  imports: [
    GatewayModule,
    ConcertModule,
    LayoutModule,
    DashboardModule,
    OrganizerOrderModule,
    OrganizerReportModule,
    ArtistDocumentModule,
    VipGuestModule,
  ],
  controllers: [OrganizerController],
  providers: [OrganizerService],
})
export class OrganizerModule {}
