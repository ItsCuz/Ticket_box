import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel, NotificationStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { INotificationProvider, NotificationPayload } from './interfaces/notification.interface';
import { InAppNotificationProvider } from './providers/in-app.provider';
import { EmailNotificationProvider } from './providers/email.provider';
import { ZaloOaNotificationProvider } from './providers/zalo-oa.provider';
import { SmsNotificationProvider } from './providers/sms.provider';

@Injectable()
export class NotificationDispatcherService {
  private readonly logger = new Logger(NotificationDispatcherService.name);
  private readonly providers = new Map<NotificationChannel, INotificationProvider>();

  constructor(
    private readonly prisma: PrismaService,
    inAppProvider: InAppNotificationProvider,
    emailProvider: EmailNotificationProvider,
    zaloProvider: ZaloOaNotificationProvider,
    smsProvider: SmsNotificationProvider,
  ) {
    this.registerProvider(inAppProvider);
    this.registerProvider(emailProvider);
    this.registerProvider(zaloProvider);
    this.registerProvider(smsProvider);
  }

  registerProvider(provider: INotificationProvider) {
    this.providers.set(provider.channel, provider);
    this.logger.log(`Registered Notification Provider for channel: ${provider.channel}`);
  }

  async dispatch(payload: NotificationPayload): Promise<boolean> {
    const provider = this.providers.get(payload.channel);
    if (!provider) {
      this.logger.error(`No notification provider registered for channel: ${payload.channel}`);
      return false;
    }

    // Create DB record
    const record = await this.prisma.notification.create({
      data: {
        user_id: payload.userId || null,
        concert_id: payload.concertId || null,
        order_id: payload.orderId || null,
        channel: payload.channel,
        type: payload.type,
        recipient: payload.recipient,
        subject: payload.subject || '',
        payload: { ...(payload.payload || {}), ticketId: payload.ticketId } as any,
        status: NotificationStatus.PENDING,
      },
    });

    try {
      await provider.send(payload);
      await this.prisma.notification.update({
        where: { id: record.id },
        data: {
          status: NotificationStatus.SENT,
          sent_at: new Date(),
        },
      });
      return true;
    } catch (err: any) {
      this.logger.error(`Failed to dispatch notification [${payload.channel}]: ${err.message}`, err.stack);
      await this.prisma.notification.update({
        where: { id: record.id },
        data: {
          status: NotificationStatus.FAILED,
          failed_reason: err.message || 'Dispatch failed',
        },
      });
      return false;
    }
  }
}
