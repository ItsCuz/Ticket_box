import { Module } from '@nestjs/common';
import { OrganizerReportController } from './report.controller';
import { OrganizerReportService } from './report.service';

@Module({
  controllers: [OrganizerReportController],
  providers: [OrganizerReportService],
})
export class OrganizerReportModule {}
