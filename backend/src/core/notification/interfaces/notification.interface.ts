import { NotificationChannel, NotificationType } from '@prisma/client';

export interface NotificationPayload {
  userId?: string;
  concertId?: string;
  orderId?: string;
  ticketId?: string;
  channel: NotificationChannel;
  type: NotificationType;
  recipient: string;
  subject?: string;
  payload?: Record<string, any>;
}

export interface INotificationProvider {
  readonly channel: NotificationChannel;
  send(notification: NotificationPayload): Promise<boolean>;
}
