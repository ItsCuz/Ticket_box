import { Injectable, Logger } from '@nestjs/common';
import { RabbitSubscribe } from '@golevelup/nestjs-rabbitmq';
import type { NotificationPayload } from './interfaces/notification.interface';
import { NotificationDispatcherService } from './notification-dispatcher.service';

@Injectable()
export class NotificationConsumer {
  private readonly logger = new Logger(NotificationConsumer.name);

  constructor(private readonly dispatcherService: NotificationDispatcherService) {}

  @RabbitSubscribe({
    exchange: process.env.RABBITMQ_NOTIFICATION_EXCHANGE || 'ticketbox.notification.exchange',
    routingKey: 'notification.*',
    queue: process.env.RABBITMQ_NOTIFICATION_QUEUE || 'ticketbox.notification.queue',
    queueOptions: {
      durable: true,
    },
  })
  public async handleNotificationMessage(msg: NotificationPayload) {
    try {
      this.logger.log(`Received notification message from RabbitMQ queue: ${msg.channel}`);
      await this.dispatcherService.dispatch(msg);
    } catch (error: any) {
      this.logger.error(
        `Failed to consume notification: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
