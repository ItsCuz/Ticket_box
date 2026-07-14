import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel } from '@prisma/client';
import { INotificationProvider, NotificationPayload } from '../interfaces/notification.interface';

@Injectable()
export class SmsNotificationProvider implements INotificationProvider {
  readonly channel = NotificationChannel.SMS;
  private readonly logger = new Logger(SmsNotificationProvider.name);

  async send(notification: NotificationPayload): Promise<boolean> {
    this.logger.log(
      `[SMS MOCK] Sending SMS to ${notification.recipient} | Content: ${notification.subject}`
    );
    // Future SMS Brandname API call goes here
    return true;
  }
}
