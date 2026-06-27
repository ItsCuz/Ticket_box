import { BadRequestException, ConflictException } from '@nestjs/common';
import { ConcertStatus, TicketZoneType } from '@prisma/client';
import { PrismaService } from '../../../core/database/prisma.service';
import { LayoutService } from './layout.service';

describe('LayoutService', () => {
  const prisma = {
    ticketType: {
      findFirst: jest.fn(),
    },
    seat: {
      count: jest.fn(),
      findMany: jest.fn(),
      createMany: jest.fn(),
    },
  };

  let service: LayoutService;

  const seatingTicketType = {
    id: 'ticket-type-1',
    concert_id: 'concert-1',
    type: TicketZoneType.SEATING,
    total_quantity: 100,
    concert: {
      id: 'concert-1',
      status: ConcertStatus.DRAFT,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new LayoutService(prisma as unknown as PrismaService);
  });

  it('creates a batch of seats for a seating zone', async () => {
    prisma.ticketType.findFirst.mockResolvedValue(seatingTicketType);
    prisma.seat.count.mockResolvedValue(0);
    prisma.seat.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([
      { id: 'seat-1', seat_code: 'A1' },
      { id: 'seat-2', seat_code: 'A2' },
    ]);
    prisma.seat.createMany.mockResolvedValue({ count: 2 });

    const result = await service.createSeatBatch(
      'organizer-1',
      'concert-1',
      'ticket-type-1',
      {
        row_label: 'a',
        start_number: 1,
        quantity: 2,
        svg_prefix: 'vip',
      },
    );

    expect(prisma.seat.createMany).toHaveBeenCalledWith({
      data: [
        {
          ticket_type_id: 'ticket-type-1',
          seat_code: 'A1',
          svg_ref: 'vip_A1',
        },
        {
          ticket_type_id: 'ticket-type-1',
          seat_code: 'A2',
          svg_ref: 'vip_A2',
        },
      ],
    });
    expect(result.created).toBe(2);
  });

  it('rejects creating seats for a standing zone', async () => {
    prisma.ticketType.findFirst.mockResolvedValue({
      ...seatingTicketType,
      type: TicketZoneType.STANDING,
    });

    await expect(
      service.createSeatBatch('organizer-1', 'concert-1', 'ticket-type-1', {
        row_label: 'A',
        start_number: 1,
        quantity: 2,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects creating seats beyond ticket type capacity', async () => {
    prisma.ticketType.findFirst.mockResolvedValue(seatingTicketType);
    prisma.seat.count.mockResolvedValue(99);

    await expect(
      service.createSeatBatch('organizer-1', 'concert-1', 'ticket-type-1', {
        row_label: 'A',
        start_number: 1,
        quantity: 2,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
