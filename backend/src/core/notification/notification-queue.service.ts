import { Injectable, Logger } from '@nestjs/common';
import * as amqplib from 'amqplib';
import { ConfigService } from '@nestjs/config';
import { NotificationPayload } from './interfaces/notification.interface';
import { NotificationDispatcherService } from './notification-dispatcher.service';

@Injectable()
export class NotificationQueueService {
  private readonly logger = new Logger(NotificationQueueService.name);
  private connection: amqplib.ChannelModel | null = null;
  private channel: amqplib.Channel | null = null;
  private readonly exchange: string;
  private readonly queue: string;
  private isConnected = false;

  constructor(
    private readonly configService: ConfigService,
    private readonly dispatcherService: NotificationDispatcherService,
  ) {
    this.exchange = this.configService.get(
      'RABBITMQ_NOTIFICATION_EXCHANGE',
      'ticketbox.notification.exchange',
    );
    this.queue = this.configService.get(
      'RABBITMQ_NOTIFICATION_QUEUE',
      'ticketbox.notification.queue',
    );
    void this.connect();
  }

  private async connect(): Promise<void> {
    try {
      const url = this.configService.get<string>(
        'RABBITMQ_URL',
        'amqp://guest:guest@127.0.0.1:5672',
      );
      this.connection = await amqplib.connect(url);
      this.channel = await this.connection.createChannel();

      await this.channel.assertExchange(this.exchange, 'topic', {
        durable: true,
      });
      await this.channel.assertQueue(this.queue, {
        durable: true,
      });
      await this.channel.bindQueue(this.queue, this.exchange, 'notification.*');

      this.isConnected = true;
      this.logger.log('✅ NotificationQueueService connected to RabbitMQ');

      this.connection.on('error', () => {
        this.isConnected = false;
        setTimeout(() => {
          void this.connect();
        }, 5000);
      });
    } catch (error) {
      this.logger.warn(
        `⚠️ RabbitMQ not available for notifications, fallback to direct dispatch`,
      );
      this.isConnected = false;
    }
  }

  async publish(payload: NotificationPayload): Promise<boolean> {
    if (this.isConnected && this.channel) {
      try {
        const msg = JSON.stringify(payload);
        this.channel.publish(
          this.exchange,
          'notification.dispatch',
          Buffer.from(msg),
          { persistent: true },
        );
        this.logger.log(`Published notification [${payload.channel}] to RabbitMQ queue`);
        return true;
      } catch (err: any) {
        this.logger.warn(`Failed to publish to RabbitMQ, falling back to direct dispatch: ${err.message}`);
      }
    }
    // Fallback direct dispatch
    return this.dispatcherService.dispatch(payload);
  }
}
