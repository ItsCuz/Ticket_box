import { Injectable } from '@nestjs/common';
import { CheckinResult, ConcertStatus, OrderStatus } from '@prisma/client';
import { PrismaService } from '../../../core/database/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(organizerId: string) {
    const [
      activeConcerts,
      totalTicketsSold,
      paidRevenue,
      acceptedCheckins,
      recentConcerts,
      ...orderStatusCounts
    ] = await this.prisma.$transaction([
      this.prisma.concert.count({
        where: {
          organizer_id: organizerId,
          status: {
            in: [ConcertStatus.PUBLISHED, ConcertStatus.PENDING_REVIEW],
          },
        },
      }),
      this.prisma.ticket.count({
        where: {
          concert: { organizer_id: organizerId },
        },
      }),
      this.prisma.order.aggregate({
        where: {
          concert: { organizer_id: organizerId },
          status: OrderStatus.PAID,
        },
        _sum: { total_amount: true },
      }),
      this.prisma.checkinEvent.count({
        where: {
          result: CheckinResult.ACCEPTED,
          ticket: {
            concert: { organizer_id: organizerId },
          },
        },
      }),
      this.prisma.concert.findMany({
        where: { organizer_id: organizerId },
        orderBy: { starts_at: 'asc' },
        take: 5,
        select: {
          id: true,
          title: true,
          artist_name: true,
          venue_name: true,
          starts_at: true,
          status: true,
          ticket_types: {
            select: {
              total_quantity: true,
              sold_quantity: true,
              reserved_quantity: true,
            },
          },
          _count: {
            select: {
              orders: true,
              tickets: true,
            },
          },
        },
      }),
      ...Object.values(OrderStatus).map((status) =>
        this.prisma.order.count({
          where: {
            concert: { organizer_id: organizerId },
            status,
          },
        }),
      ),
    ]);

    return {
      metrics: {
        active_concerts: activeConcerts,
        tickets_sold: totalTicketsSold,
        revenue: Number(paidRevenue._sum.total_amount ?? 0),
        checkins: acceptedCheckins,
      },
      recent_concerts: recentConcerts.map((concert) => {
        const capacity = concert.ticket_types.reduce(
          (sum, ticketType) => sum + ticketType.total_quantity,
          0,
        );
        const sold = concert.ticket_types.reduce(
          (sum, ticketType) => sum + ticketType.sold_quantity,
          0,
        );
        const reserved = concert.ticket_types.reduce(
          (sum, ticketType) => sum + ticketType.reserved_quantity,
          0,
        );

        return {
          id: concert.id,
          title: concert.title,
          artist_name: concert.artist_name,
          venue_name: concert.venue_name,
          starts_at: concert.starts_at,
          status: concert.status,
          capacity,
          sold,
          reserved,
          orders: concert._count.orders,
          tickets: concert._count.tickets,
        };
      }),
      order_status: Object.values(OrderStatus)
        .map((status, index) => ({
          status,
          count: orderStatusCounts[index],
        }))
        .filter((item) => item.count > 0),
    };
  }
}
