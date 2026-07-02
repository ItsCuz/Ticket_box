import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConcertStatus, Prisma, TicketZoneType } from '@prisma/client';
import { PrismaService } from '../../../core/database/prisma.service';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';

@Injectable()
export class TicketTypeService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    organizerId: string,
    concertId: string,
    dto: CreateTicketTypeDto,
  ) {
    const concert = await this.findEditableConcert(organizerId, concertId);
    const salesWindow = this.resolveSalesWindow(concert, dto);

    try {
      return await this.prisma.ticketType.create({
        data: {
          concert_id: concertId,
          code: dto.code.trim().toUpperCase(),
          name: dto.name.trim(),
          price: dto.price,
          currency: dto.currency?.trim().toUpperCase() ?? 'VND',
          total_quantity: dto.total_quantity,
          max_per_user: dto.max_per_user ?? 2,
          type: dto.type ?? TicketZoneType.SEATING,
          color_code: this.optionalText(dto.color_code),
          svg_ref: this.optionalText(dto.svg_ref),
          detailed_map_url: this.optionalText(dto.detailed_map_url),
          ...salesWindow,
        },
        select: this.ticketTypeSelect,
      });
    } catch (error) {
      this.throwIfUniqueCodeConflict(error);
      throw error;
    }
  }

  async findAll(organizerId: string, concertId: string) {
    await this.findOwnedConcert(organizerId, concertId);

    return this.prisma.ticketType.findMany({
      where: { concert_id: concertId },
      orderBy: [{ price: 'desc' }, { created_at: 'asc' }],
      select: this.ticketTypeSelect,
    });
  }

  async update(
    organizerId: string,
    concertId: string,
    ticketTypeId: string,
    dto: UpdateTicketTypeDto,
  ) {
    const concert = await this.findEditableConcert(organizerId, concertId);
    const current = await this.findOwnedTicketType(concertId, ticketTypeId);
    const salesWindow = this.resolveSalesWindow(concert, {
      sales_starts_at:
        dto.sales_starts_at === ''
          ? undefined
          : (dto.sales_starts_at ?? current.sales_starts_at?.toISOString()),
      sales_ends_at:
        dto.sales_ends_at === ''
          ? undefined
          : (dto.sales_ends_at ?? current.sales_ends_at?.toISOString()),
    });

    if (
      dto.total_quantity !== undefined &&
      dto.total_quantity < current.reserved_quantity + current.sold_quantity
    ) {
      throw new ConflictException({
        code: 'TICKET_QUANTITY_TOO_SMALL',
        message: 'Tong so ve khong duoc nho hon so ve da ban va dang giu cho.',
      });
    }

    try {
      return await this.prisma.ticketType.update({
        where: { id: ticketTypeId },
        data: {
          ...(dto.code !== undefined
            ? { code: dto.code.trim().toUpperCase() }
            : {}),
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.price !== undefined ? { price: dto.price } : {}),
          ...(dto.currency !== undefined
            ? { currency: dto.currency.trim().toUpperCase() }
            : {}),
          ...(dto.total_quantity !== undefined
            ? { total_quantity: dto.total_quantity }
            : {}),
          ...(dto.max_per_user !== undefined
            ? { max_per_user: dto.max_per_user }
            : {}),
          ...(dto.type !== undefined ? { type: dto.type } : {}),
          ...(dto.color_code !== undefined
            ? { color_code: this.optionalText(dto.color_code) }
            : {}),
          ...(dto.svg_ref !== undefined
            ? { svg_ref: this.optionalText(dto.svg_ref) }
            : {}),
          ...(dto.detailed_map_url !== undefined
            ? { detailed_map_url: this.optionalText(dto.detailed_map_url) }
            : {}),
          ...salesWindow,
        },
        select: this.ticketTypeSelect,
      });
    } catch (error) {
      this.throwIfUniqueCodeConflict(error);
      throw error;
    }
  }

  async remove(organizerId: string, concertId: string, ticketTypeId: string) {
    await this.findEditableConcert(organizerId, concertId);
    const current = await this.findOwnedTicketType(concertId, ticketTypeId);

    if (current.sold_quantity > 0 || current.reserved_quantity > 0) {
      throw new ConflictException({
        code: 'TICKET_TYPE_HAS_TRANSACTIONS',
        message:
          'Hang ve da co giao dich nen khong the xoa. Hay dung ban bang cach dat tong so ve ve muc hien tai.',
      });
    }

    await this.prisma.ticketType.delete({ where: { id: ticketTypeId } });
    return { id: ticketTypeId, action: 'DELETED' as const };
  }

  private async findOwnedConcert(organizerId: string, concertId: string) {
    const concert = await this.prisma.concert.findFirst({
      where: { id: concertId, organizer_id: organizerId },
      select: {
        id: true,
        status: true,
        sales_starts_at: true,
        sales_ends_at: true,
      },
    });

    if (!concert) {
      throw new NotFoundException({
        code: 'CONCERT_NOT_FOUND',
        message: 'Khong tim thay concert hoac ban khong co quyen truy cap.',
      });
    }

    return concert;
  }

  private async findEditableConcert(organizerId: string, concertId: string) {
    const concert = await this.findOwnedConcert(organizerId, concertId);

    if (
      concert.status === ConcertStatus.CANCELLED ||
      concert.status === ConcertStatus.FINISHED
    ) {
      throw new ConflictException({
        code: 'CONCERT_NOT_EDITABLE',
        message: 'Concert da huy hoac ket thuc khong the cau hinh hang ve.',
      });
    }

    return concert;
  }

  private async findOwnedTicketType(concertId: string, ticketTypeId: string) {
    const ticketType = await this.prisma.ticketType.findFirst({
      where: { id: ticketTypeId, concert_id: concertId },
    });

    if (!ticketType) {
      throw new NotFoundException({
        code: 'TICKET_TYPE_NOT_FOUND',
        message: 'Khong tim thay hang ve trong concert nay.',
      });
    }

    return ticketType;
  }

  private resolveSalesWindow(
    concert: {
      sales_starts_at: Date;
      sales_ends_at: Date;
    },
    dto: {
      sales_starts_at?: string;
      sales_ends_at?: string;
    },
  ) {
    const salesStartsAt = dto.sales_starts_at
      ? new Date(dto.sales_starts_at)
      : null;
    const salesEndsAt = dto.sales_ends_at ? new Date(dto.sales_ends_at) : null;

    if (salesStartsAt && salesEndsAt && salesStartsAt >= salesEndsAt) {
      throw new BadRequestException({
        code: 'INVALID_TICKET_SALES_WINDOW',
        message: 'Thoi gian mo ban hang ve phai truoc thoi gian dong ban.',
      });
    }

    if (salesStartsAt && salesStartsAt < concert.sales_starts_at) {
      throw new BadRequestException({
        code: 'TICKET_SALES_STARTS_TOO_EARLY',
        message:
          'Thoi gian mo ban hang ve khong duoc truoc thoi gian mo ban concert.',
      });
    }

    if (salesEndsAt && salesEndsAt > concert.sales_ends_at) {
      throw new BadRequestException({
        code: 'TICKET_SALES_ENDS_TOO_LATE',
        message:
          'Thoi gian dong ban hang ve khong duoc sau thoi gian dong ban concert.',
      });
    }

    return {
      sales_starts_at: salesStartsAt,
      sales_ends_at: salesEndsAt,
    };
  }

  private throwIfUniqueCodeConflict(error: unknown) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException({
        code: 'TICKET_TYPE_CODE_EXISTS',
        message: 'Ma hang ve da ton tai trong concert nay.',
      });
    }
  }

  private optionalText(value?: string) {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  }

  private readonly ticketTypeSelect = {
    id: true,
    concert_id: true,
    code: true,
    name: true,
    price: true,
    currency: true,
    total_quantity: true,
    reserved_quantity: true,
    sold_quantity: true,
    max_per_user: true,
    type: true,
    color_code: true,
    svg_ref: true,
    detailed_map_url: true,
    sales_starts_at: true,
    sales_ends_at: true,
    created_at: true,
    updated_at: true,
    _count: {
      select: {
        seats: true,
        order_items: true,
        tickets: true,
      },
    },
  } satisfies Prisma.TicketTypeSelect;
}
