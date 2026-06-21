import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../../core/database/database.module';
import { CheckinController } from './checkin.controller';
import { CheckinService } from './checkin.service';
import { AuditModule } from '../../../core/audit/audit.module';

@Module({
  imports: [DatabaseModule, AuditModule],
  controllers: [CheckinController],
  providers: [CheckinService],
})
export class CheckinModule {}
