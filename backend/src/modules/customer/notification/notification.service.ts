import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';

@Injectable()
export class NotificationService {
  constructor(private readonly prisma: PrismaService) {}

  async getNotifications(userId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [total, notifications] = await Promise.all([
      this.prisma.notification.count({
        where: { user_id: userId, channel: 'IN_APP' },
      }),
      this.prisma.notification.findMany({
        where: { user_id: userId, channel: 'IN_APP' },
        orderBy: { created_at: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    return {
      success: true,
      data: {
        items: notifications,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    };
  }

  async getUnreadCount(userId: string) {
    const count = await this.prisma.notification.count({
      where: {
        user_id: userId,
        channel: 'IN_APP',
        is_read: false,
      },
    });

    return { success: true, data: { unreadCount: count } };
  }

  async markAsRead(userId: string, notificationId: string) {
    const notif = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notif || notif.user_id !== userId) {
      throw new NotFoundException('Notification not found');
    }

    await this.prisma.notification.update({
      where: { id: notificationId },
      data: { is_read: true, read_at: new Date() },
    });

    return { success: true, data: { success: true } };
  }

  async markAllAsRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: {
        user_id: userId,
        channel: 'IN_APP',
        is_read: false,
      },
      data: { is_read: true, read_at: new Date() },
    });

    return { success: true, data: { success: true } };
  }
}
