import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ConcertStatus, EventCategory } from '@prisma/client';
import { PrismaService } from '../../../core/database/prisma.service';
import { encryptStaffPassword } from '../../../core/security/staff-credential.crypto';
import { ConcertService } from './concert.service';

process.env.STAFF_CREDENTIAL_ENCRYPTION_KEY = 'staff-test-encryption-key';

describe('ConcertService', () => {
  const prisma = {
    concert: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  let service: ConcertService;

  const validDto = {
    title: 'TicketBox Live',
    artist_name: 'Artist A',
    description: 'Description',
    category: EventCategory.CONCERT,
    seat_map_url: 'https://example.com/layouts/overview.svg',
    venue_name: 'My Dinh Stadium',
    venue_address: 'Ha Noi',
    required_staff_count: 8,
    sales_starts_at: '2026-10-01T02:00:00.000Z',
    sales_ends_at: '2026-12-20T10:00:00.000Z',
    starts_at: '2026-12-20T12:00:00.000Z',
    ends_at: '2026-12-20T16:00:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ConcertService(prisma as unknown as PrismaService);
  });

  it('creates a draft concert owned by the authenticated organizer', async () => {
    prisma.concert.create.mockResolvedValue({
      id: 'concert-1',
      organizer_id: 'organizer-1',
      status: ConcertStatus.DRAFT,
    });

    await service.create('organizer-1', validDto);

    const [createArgs] = prisma.concert.create.mock.calls[0] as unknown as [
      {
        data: {
          organizer_id: string;
          status: ConcertStatus;
          title: string;
          category: EventCategory;
          seat_map_url: string | null;
          required_staff_count: number;
        };
      },
    ];
    expect(createArgs.data.organizer_id).toBe('organizer-1');
    expect(createArgs.data.status).toBe(ConcertStatus.DRAFT);
    expect(createArgs.data.title).toBe('TicketBox Live');
    expect(createArgs.data.category).toBe(EventCategory.CONCERT);
    expect(createArgs.data.required_staff_count).toBe(8);
    expect(createArgs.data.seat_map_url).toBe(
      'https://example.com/layouts/overview.svg',
    );
  });

  it('rejects an invalid sales window', async () => {
    await expect(
      service.create('organizer-1', {
        ...validDto,
        sales_starts_at: '2026-12-20T11:00:00.000Z',
        sales_ends_at: '2026-12-20T10:00:00.000Z',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('always filters the concert list by organizer ownership', async () => {
    prisma.$transaction.mockResolvedValue([[], 0]);

    await service.findAll('organizer-1', {
      page: 1,
      limit: 10,
      search: 'live',
      sort: 'created_at',
      order: 'desc',
    });

    const [findManyArgs] = prisma.concert.findMany.mock.calls[0] as unknown as [
      { where: { organizer_id: string } },
    ];
    const [countArgs] = prisma.concert.count.mock.calls[0] as unknown as [
      { where: { organizer_id: string } },
    ];
    expect(findManyArgs.where.organizer_id).toBe('organizer-1');
    expect(countArgs.where.organizer_id).toBe('organizer-1');
  });

  it('does not expose a concert owned by another organizer', async () => {
    prisma.concert.findFirst.mockResolvedValue(null);

    await expect(
      service.findOne('organizer-1', 'concert-owned-by-someone-else'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns only staff accounts assigned to an owned concert', async () => {
    prisma.concert.findFirst.mockResolvedValue({
      id: 'concert-1',
      required_staff_count: 2,
      staff_assignments: [
        {
          assigned_at: new Date('2026-07-14T08:00:00.000Z'),
          password_ciphertext: encryptStaffPassword('TB@1staff-demo'),
          staff: {
            id: 'staff-1',
            email: 'staff1@ticketbox.com',
          },
        },
      ],
    });

    const result = await service.getAssignedStaff('organizer-1', 'concert-1');

    expect(prisma.concert.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'concert-1', organizer_id: 'organizer-1' },
      }),
    );
    expect(result.assigned_staff_count).toBe(1);
    expect(result.staff_accounts[0].email).toBe('staff1@ticketbox.com');
    expect(result.staff_accounts[0].password).toBe('TB@1staff-demo');
    expect(result.staff_accounts[0]).not.toHaveProperty('full_name');
    expect(result.staff_accounts[0]).not.toHaveProperty('phone');
  });

  it('hard deletes a draft concert without orders', async () => {
    prisma.concert.findFirst.mockResolvedValue({
      id: 'concert-1',
      status: ConcertStatus.DRAFT,
      _count: { orders: 0 },
    });
    prisma.concert.delete.mockResolvedValue({ id: 'concert-1' });

    await expect(service.remove('organizer-1', 'concert-1')).resolves.toEqual({
      id: 'concert-1',
      action: 'DELETED',
    });
    expect(prisma.concert.delete).toHaveBeenCalledWith({
      where: { id: 'concert-1' },
    });
  });

  it('cancels a concert that already has orders', async () => {
    prisma.concert.findFirst.mockResolvedValue({
      id: 'concert-1',
      status: ConcertStatus.DRAFT,
      _count: { orders: 2 },
    });
    prisma.concert.update.mockResolvedValue({
      id: 'concert-1',
      status: ConcertStatus.CANCELLED,
    });

    const result = await service.remove('organizer-1', 'concert-1');

    expect(prisma.concert.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'concert-1' },
        data: { status: ConcertStatus.CANCELLED },
      }),
    );
    expect(result).toEqual(expect.objectContaining({ action: 'CANCELLED' }));
  });

  it('submits a draft concert for admin review', async () => {
    prisma.concert.findFirst.mockResolvedValue({
      id: 'concert-1',
      status: ConcertStatus.DRAFT,
    });
    prisma.concert.update.mockResolvedValue({
      id: 'concert-1',
      status: ConcertStatus.PENDING_REVIEW,
    });

    const result = await service.submitForReview('organizer-1', 'concert-1');

    expect(prisma.concert.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'concert-1' },
        data: { status: ConcertStatus.PENDING_REVIEW },
      }),
    );
    expect(result).toEqual(
      expect.objectContaining({ status: ConcertStatus.PENDING_REVIEW }),
    );
  });

  it('rejects submitting a non-draft concert for admin review', async () => {
    prisma.concert.findFirst.mockResolvedValue({
      id: 'concert-1',
      status: ConcertStatus.PUBLISHED,
    });

    await expect(
      service.submitForReview('organizer-1', 'concert-1'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects deleting a finished concert', async () => {
    prisma.concert.findFirst.mockResolvedValue({
      id: 'concert-1',
      status: ConcertStatus.FINISHED,
      _count: { orders: 10 },
    });

    await expect(
      service.remove('organizer-1', 'concert-1'),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
