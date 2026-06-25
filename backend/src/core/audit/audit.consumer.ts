import { Injectable, Logger } from '@nestjs/common';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import { PrismaService } from '../database/prisma.service';
import { AuditEventPayload } from './audit-events.enum';
import { AuditLogStatus } from '@prisma/client';

@Injectable()
export class AuditConsumer {
  private readonly logger = new Logger(AuditConsumer.name);

  constructor(private readonly prisma: PrismaService) {}

  @RabbitSubscribe({
    exchange: process.env.RABBITMQ_AUDIT_EXCHANGE || 'ticketbox.audit.exchange',
    routingKey: 'auth.log.*',
    queue: process.env.RABBITMQ_AUDIT_QUEUE || 'ticketbox.audit.auth-queue',
    queueOptions: {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': `${process.env.RABBITMQ_AUDIT_EXCHANGE || 'ticketbox.audit.exchange'}.dlx`,
      },
    },
  })
  public async handleAuditLog(msg: AuditEventPayload & { created_at: string }) {
    try {
      await this.prisma.auditLog.create({
        data: {
          user_id: msg.user_id,
          action_code: msg.action_code,
          status: msg.status,
          payload: msg.payload as any,
          ip_address: msg.ip_address,
          user_agent: msg.user_agent,
          created_at: new Date(msg.created_at),
        },
      });
      // The @RabbitSubscribe decorator automatically ACKs the message if the method completes successfully.
    } catch (error) {
      this.logger.error(
        `Failed to process audit log: ${(error as Error).message}`,
        (error as Error).stack,
      );
      // Throwing an error will cause the message to be NACKed and potentially sent to a dead-letter exchange
      // depending on the RabbitMQ setup or retried based on @golevelup/nestjs-rabbitmq configuration.
      throw error;
    }
  }
}
