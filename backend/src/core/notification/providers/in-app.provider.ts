import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel } from '@prisma/client';
import { INotificationProvider, NotificationPayload } from '../interfaces/notification.interface';

@Injectable()
export class InAppNotificationProvider implements INotificationProvider {
  readonly channel = NotificationChannel.IN_APP;
  private readonly logger = new Logger(InAppNotificationProvider.name);

  async send(notification: NotificationPayload): Promise<boolean> {
    this.logger.log(
      `[IN_APP] Delivered notification to User=${notification.userId || notification.recipient} | Subject: "${notification.subject}"`
    );
    return true;
  }
}
