import { ConflictException } from '@nestjs/common';
import { ConcertStatus } from '@prisma/client';
import { PrismaService } from '../../core/database/prisma.service';
import { encryptStaffPassword } from '../../core/security/staff-credential.crypto';
import { EventsService } from './events.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashed-temporary-password'),
}));

process.env.STAFF_CREDENTIAL_ENCRYPTION_KEY = 'staff-test-encryption-key';

describe('EventsService staff credential provisioning', () => {
  const tx = {
    concert: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    role: { findUnique: jest.fn() },
    user: { create: jest.fn() },
    concertStaffAssignment: {
      create: jest.fn(),
      deleteMany: jest.fn(),
    },
  };
  const prisma = {
    concert: { findUnique: jest.fn(), update: jest.fn() },
    $transaction: jest.fn(),
  };

  let service: EventsService;
  const concert = {
    id: 'concert-1',
    title: 'Aurora Falls Live',
    status: ConcertStatus.PENDING_REVIEW,
    required_staff_count: 2,
    starts_at: new Date('2026-12-20T12:00:00.000Z'),
    ends_at: new Date('2026-12-20T16:00:00.000Z'),
    staff_assignments: [],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation(
      async (callback: (client: typeof tx) => unknown) => callback(tx),
    );
    tx.role.findUnique.mockResolvedValue({ id: 'staff-role-id' });
    tx.user.create
      .mockResolvedValueOnce({ id: 'staff-1' })
      .mockResolvedValueOnce({ id: 'staff-2' });
    tx.concertStaffAssignment.create.mockResolvedValue({ id: 'assignment' });
    tx.concertStaffAssignment.deleteMany.mockResolvedValue({ count: 0 });
    service = new EventsService(prisma as unknown as PrismaService);
  });

  it('creates event-specific login credentials and publishes atomically', async () => {
    const assignedAt = new Date('2026-07-14T08:00:00.000Z');
    prisma.concert.findUnique.mockResolvedValue(concert);
    tx.concert.findUnique.mockResolvedValue(concert);
    tx.concert.update.mockResolvedValue({
      ...concert,
      status: ConcertStatus.PUBLISHED,
      staff_assignments: [
        {
          assigned_at: assignedAt,
          password_ciphertext: encryptStaffPassword('TB@1first'),
          staff: {
            id: 'staff-1',
            email: 'staff.concert1.01.a1b2c3@ticketbox.com',
          },
        },
        {
          assigned_at: assignedAt,
          password_ciphertext: encryptStaffPassword('TB@1second'),
          staff: {
            id: 'staff-2',
            email: 'staff.concert1.02.d4e5f6@ticketbox.com',
          },
        },
      ],
    });

    const result = await service.updateStatus(
      concert.id,
      ConcertStatus.PUBLISHED,
      'admin-1',
    );

    expect(tx.user.create).toHaveBeenCalledTimes(2);
    expect(tx.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: expect.stringMatching(
          /^staff\.concert1\.01\.[a-f0-9]{6}@ticketbox\.com$/,
        ),
        password_hash: 'hashed-temporary-password',
        full_name: 'Event Staff 1',
        phone: null,
        role_id: 'staff-role-id',
      }),
      select: { id: true },
    });
    expect(tx.concertStaffAssignment.create).toHaveBeenCalledTimes(2);
    expect(tx.concertStaffAssignment.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        concert_id: 'concert-1',
        staff_id: 'staff-1',
        assigned_by: 'admin-1',
        password_ciphertext: expect.stringMatching(/^v1\./),
      }),
    });
    expect(result.staff_accounts[0]).toEqual({
      id: 'staff-1',
      email: 'staff.concert1.01.a1b2c3@ticketbox.com',
      password: 'TB@1first',
      assigned_at: assignedAt,
    });
    expect(result.staff_accounts[0]).not.toHaveProperty('full_name');
    expect(result.staff_accounts[0]).not.toHaveProperty('phone');
  });

  it('does not create duplicate accounts when an approved concert is retried', async () => {
    const existing = {
      ...concert,
      status: ConcertStatus.PUBLISHED,
      required_staff_count: 1,
      staff_assignments: [
        {
          id: 'assignment-1',
          staff_id: 'staff-1',
          password_ciphertext: encryptStaffPassword('TB@1existing'),
          assigned_at: new Date('2026-07-14T08:00:00.000Z'),
          staff: {
            id: 'staff-1',
            email: 'staff.concert1.01.existing@ticketbox.com',
          },
        },
      ],
    };
    prisma.concert.findUnique.mockResolvedValue(existing);
    tx.concert.findUnique.mockResolvedValue(existing);
    tx.concert.update.mockResolvedValue(existing);

    const result = await service.updateStatus(
      concert.id,
      ConcertStatus.PUBLISHED,
      'admin-1',
    );

    expect(tx.user.create).not.toHaveBeenCalled();
    expect(tx.concertStaffAssignment.create).not.toHaveBeenCalled();
    expect(result.assigned_staff_count).toBe(1);
  });

  it('rejects approval when the STAFF role is missing', async () => {
    prisma.concert.findUnique.mockResolvedValue(concert);
    tx.concert.findUnique.mockResolvedValue(concert);
    tx.role.findUnique.mockResolvedValue(null);

    await expect(
      service.updateStatus(concert.id, ConcertStatus.PUBLISHED, 'admin-1'),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(tx.user.create).not.toHaveBeenCalled();
    expect(tx.concert.update).not.toHaveBeenCalled();
  });
});
