import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { ConcertStatus, OrderStatus } from '@prisma/client';

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: {
    status?: ConcertStatus;
    search?: string;
    isUrgent?: boolean;
  }) {
    const where: any = {};

    if (query.status) {
      where.status = query.status;
    } else {
      // By default, exclude DRAFT for All Events
      where.status = { not: ConcertStatus.DRAFT };
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { id: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (query.isUrgent) {
      const next30Days = new Date();
      next30Days.setDate(next30Days.getDate() + 30);
      where.starts_at = {
        lte: next30Days,
        gte: new Date(),
      };
    }

    const concerts = await this.prisma.concert.findMany({
      where,
      include: {
        organizer: { select: { full_name: true } },
        ticket_types: {
          select: {
            total_quantity: true,
            sold_quantity: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    const result = await Promise.all(
      concerts.map(async (c) => {
        const ticketTypes = c.ticket_types || [];
        const capacity = ticketTypes.reduce(
          (acc, curr) => acc + (curr.total_quantity || 0),
          0,
        );
        const sold = ticketTypes.reduce(
          (acc, curr) => acc + (curr.sold_quantity || 0),
          0,
        );

        // Calculate revenue
        const orders = await this.prisma.order.aggregate({
          where: {
            concert_id: c.id,
            status: OrderStatus.PAID,
          },
          _sum: { total_amount: true },
        });

        const revenue = Number(orders._sum?.total_amount) || 0;

        return {
          id: c.id,
          name: c.title || 'Chưa đặt tên',
          organizer: c.organizer?.full_name || 'Ban tổ chức',
          date: c.starts_at
            ? new Date(c.starts_at).toISOString().split('T')[0]
            : '',
          category: c.category || 'Concert',
          status: c.status,
          sales_starts_at: c.sales_starts_at,
          sales_ends_at: c.sales_ends_at,
          capacity,
          sold,
          revenue,
        };
      }),
    );


    return result;
  }

  async updateStatus(id: string, status: ConcertStatus) {
    const concert = await this.prisma.concert.findUnique({ where: { id } });
    if (!concert) {
      throw new NotFoundException(`Concert with ID ${id} not found`);
    }

    const updateData: any = { status };

    const updated = await this.prisma.concert.update({
      where: { id },
      data: updateData,
    });

    return {
      id: updated.id,
      status: updated.status,
    };
  }

  async findOne(id: string) {
    const concert = await this.prisma.concert.findUnique({
      where: { id },
      include: {
        organizer: {
          select: {
            id: true,
            full_name: true,
            email: true,
            phone: true,
          },
        },
        ticket_types: true,
      },
    });

    if (!concert) {
      throw new NotFoundException(`Concert with ID ${id} not found`);
    }

    return concert;
  }
}

