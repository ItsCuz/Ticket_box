import { Injectable, Logger } from '@nestjs/common';
import * as amqplib from 'amqplib';
import { ConfigService } from '@nestjs/config';
import { AuditEventPayload } from './audit-events.enum';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);
  private connection: amqplib.ChannelModel | null = null;
  private channel: amqplib.Channel | null = null;
  private readonly exchange: string;
  private readonly queue: string;
  private isConnected = false;

  constructor(private readonly configService: ConfigService) {
    this.exchange = this.configService.get(
      'RABBITMQ_AUDIT_EXCHANGE',
      'ticketbox.audit.exchange',
    );
    this.queue = this.configService.get(
      'RABBITMQ_AUDIT_QUEUE',
      'ticketbox.audit.auth-queue',
    );
    void this.connect();
  }

  private async connect(): Promise<void> {
    try {
      const url = this.configService.get<string>(
        'RABBITMQ_URL',
        'amqp://guest:guest@localhost:5672',
      );
      this.connection = await amqplib.connect(url);
      this.channel = await this.connection.createChannel();

      await this.channel.assertExchange(this.exchange, 'topic', {
        durable: true,
      });
      await this.channel.assertQueue(this.queue, {
        durable: true,
        arguments: {
          'x-dead-letter-exchange': `${this.exchange}.dlx`,
        },
      });
      await this.channel.bindQueue(this.queue, this.exchange, 'auth.log.*');

      this.isConnected = true;
      this.logger.log('✅ AuditService connected to RabbitMQ');

      this.connection.on('error', () => {
        this.isConnected = false;
        setTimeout(() => {
          void this.connect();
        }, 5000);
      });
    } catch (error) {
      this.logger.warn(
        `⚠️  RabbitMQ not available, audit logs will go to local logger`,
      );
      this.isConnected = false;
      // Retry after 10s
      setTimeout(() => {
        void this.connect();
      }, 10000);
    }
  }

  /**
   * Publish an audit event — non-blocking, < 2ms target
   * Falls back to local logger if RabbitMQ is unavailable (Graceful Degradation)
   */
  publish(event: AuditEventPayload): void {
    const enriched = {
      ...event,
      created_at: new Date().toISOString(),
    };

    if (this.isConnected && this.channel) {
      try {
        const routingKey = `auth.log.${event.action_code.toLowerCase()}`;
        this.channel.publish(
          this.exchange,
          routingKey,
          Buffer.from(JSON.stringify(enriched)),
          {
            persistent: true,
            contentType: 'application/json',
          },
        );
      } catch (error) {
        // Fallback: local log (fail-silent)
        this.localFallback(enriched);
      }
    } else {
      // Graceful degradation: RabbitMQ down → local log
      this.localFallback(enriched);
    }
  }

  private localFallback(event: Record<string, unknown>): void {
    this.logger.log(`[AUDIT_FALLBACK] ${JSON.stringify(event)}`);
  }
}
