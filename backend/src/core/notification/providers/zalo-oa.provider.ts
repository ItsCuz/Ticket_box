import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel } from '@prisma/client';
import { INotificationProvider, NotificationPayload } from '../interfaces/notification.interface';

@Injectable()
export class ZaloOaNotificationProvider implements INotificationProvider {
  readonly channel = NotificationChannel.ZALO;
  private readonly logger = new Logger(ZaloOaNotificationProvider.name);

  async send(notification: NotificationPayload): Promise<boolean> {
    this.logger.log(
      `[ZALO-OA MOCK] Sending ZNS / Zalo OA message to phone ${notification.recipient} | Type: ${notification.type}`
    );
    // Future Zalo OA SDK / API call goes here
    return true;
  }
}
