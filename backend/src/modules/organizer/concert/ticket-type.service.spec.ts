import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ConcertStatus } from '@prisma/client';
import { PrismaService } from '../../../core/database/prisma.service';
import { TicketTypeService } from './ticket-type.service';

describe('TicketTypeService', () => {
  const prisma = {
    concert: {
      findFirst: jest.fn(),
    },
    ticketType: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  let service: TicketTypeService;

  const editableConcert = {
    id: 'concert-1',
    status: ConcertStatus.DRAFT,
    sales_starts_at: new Date('2026-10-01T02:00:00.000Z'),
    sales_ends_at: new Date('2026-12-20T10:00:00.000Z'),
  };

  const validDto = {
    code: 'svip',
    name: 'Super VIP',
    price: 2500000,
    currency: 'vnd',
    total_quantity: 500,
    max_per_user: 2,
    sales_starts_at: '2026-10-01T02:00:00.000Z',
    sales_ends_at: '2026-12-20T10:00:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new TicketTypeService(prisma as unknown as PrismaService);
  });

  it('creates a ticket type for an owned editable concert', async () => {
    prisma.concert.findFirst.mockResolvedValue(editableConcert);
    prisma.ticketType.create.mockResolvedValue({
      id: 'ticket-type-1',
      code: 'SVIP',
    });

    await service.create('organizer-1', 'concert-1', validDto);

    const [createArgs] = prisma.ticketType.create.mock.calls[0] as unknown as [
      {
        data: {
          concert_id: string;
          code: string;
          currency: string;
          total_quantity: number;
        };
      },
    ];
    expect(createArgs.data.concert_id).toBe('concert-1');
    expect(createArgs.data.code).toBe('SVIP');
    expect(createArgs.data.currency).toBe('VND');
    expect(createArgs.data.total_quantity).toBe(500);
  });

  it('does not expose ticket types when the concert is not owned', async () => {
    prisma.concert.findFirst.mockResolvedValue(null);

    await expect(
      service.findAll('organizer-1', 'other-concert'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects a ticket sales window outside the concert sales window', async () => {
    prisma.concert.findFirst.mockResolvedValue(editableConcert);

    await expect(
      service.create('organizer-1', 'concert-1', {
        ...validDto,
        sales_starts_at: '2026-09-30T02:00:00.000Z',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects updates on cancelled concerts', async () => {
    prisma.concert.findFirst.mockResolvedValue({
      ...editableConcert,
      status: ConcertStatus.CANCELLED,
    });

    await expect(
      service.update('organizer-1', 'concert-1', 'ticket-type-1', {
        price: 2000000,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects reducing total quantity below sold and reserved quantity', async () => {
    prisma.concert.findFirst.mockResolvedValue(editableConcert);
    prisma.ticketType.findFirst.mockResolvedValue({
      id: 'ticket-type-1',
      sold_quantity: 8,
      reserved_quantity: 2,
      sales_starts_at: null,
      sales_ends_at: null,
    });

    await expect(
      service.update('organizer-1', 'concert-1', 'ticket-type-1', {
        total_quantity: 9,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('deletes an unused ticket type', async () => {
    prisma.concert.findFirst.mockResolvedValue(editableConcert);
    prisma.ticketType.findFirst.mockResolvedValue({
      id: 'ticket-type-1',
      sold_quantity: 0,
      reserved_quantity: 0,
    });
    prisma.ticketType.delete.mockResolvedValue({ id: 'ticket-type-1' });

    await expect(
      service.remove('organizer-1', 'concert-1', 'ticket-type-1'),
    ).resolves.toEqual({ id: 'ticket-type-1', action: 'DELETED' });
  });
});
