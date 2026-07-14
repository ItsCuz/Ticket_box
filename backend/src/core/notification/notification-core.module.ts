import { Global, Module } from '@nestjs/common';
import { InAppNotificationProvider } from './providers/in-app.provider';
import { EmailNotificationProvider } from './providers/email.provider';
import { ZaloOaNotificationProvider } from './providers/zalo-oa.provider';
import { SmsNotificationProvider } from './providers/sms.provider';
import { NotificationDispatcherService } from './notification-dispatcher.service';
import { NotificationQueueService } from './notification-queue.service';
import { NotificationConsumer } from './notification.consumer';
import { ConcertReminderService } from './reminder/concert-reminder.service';
import { ConcertReminderController } from './reminder/concert-reminder.controller';

@Global()
@Module({
  controllers: [ConcertReminderController],
  providers: [
    InAppNotificationProvider,
    EmailNotificationProvider,
    ZaloOaNotificationProvider,
    SmsNotificationProvider,
    NotificationDispatcherService,
    NotificationQueueService,
    NotificationConsumer,
    ConcertReminderService,
  ],
  exports: [
    NotificationQueueService,
    NotificationDispatcherService,
    ConcertReminderService,
  ],
})
export class NotificationCoreModule {}
