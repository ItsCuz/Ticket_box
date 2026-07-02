import { ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../core/database/prisma.service';
import { OrderQueryDto } from './dto/order-query.dto';

@Injectable()
export class OrganizerOrderService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(organizerId: string, query: OrderQueryDto) {
    if (query.concert_id) {
      await this.assertOwnedConcert(organizerId, query.concert_id);
    }

    const where: Prisma.OrderWhereInput = {
      concert: {
        organizer_id: organizerId,
        ...(query.concert_id ? { id: query.concert_id } : {}),
      },
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { id: this.uuidOrNever(query.search) },
              {
                user: {
                  email: {
                    contains: query.search,
                    mode: Prisma.QueryMode.insensitive,
                  },
                },
              },
              {
                user: {
                  full_name: {
                    contains: query.search,
                    mode: Prisma.QueryMode.insensitive,
                  },
                },
              },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { created_at: 'desc' },
        select: {
          id: true,
          status: true,
          total_amount: true,
          currency: true,
          expires_at: true,
          paid_at: true,
          cancelled_at: true,
          created_at: true,
          updated_at: true,
          user: {
            select: {
              id: true,
              email: true,
              full_name: true,
              phone: true,
            },
          },
          concert: {
            select: {
              id: true,
              title: true,
              starts_at: true,
            },
          },
          items: {
            select: {
              id: true,
              quantity: true,
              unit_price: true,
              status: true,
              ticket_type: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                  type: true,
                },
              },
              seat: {
                select: {
                  id: true,
                  seat_code: true,
                },
              },
            },
          },
          _count: {
            select: {
              tickets: true,
            },
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      items: items.map((order) => ({
        ...order,
        total_amount: Number(order.total_amount),
        items: order.items.map((item) => ({
          ...item,
          unit_price: Number(item.unit_price),
        })),
        counts: {
          tickets: order._count.tickets,
        },
        _count: undefined,
      })),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        total_pages: Math.ceil(total / query.limit),
      },
    };
  }

  private async assertOwnedConcert(organizerId: string, concertId: string) {
    const concert = await this.prisma.concert.findFirst({
      where: { id: concertId, organizer_id: organizerId },
      select: { id: true },
    });

    if (!concert) {
      throw new ForbiddenException({
        code: 'CONCERT_NOT_OWNED',
        message: 'Bạn không có quyền xem đơn hàng của concert này.',
      });
    }
  }

  private uuidOrNever(value: string) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
      ? value
      : '00000000-0000-0000-0000-000000000000';
  }
}
