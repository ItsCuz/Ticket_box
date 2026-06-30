import { ForbiddenException, Injectable } from '@nestjs/common';
import {
  CheckinResult,
  OrderStatus,
  Prisma,
  TicketStatus,
} from '@prisma/client';
import { PrismaService } from '../../../core/database/prisma.service';
import { OrganizerReportQueryDto } from './dto/report-query.dto';

@Injectable()
export class OrganizerReportService {
  constructor(private readonly prisma: PrismaService) {}

  async getReports(organizerId: string, query: OrganizerReportQueryDto) {
    if (query.concert_id) {
      await this.assertOwnedConcert(organizerId, query.concert_id);
    }

    const { startDate, endDate } = this.resolveRange(query.range);
    const concertFilter: Prisma.ConcertWhereInput = {
      organizer_id: organizerId,
      ...(query.concert_id ? { id: query.concert_id } : {}),
    };

    const orderWhere: Prisma.OrderWhereInput = {
      concert: concertFilter,
      ...(startDate ? { created_at: { gte: startDate, lte: endDate } } : {}),
    };

    const paidOrderWhere: Prisma.OrderWhereInput = {
      ...orderWhere,
      status: OrderStatus.PAID,
    };

    const [revenueAgg, paidOrders, ticketsSold, checkins, validTickets] =
      await this.prisma.$transaction([
        this.prisma.order.aggregate({
          where: paidOrderWhere,
          _sum: { total_amount: true },
        }),
        this.prisma.order.count({ where: paidOrderWhere }),
        this.prisma.ticket.count({
          where: {
            concert: concertFilter,
            status: { in: [TicketStatus.VALID, TicketStatus.SCANNED] },
            ...(startDate
              ? { created_at: { gte: startDate, lte: endDate } }
              : {}),
          },
        }),
        this.prisma.checkinEvent.count({
          where: {
            result: CheckinResult.ACCEPTED,
            ticket: {
              concert: concertFilter,
            },
            ...(startDate
              ? { created_at: { gte: startDate, lte: endDate } }
              : {}),
          },
        }),
        this.prisma.ticket.count({
          where: {
            concert: concertFilter,
            status: { in: [TicketStatus.VALID, TicketStatus.SCANNED] },
          },
        }),
      ]);

    const revenue = Number(revenueAgg._sum.total_amount ?? 0);
    const averageOrderValue = paidOrders > 0 ? revenue / paidOrders : 0;
    const checkinRate = validTickets > 0 ? checkins / validTickets : 0;

    const [revenueTrend, concertReports, ticketTypeReports] = await Promise.all(
      [
        this.buildRevenueTrend(concertFilter, startDate, endDate, query.range),
        this.buildConcertReports(concertFilter, startDate, endDate),
        this.buildTicketTypeReports(concertFilter, startDate, endDate),
      ],
    );

    return {
      range: query.range,
      summary: {
        revenue,
        paid_orders: paidOrders,
        tickets_sold: ticketsSold,
        checkins,
        average_order_value: averageOrderValue,
        checkin_rate: checkinRate,
      },
      revenue_trend: revenueTrend,
      concerts: concertReports,
      ticket_types: ticketTypeReports,
    };
  }

  private async buildRevenueTrend(
    concertFilter: Prisma.ConcertWhereInput,
    startDate: Date | null,
    endDate: Date,
    range: OrganizerReportQueryDto['range'],
  ) {
    const buckets = this.buildDateBuckets(startDate, endDate, range);

    return Promise.all(
      buckets.map(async (bucket) => {
        const [revenueAgg, tickets] = await this.prisma.$transaction([
          this.prisma.order.aggregate({
            where: {
              concert: concertFilter,
              status: OrderStatus.PAID,
              created_at: { gte: bucket.start, lt: bucket.end },
            },
            _sum: { total_amount: true },
          }),
          this.prisma.ticket.count({
            where: {
              concert: concertFilter,
              status: { in: [TicketStatus.VALID, TicketStatus.SCANNED] },
              created_at: { gte: bucket.start, lt: bucket.end },
            },
          }),
        ]);

        return {
          label: bucket.label,
          revenue: Number(revenueAgg._sum.total_amount ?? 0),
          tickets,
        };
      }),
    );
  }

  private async buildConcertReports(
    concertFilter: Prisma.ConcertWhereInput,
    startDate: Date | null,
    endDate: Date,
  ) {
    const concerts = await this.prisma.concert.findMany({
      where: concertFilter,
      orderBy: { starts_at: 'desc' },
      select: {
        id: true,
        title: true,
        starts_at: true,
        status: true,
        ticket_types: {
          select: {
            total_quantity: true,
            sold_quantity: true,
          },
        },
      },
    });

    const rows = await Promise.all(
      concerts.map(async (concert) => {
        const orderDateFilter = startDate
          ? { created_at: { gte: startDate, lte: endDate } }
          : {};
        const [revenueAgg, paidOrders, tickets, checkins] =
          await this.prisma.$transaction([
            this.prisma.order.aggregate({
              where: {
                concert_id: concert.id,
                status: OrderStatus.PAID,
                ...orderDateFilter,
              },
              _sum: { total_amount: true },
            }),
            this.prisma.order.count({
              where: {
                concert_id: concert.id,
                status: OrderStatus.PAID,
                ...orderDateFilter,
              },
            }),
            this.prisma.ticket.count({
              where: {
                concert_id: concert.id,
                status: { in: [TicketStatus.VALID, TicketStatus.SCANNED] },
                ...(startDate
                  ? { created_at: { gte: startDate, lte: endDate } }
                  : {}),
              },
            }),
            this.prisma.checkinEvent.count({
              where: {
                result: CheckinResult.ACCEPTED,
                ticket: { concert_id: concert.id },
                ...(startDate
                  ? { created_at: { gte: startDate, lte: endDate } }
                  : {}),
              },
            }),
          ]);

        const capacity = concert.ticket_types.reduce(
          (sum, ticketType) => sum + ticketType.total_quantity,
          0,
        );
        const soldConfigured = concert.ticket_types.reduce(
          (sum, ticketType) => sum + ticketType.sold_quantity,
          0,
        );

        return {
          id: concert.id,
          title: concert.title,
          starts_at: concert.starts_at,
          status: concert.status,
          capacity,
          sold_quantity: soldConfigured,
          paid_orders: paidOrders,
          tickets,
          checkins,
          revenue: Number(revenueAgg._sum.total_amount ?? 0),
          sales_rate: capacity > 0 ? soldConfigured / capacity : 0,
          checkin_rate: tickets > 0 ? checkins / tickets : 0,
        };
      }),
    );

    return rows.sort((a, b) => b.revenue - a.revenue).slice(0, 10);
  }

  private async buildTicketTypeReports(
    concertFilter: Prisma.ConcertWhereInput,
    startDate: Date | null,
    endDate: Date,
  ) {
    const ticketTypes = await this.prisma.ticketType.findMany({
      where: { concert: concertFilter },
      select: {
        id: true,
        code: true,
        name: true,
        price: true,
        currency: true,
        type: true,
        total_quantity: true,
        sold_quantity: true,
        concert: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    const rows = await Promise.all(
      ticketTypes.map(async (ticketType) => {
        const dateFilter = startDate
          ? { created_at: { gte: startDate, lte: endDate } }
          : {};
        const [items, tickets] = await this.prisma.$transaction([
          this.prisma.orderItem.findMany({
            where: {
              ticket_type_id: ticketType.id,
              order: {
                status: OrderStatus.PAID,
                concert: concertFilter,
                ...dateFilter,
              },
            },
            select: {
              unit_price: true,
              quantity: true,
            },
          }),
          this.prisma.ticket.count({
            where: {
              ticket_type_id: ticketType.id,
              status: { in: [TicketStatus.VALID, TicketStatus.SCANNED] },
              ...(startDate
                ? { created_at: { gte: startDate, lte: endDate } }
                : {}),
            },
          }),
        ]);

        const revenue = items.reduce(
          (sum, item) => sum + Number(item.unit_price) * item.quantity,
          0,
        );

        return {
          id: ticketType.id,
          concert_id: ticketType.concert.id,
          concert_title: ticketType.concert.title,
          code: ticketType.code,
          name: ticketType.name,
          type: ticketType.type,
          currency: ticketType.currency,
          price: Number(ticketType.price),
          total_quantity: ticketType.total_quantity,
          sold_quantity: ticketType.sold_quantity,
          tickets,
          revenue,
          sales_rate:
            ticketType.total_quantity > 0
              ? ticketType.sold_quantity / ticketType.total_quantity
              : 0,
        };
      }),
    );

    return rows.sort((a, b) => b.revenue - a.revenue).slice(0, 12);
  }

  private resolveRange(range: OrganizerReportQueryDto['range']) {
    const endDate = new Date();
    if (range === 'all') {
      return { startDate: null, endDate };
    }

    const days = range === '7d' ? 7 : range === '90d' ? 90 : 30;
    const startDate = new Date(endDate);
    startDate.setDate(endDate.getDate() - days + 1);
    startDate.setHours(0, 0, 0, 0);

    return { startDate, endDate };
  }

  private buildDateBuckets(
    startDate: Date | null,
    endDate: Date,
    range: OrganizerReportQueryDto['range'],
  ) {
    if (!startDate) {
      const buckets = [];
      for (let index = 5; index >= 0; index -= 1) {
        const start = new Date(
          endDate.getFullYear(),
          endDate.getMonth() - index,
          1,
        );
        const end = new Date(
          endDate.getFullYear(),
          endDate.getMonth() - index + 1,
          1,
        );
        buckets.push({
          start,
          end,
          label: start.toLocaleDateString('vi-VN', {
            month: '2-digit',
            year: 'numeric',
          }),
        });
      }
      return buckets;
    }

    const intervalDays = range === '90d' ? 15 : 1;
    const buckets = [];
    const cursor = new Date(startDate);

    while (cursor <= endDate) {
      const start = new Date(cursor);
      const end = new Date(cursor);
      end.setDate(end.getDate() + intervalDays);
      buckets.push({
        start,
        end,
        label:
          intervalDays === 1
            ? start.toLocaleDateString('vi-VN', {
                day: '2-digit',
                month: '2-digit',
              })
            : `${start.toLocaleDateString('vi-VN', {
                day: '2-digit',
                month: '2-digit',
              })}`,
      });
      cursor.setDate(cursor.getDate() + intervalDays);
    }

    return buckets;
  }

  private async assertOwnedConcert(organizerId: string, concertId: string) {
    const concert = await this.prisma.concert.findFirst({
      where: { id: concertId, organizer_id: organizerId },
      select: { id: true },
    });

    if (!concert) {
      throw new ForbiddenException({
        code: 'CONCERT_NOT_OWNED',
        message: 'Bạn không có quyền xem báo cáo của concert này.',
      });
    }
  }
}
