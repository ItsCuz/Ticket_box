import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConcertStatus, EventCategory, Prisma } from '@prisma/client';
import { PrismaService } from '../../../core/database/prisma.service';
import { decryptStaffPassword } from '../../../core/security/staff-credential.crypto';
import { ConcertQueryDto } from './dto/concert-query.dto';
import { CreateConcertDto } from './dto/create-concert.dto';
import { UpdateConcertDto } from './dto/update-concert.dto';

@Injectable()
export class ConcertService {
  constructor(private readonly prisma: PrismaService) {}

  async create(organizerId: string, dto: CreateConcertDto) {
    const dates = this.validateDates(dto);

    return this.prisma.concert.create({
      data: {
        organizer_id: organizerId,
        title: dto.title.trim(),
        artist_name: dto.artist_name.trim(),
        description: this.optionalText(dto.description),
        category: dto.category ?? EventCategory.CONCERT,
        seat_map_url: this.optionalText(dto.seat_map_url),
        cover_image_url: this.optionalText(dto.cover_image_url),
        thumbnail_url: this.optionalText(dto.thumbnail_url),
        venue_name: dto.venue_name.trim(),
        venue_address: this.optionalText(dto.venue_address),
        required_staff_count: dto.required_staff_count,
        ...dates,
        status: ConcertStatus.DRAFT,
      },
      select: this.concertSummarySelect,
    });
  }

  async findAll(organizerId: string, query: ConcertQueryDto) {
    const where: Prisma.ConcertWhereInput = {
      organizer_id: organizerId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              {
                title: {
                  contains: query.search,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
              {
                artist_name: {
                  contains: query.search,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.concert.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { [query.sort]: query.order },
        select: {
          ...this.concertSummarySelect,
          _count: {
            select: {
              ticket_types: true,
              orders: true,
              tickets: true,
              staff_assignments: true,
            },
          },
        },
      }),
      this.prisma.concert.count({ where }),
    ]);

    return {
      items: items.map((concert) => this.mapConcertCounts(concert)),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        total_pages: Math.ceil(total / query.limit),
      },
    };
  }

  async findOne(organizerId: string, concertId: string) {
    const concert = await this.prisma.concert.findFirst({
      where: {
        id: concertId,
        organizer_id: organizerId,
      },
      select: {
        ...this.concertSummarySelect,
        _count: {
          select: {
            ticket_types: true,
            orders: true,
            tickets: true,
            staff_assignments: true,
          },
        },
        ticket_types: {
          select: {
            total_quantity: true,
            reserved_quantity: true,
            sold_quantity: true,
            _count: { select: { seats: true } },
          },
        },
      },
    });

    if (!concert) {
      throw this.notFound();
    }

    const totalSeats = concert.ticket_types.reduce(
      (sum, ticketType) => sum + ticketType._count.seats,
      0,
    );
    const totalCapacity = concert.ticket_types.reduce(
      (sum, ticketType) => sum + ticketType.total_quantity,
      0,
    );
    const soldQuantity = concert.ticket_types.reduce(
      (sum, ticketType) => sum + ticketType.sold_quantity,
      0,
    );
    const reservedQuantity = concert.ticket_types.reduce(
      (sum, ticketType) => sum + ticketType.reserved_quantity,
      0,
    );
    const { ticket_types: _ticketTypes, ...summary } = concert;
    void _ticketTypes;

    return {
      ...this.mapConcertCounts(summary),
      statistics: {
        total_seats: totalSeats,
        total_capacity: totalCapacity,
        sold_quantity: soldQuantity,
        reserved_quantity: reservedQuantity,
      },
    };
  }

  async update(organizerId: string, concertId: string, dto: UpdateConcertDto) {
    const current = await this.findOwnedConcert(organizerId, concertId);

    if (
      current.status === ConcertStatus.CANCELLED ||
      current.status === ConcertStatus.FINISHED
    ) {
      throw new ConflictException({
        code: 'CONCERT_NOT_EDITABLE',
        message: 'Concert đã hủy hoặc kết thúc không thể chỉnh sửa.',
      });
    }

    if (
      dto.required_staff_count !== undefined &&
      current.status !== ConcertStatus.DRAFT
    ) {
      throw new ConflictException({
        code: 'STAFF_REQUIREMENT_LOCKED',
        message:
          'Số lượng nhân viên soát vé chỉ có thể thay đổi khi concert còn là bản nháp.',
      });
    }

    const dates = this.validateDates({
      starts_at: dto.starts_at ?? current.starts_at.toISOString(),
      ends_at:
        dto.ends_at === ''
          ? undefined
          : (dto.ends_at ?? current.ends_at?.toISOString()),
      sales_starts_at:
        dto.sales_starts_at ?? current.sales_starts_at.toISOString(),
      sales_ends_at: dto.sales_ends_at ?? current.sales_ends_at.toISOString(),
    });

    return this.prisma.concert.update({
      where: { id: concertId },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.artist_name !== undefined
          ? { artist_name: dto.artist_name.trim() }
          : {}),
        ...(dto.description !== undefined
          ? { description: this.optionalText(dto.description) }
          : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.seat_map_url !== undefined
          ? { seat_map_url: this.optionalText(dto.seat_map_url) }
          : {}),
        ...(dto.cover_image_url !== undefined
          ? { cover_image_url: this.optionalText(dto.cover_image_url) }
          : {}),
        ...(dto.thumbnail_url !== undefined
          ? { thumbnail_url: this.optionalText(dto.thumbnail_url) }
          : {}),
        ...(dto.venue_name !== undefined
          ? { venue_name: dto.venue_name.trim() }
          : {}),
        ...(dto.venue_address !== undefined
          ? { venue_address: this.optionalText(dto.venue_address) }
          : {}),
        ...(dto.required_staff_count !== undefined
          ? { required_staff_count: dto.required_staff_count }
          : {}),
        ...dates,
      },
      select: this.concertSummarySelect,
    });
  }

  async submitForReview(organizerId: string, concertId: string) {
    const current = await this.findOwnedConcert(organizerId, concertId);

    if (current.status !== ConcertStatus.DRAFT) {
      throw new ConflictException({
        code: 'CONCERT_NOT_DRAFT',
        message: 'Chỉ concert ở trạng thái bản nháp mới có thể gửi duyệt.',
      });
    }

    return this.prisma.concert.update({
      where: { id: concertId },
      data: { status: ConcertStatus.PENDING_REVIEW },
      select: this.concertSummarySelect,
    });
  }

  async getAssignedStaff(organizerId: string, concertId: string) {
    const concert = await this.prisma.concert.findFirst({
      where: { id: concertId, organizer_id: organizerId },
      select: {
        id: true,
        required_staff_count: true,
        staff_assignments: {
          orderBy: { assigned_at: 'asc' },
          select: {
            assigned_at: true,
            password_ciphertext: true,
            staff: {
              select: {
                id: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!concert) {
      throw this.notFound();
    }

    return {
      concert_id: concert.id,
      required_staff_count: concert.required_staff_count,
      assigned_staff_count: concert.staff_assignments.length,
      staff_accounts: concert.staff_assignments.map((assignment) => ({
        id: assignment.staff.id,
        email: assignment.staff.email,
        password: decryptStaffPassword(assignment.password_ciphertext),
        assigned_at: assignment.assigned_at,
      })),
    };
  }

  async remove(organizerId: string, concertId: string) {
    const current = await this.prisma.concert.findFirst({
      where: { id: concertId, organizer_id: organizerId },
      include: { _count: { select: { orders: true } } },
    });

    if (!current) {
      throw this.notFound();
    }

    if (current.status === ConcertStatus.FINISHED) {
      throw new ConflictException({
        code: 'FINISHED_CONCERT_CANNOT_BE_DELETED',
        message: 'Concert đã kết thúc không thể xóa.',
      });
    }

    if (current.status === ConcertStatus.CANCELLED) {
      throw new ConflictException({
        code: 'CONCERT_ALREADY_CANCELLED',
        message: 'Concert đã được hủy trước đó.',
      });
    }

    if (current.status === ConcertStatus.DRAFT && current._count.orders === 0) {
      await this.prisma.concert.delete({ where: { id: concertId } });
      return { id: concertId, action: 'DELETED' as const };
    }

    const cancelled = await this.prisma.concert.update({
      where: { id: concertId },
      data: { status: ConcertStatus.CANCELLED },
      select: this.concertSummarySelect,
    });

    return { ...cancelled, action: 'CANCELLED' as const };
  }

  private async findOwnedConcert(organizerId: string, concertId: string) {
    const concert = await this.prisma.concert.findFirst({
      where: { id: concertId, organizer_id: organizerId },
    });

    if (!concert) {
      throw this.notFound();
    }

    return concert;
  }

  private validateDates(dto: {
    starts_at: string;
    ends_at?: string;
    sales_starts_at: string;
    sales_ends_at: string;
  }) {
    const startsAt = new Date(dto.starts_at);
    const endsAt = dto.ends_at ? new Date(dto.ends_at) : null;
    const salesStartsAt = new Date(dto.sales_starts_at);
    const salesEndsAt = new Date(dto.sales_ends_at);

    if (salesStartsAt >= salesEndsAt) {
      throw new BadRequestException({
        code: 'INVALID_SALES_WINDOW',
        message: 'Thời gian mở bán phải trước thời gian đóng bán.',
      });
    }

    if (salesEndsAt > startsAt) {
      throw new BadRequestException({
        code: 'SALES_ENDS_AFTER_CONCERT_START',
        message: 'Thời gian đóng bán không được sau thời gian bắt đầu concert.',
      });
    }

    if (endsAt && startsAt >= endsAt) {
      throw new BadRequestException({
        code: 'INVALID_CONCERT_WINDOW',
        message: 'Thời gian kết thúc phải sau thời gian bắt đầu concert.',
      });
    }

    return {
      starts_at: startsAt,
      ends_at: endsAt,
      sales_starts_at: salesStartsAt,
      sales_ends_at: salesEndsAt,
    };
  }

  private optionalText(value?: string) {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  }

  private mapConcertCounts<
    T extends {
      _count: {
        ticket_types: number;
        orders: number;
        tickets: number;
        staff_assignments: number;
      };
    },
  >(concert: T) {
    const { _count, ...data } = concert;
    return {
      ...data,
      counts: {
        ticket_types: _count.ticket_types,
        orders: _count.orders,
        tickets: _count.tickets,
        assigned_staff: _count.staff_assignments,
      },
    };
  }

  private notFound() {
    return new NotFoundException({
      code: 'CONCERT_NOT_FOUND',
      message: 'Không tìm thấy concert hoặc bạn không có quyền truy cập.',
    });
  }

  private readonly concertSummarySelect = {
    id: true,
    organizer_id: true,
    title: true,
    category: true,
    artist_name: true,
    artist_bio: true,
    description: true,
    seat_map_url: true,
    cover_image_url: true,
    thumbnail_url: true,
    venue_name: true,
    venue_address: true,
    starts_at: true,
    ends_at: true,
    sales_starts_at: true,
    sales_ends_at: true,
    required_staff_count: true,
    status: true,
    created_at: true,
    updated_at: true,
  } satisfies Prisma.ConcertSelect;
}
