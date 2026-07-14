import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { NotificationChannel, NotificationType } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { NotificationQueueService } from '../notification-queue.service';

@Injectable()
export class ConcertReminderService {
  private readonly logger = new Logger(ConcertReminderService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationQueue: NotificationQueueService,
  ) {}

  @Cron('0 0 * * * *') // Run every hour
  async handleCronReminder() {
    this.logger.log('Running automated 24-hour concert reminder check...');
    await this.runReminderCheck();
  }

  async runReminderCheck(customConcertId?: string): Promise<{ processedConcerts: number; sentReminders: number }> {
    const now = new Date();
    const next24hStart = new Date(now.getTime() + 23 * 60 * 60 * 1000);
    const next24hEnd = new Date(now.getTime() + 25 * 60 * 60 * 1000);

    const whereConcert: any = customConcertId
      ? { id: customConcertId }
      : {
          starts_at: {
            gte: next24hStart,
            lte: next24hEnd,
          },
        };

    const upcomingConcerts = await this.prisma.concert.findMany({
      where: whereConcert,
    });

    let sentCount = 0;

    for (const concert of upcomingConcerts) {
      const validTickets = await this.prisma.ticket.findMany({
        where: {
          concert_id: concert.id,
          status: 'VALID',
        },
        include: {
          user: true,
          seat: true,
        },
      });

      for (const ticket of validTickets) {
        if (!ticket.user || !ticket.user.email) continue;

        // Check if reminder was already sent for this user & concert
        const existingReminder = await this.prisma.notification.findFirst({
          where: {
            user_id: ticket.user_id,
            concert_id: concert.id,
            type: NotificationType.REMINDER_24H,
          },
        });

        if (existingReminder && !customConcertId) {
          continue; // Skip if already reminded unless manually triggered
        }

        const payloadData = {
          concertTitle: concert.title,
          venue: concert.venue_name || 'Nhà hát TicketBox',
          showtime: concert.starts_at ? new Date(concert.starts_at).toLocaleString('vi-VN') : 'Sắp diễn ra',
          seatCode: ticket.seat?.seat_code || 'Chung',
          ticketCode: ticket.id,
          qrHash: ticket.qr_token_hash || `TB-QR-${ticket.id}`,
        };

        // IN_APP reminder
        await this.notificationQueue.publish({
          userId: ticket.user_id,
          concertId: concert.id,
          ticketId: ticket.id,
          channel: NotificationChannel.IN_APP,
          type: NotificationType.REMINDER_24H,
          recipient: ticket.user.id,
          subject: `⏰ [Nhắc nhở] Sự kiện "${concert.title}" sẽ diễn ra trong 24 giờ tới!`,
          payload: payloadData,
        });

        // EMAIL reminder
        await this.notificationQueue.publish({
          userId: ticket.user_id,
          concertId: concert.id,
          ticketId: ticket.id,
          channel: NotificationChannel.EMAIL,
          type: NotificationType.REMINDER_24H,
          recipient: ticket.user.email,
          subject: `⏰ [TicketBox] Nhắc nhở sự kiện "${concert.title}" diễn ra trong 24 giờ tới!`,
          payload: payloadData,
        });

        sentCount += 2;
      }
    }

    this.logger.log(`Reminder check completed. Processed ${upcomingConcerts.length} concerts, dispatched ${sentCount} notifications.`);
    return {
      processedConcerts: upcomingConcerts.length,
      sentReminders: sentCount,
    };
  }
}
