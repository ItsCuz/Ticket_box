import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConcertStatus, TicketZoneType } from '@prisma/client';
import { PrismaService } from '../../../core/database/prisma.service';
import { CreateSeatBatchDto } from './dto/create-seat-batch.dto';

@Injectable()
export class LayoutService {
  constructor(private readonly prisma: PrismaService) {}

  async findSeats(
    organizerId: string,
    concertId: string,
    ticketTypeId: string,
  ) {
    await this.findOwnedTicketType(organizerId, concertId, ticketTypeId);

    return this.prisma.seat.findMany({
      where: { ticket_type_id: ticketTypeId },
      orderBy: [{ seat_code: 'asc' }],
      select: this.seatSelect,
    });
  }

  async createSeatBatch(
    organizerId: string,
    concertId: string,
    ticketTypeId: string,
    dto: CreateSeatBatchDto,
  ) {
    const ticketType = await this.findOwnedTicketType(
      organizerId,
      concertId,
      ticketTypeId,
    );

    if (
      ticketType.concert.status === ConcertStatus.CANCELLED ||
      ticketType.concert.status === ConcertStatus.FINISHED
    ) {
      throw new ConflictException({
        code: 'CONCERT_NOT_EDITABLE',
        message: 'Concert da huy hoac ket thuc khong the cau hinh ghe.',
      });
    }

    if (ticketType.type !== TicketZoneType.SEATING) {
      throw new BadRequestException({
        code: 'ZONE_IS_NOT_SEATING',
        message: 'Chi zone dang SEATING moi duoc tao danh sach ghe.',
      });
    }

    const currentSeatCount = await this.prisma.seat.count({
      where: { ticket_type_id: ticketTypeId },
    });

    if (currentSeatCount + dto.quantity > ticketType.total_quantity) {
      throw new ConflictException({
        code: 'SEAT_COUNT_EXCEEDS_CAPACITY',
        message: 'Tong so ghe khong duoc vuot qua tong so ve cua hang ve.',
      });
    }

    const rowLabel = dto.row_label.trim().toUpperCase();
    const seatCodes = Array.from({ length: dto.quantity }, (_, index) => {
      return `${rowLabel}${dto.start_number + index}`;
    });

    const existingSeats = await this.prisma.seat.findMany({
      where: {
        ticket_type_id: ticketTypeId,
        seat_code: { in: seatCodes },
      },
      select: { seat_code: true },
    });

    if (existingSeats.length > 0) {
      throw new ConflictException({
        code: 'SEAT_CODE_EXISTS',
        message: `Ghe da ton tai: ${existingSeats
          .map((seat) => seat.seat_code)
          .join(', ')}.`,
      });
    }

    const svgPrefix = dto.svg_prefix?.trim();
    await this.prisma.seat.createMany({
      data: seatCodes.map((seatCode) => ({
        ticket_type_id: ticketTypeId,
        seat_code: seatCode,
        svg_ref: svgPrefix ? `${svgPrefix}_${seatCode}` : null,
      })),
    });

    const seats = await this.prisma.seat.findMany({
      where: {
        ticket_type_id: ticketTypeId,
        seat_code: { in: seatCodes },
      },
      orderBy: { seat_code: 'asc' },
      select: this.seatSelect,
    });

    return {
      created: seats.length,
      seats,
    };
  }

  private async findOwnedTicketType(
    organizerId: string,
    concertId: string,
    ticketTypeId: string,
  ) {
    const ticketType = await this.prisma.ticketType.findFirst({
      where: {
        id: ticketTypeId,
        concert_id: concertId,
        concert: { organizer_id: organizerId },
      },
      include: {
        concert: {
          select: {
            id: true,
            status: true,
          },
        },
      },
    });

    if (!ticketType) {
      throw new NotFoundException({
        code: 'TICKET_TYPE_NOT_FOUND',
        message: 'Khong tim thay hang ve trong concert nay.',
      });
    }

    return ticketType;
  }

  private readonly seatSelect = {
    id: true,
    ticket_type_id: true,
    seat_code: true,
    svg_ref: true,
    status: true,
    created_at: true,
    updated_at: true,
  };
}
