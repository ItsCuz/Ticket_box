import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { AuditModule } from '../../../core/audit/audit.module';
import { DatabaseModule } from '../../../core/database/database.module';
import { PaymentReconciliationService } from './payment-reconciliation.service';

@Module({
  imports: [ConfigModule, AuditModule, DatabaseModule],
  controllers: [PaymentController],
  providers: [PaymentService, PaymentReconciliationService],
  exports: [PaymentService],
})
export class PaymentModule {}
