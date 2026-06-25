import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class AdminHeaderService {
  constructor(private readonly prisma: PrismaService) {}

  async search(query: string) {
    if (!query || query.trim().length < 2) {
      return [];
    }

    const term = query.trim();
    const results = [];

    // Search Concerts
    const concerts = await this.prisma.concert.findMany({
      where: {
        title: { contains: term, mode: 'insensitive' },
      },
      take: 5,
      select: { id: true, title: true, status: true },
    });

    for (const c of concerts) {
      results.push({
        id: c.id,
        type: 'EVENT',
        title: c.title,
        subtitle: `Status: ${c.status}`,
        url: `/admin/events/${c.id}`,
      });
    }

    // Search Users
    const users = await this.prisma.user.findMany({
      where: {
        OR: [
          { email: { contains: term, mode: 'insensitive' } },
          { full_name: { contains: term, mode: 'insensitive' } },
        ],
      },
      take: 5,
      select: { id: true, full_name: true, email: true },
    });

    for (const u of users) {
      results.push({
        id: u.id,
        type: 'USER',
        title: u.full_name || u.email,
        subtitle: u.email,
        url: `/admin/users`,
      });
    }

    // Search Orders (Only if looks like a short id or UUID)
    // UUID is 36 chars. If term is exactly 36 chars, try exactly.
    if (term.length === 36) {
      const order = await this.prisma.order.findUnique({
        where: { id: term },
        select: { id: true, total_amount: true, status: true },
      });
      if (order) {
        results.push({
          id: order.id,
          type: 'ORDER',
          title: `Order ${order.id.split('-')[0].toUpperCase()}`,
          subtitle: `Amount: ${order.total_amount} | Status: ${order.status}`,
          url: `/admin/orders`,
        });
      }
    }

    return results;
  }

  async getNotifications() {
    const notifications = await this.prisma.notification.findMany({
      orderBy: { created_at: 'desc' },
      take: 10,
      select: {
        id: true,
        subject: true,
        type: true,
        is_read: true,
        created_at: true,
        payload: true,
      },
    });

    return notifications;
  }
}
