import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { OrderStatus, ConcertStatus, TicketStatus } from '@prisma/client';

@Injectable()
export class AdminAnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAnalyticsSummary(range: string) {
    const now = new Date();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let startDate: Date;
    let daysDiff = 7;

    switch (range) {
      case 'today':
        startDate = new Date(today);
        daysDiff = 1;
        break;
      case '7d':
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 7);
        daysDiff = 7;
        break;
      case '30d':
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 30);
        daysDiff = 30;
        break;
      case 'year':
        startDate = new Date(today.getFullYear(), 0, 1);
        daysDiff = Math.ceil(
          (now.getTime() - startDate.getTime()) / (1000 * 3600 * 24),
        );
        break;
      case 'all':
      default:
        startDate = new Date('2020-01-01'); // Far past
        daysDiff = 365;
        break;
    }

    // 1. KPI Cards
    const revenueAgg = await this.prisma.order.aggregate({
      where: {
        status: OrderStatus.PAID,
        created_at: { gte: startDate, lte: now },
      },
      _sum: { total_amount: true },
    });
    const revenue = Number(revenueAgg._sum.total_amount) || 0;

    const tickets = await this.prisma.ticket.count({
      where: {
        status: { in: [TicketStatus.VALID, TicketStatus.SCANNED] },
        created_at: { gte: startDate, lte: now },
      },
    });

    const newUsers = await this.prisma.user.count({
      where: {
        created_at: { gte: startDate, lte: now },
      },
    });

    // Active Events are generally all events currently selling or happening
    // For simplicity, we count all PUBLISHED events.
    const activeEvents = await this.prisma.concert.count({
      where: {
        status: ConcertStatus.PUBLISHED,
      },
    });

    const kpis = {
      revenue,
      tickets,
      newUsers,
      activeEvents,
    };

    // 2. Revenue Trend
    // Doing it cleanly via simple loop for compatibility (no DB dialect issues)
    const revenueData = [];
    if (range === 'year' || range === 'all') {
      // Group by month
      const months = range === 'year' ? 12 : 24;
      for (let i = months - 1; i >= 0; i--) {
        const dStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const dEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);

        if (range === 'year' && dStart.getFullYear() < now.getFullYear())
          continue;

        const monthlyOrders = await this.prisma.order.aggregate({
          where: {
            status: OrderStatus.PAID,
            created_at: { gte: dStart, lt: dEnd },
          },
          _sum: { total_amount: true },
        });

        const rev = Number(monthlyOrders._sum.total_amount) || 0;
        revenueData.push({
          date: dStart.toLocaleDateString('vi-VN', {
            month: '2-digit',
            year: 'numeric',
          }),
          revenue: rev,
          profit: rev * 0.15,
        });
      }
    } else {
      // Group by day
      for (let i = daysDiff - 1; i >= 0; i--) {
        const dStart = new Date(today);
        dStart.setDate(today.getDate() - i);
        const dEnd = new Date(dStart);
        dEnd.setDate(dStart.getDate() + 1);

        const dailyOrders = await this.prisma.order.aggregate({
          where: {
            status: OrderStatus.PAID,
            created_at: { gte: dStart, lt: dEnd },
          },
          _sum: { total_amount: true },
        });

        const rev = Number(dailyOrders._sum.total_amount) || 0;
        revenueData.push({
          date: dStart.toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
          }),
          revenue: rev,
          profit: rev * 0.15,
        });
      }
    }

    // 3. Category Distribution (Pie Chart)
    const categoryDataMap: Record<string, number> = {};
    const allConcerts = await this.prisma.concert.findMany({
      select: {
        id: true,
        category: true,
      },
    });

    // Grouping tickets by category
    for (const concert of allConcerts) {
      const ticketsCount = await this.prisma.ticket.count({
        where: {
          concert_id: concert.id,
          status: { in: [TicketStatus.VALID, TicketStatus.SCANNED] },
          created_at: { gte: startDate, lte: now },
        },
      });
      if (ticketsCount > 0) {
        const catName = this.formatCategory(concert.category);
        categoryDataMap[catName] =
          (categoryDataMap[catName] || 0) + ticketsCount;
      }
    }

    // Colors mapping
    const categoryColors: Record<string, string> = {
      'Live Music': '#8B5CF6',
      Sports: '#10B981',
      Theater: '#EC4899',
      Festival: '#F59E0B',
      Others: '#6B7280',
    };

    const categoryData = Object.entries(categoryDataMap).map(
      ([name, value]) => ({
        name,
        value,
        color: categoryColors[name] || '#6B7280',
      }),
    );

    if (categoryData.length === 0) {
      // Fallback empty state
      categoryData.push({ name: 'No Data', value: 1, color: '#374151' });
    }

    // 4. Top Performing Events
    const topEventsQuery = await this.prisma.concert.findMany({
      where: {
        // We look at all concerts that might have generated revenue
      },
      select: {
        id: true,
        title: true,
        category: true,
        status: true,
      },
    });

    const topEventsWithStats = await Promise.all(
      topEventsQuery.map(async (c) => {
        const ordersAgg = await this.prisma.order.aggregate({
          where: {
            concert_id: c.id,
            status: OrderStatus.PAID,
            created_at: { gte: startDate, lte: now },
          },
          _sum: { total_amount: true },
        });

        const ticketsCount = await this.prisma.ticket.count({
          where: {
            concert_id: c.id,
            status: { in: [TicketStatus.VALID, TicketStatus.SCANNED] },
            created_at: { gte: startDate, lte: now },
          },
        });

        return {
          id: c.id,
          name: c.title,
          category: this.formatCategory(c.category),
          tickets: ticketsCount,
          revenue: Number(ordersAgg._sum.total_amount) || 0,
          status: c.status,
        };
      }),
    );

    // Sort by revenue descending and take top 5
    const topEventsData = topEventsWithStats
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return {
      kpis,
      revenueData,
      categoryData,
      topEventsData,
    };
  }

  private formatCategory(category: string): string {
    switch (category) {
      case 'CONCERT':
        return 'Live Music';
      case 'SPORTS':
        return 'Sports';
      case 'THEATER':
        return 'Theater';
      case 'FESTIVAL':
        return 'Festival';
      default:
        return 'Others';
    }
  }
}
