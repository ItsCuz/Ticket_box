import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PrismaService } from '../../../core/database/prisma.service';
import { VipGuestService } from './vip-guest.service';

describe('VipGuestService', () => {
  const prisma = {
    concert: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
    },
    guestImportBatch: {
      create: jest.fn(),
      update: jest.fn(),
      findFirst: jest.fn(),
    },
    vipGuest: {
      createMany: jest.fn(),
      findMany: jest.fn(),
    },
  };

  const concertId = '11111111-1111-4111-8111-111111111111';
  const organizerId = 'organizer-1';
  let service: VipGuestService;
  let testDir: string;

  beforeEach(async () => {
    jest.clearAllMocks();
    testDir = join(
      tmpdir(),
      `ticketbox-vip-guest-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    );
    await mkdir(testDir, { recursive: true });
    process.env.VIP_GUEST_ERROR_DIR = join(testDir, 'errors');
    process.env.VIP_GUEST_IMPORT_DIR = join(testDir, 'inbox');

    prisma.concert.findFirst.mockResolvedValue({ id: concertId });
    prisma.guestImportBatch.create.mockResolvedValue({
      id: 'batch-1',
      concert_id: concertId,
      file_name: 'guests.csv',
    });
    prisma.guestImportBatch.update.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve({
          id: 'batch-1',
          concert_id: concertId,
          file_name: 'guests.csv',
          ...data,
        }),
    );
    prisma.vipGuest.createMany.mockResolvedValue({ count: 1 });
    prisma.vipGuest.findMany.mockResolvedValue([
      { email: 'valid@example.com', guest_code: 'VIP-001' },
    ]);

    service = new VipGuestService(prisma as unknown as PrismaService);
  });

  afterEach(async () => {
    delete process.env.VIP_GUEST_ERROR_DIR;
    delete process.env.VIP_GUEST_IMPORT_DIR;
    await rm(testDir, { recursive: true, force: true });
  });

  it('imports valid rows and writes invalid or duplicate rows to a report', async () => {
    const csv = [
      'full_name,email,phone,guest_code',
      'Khach Hop Le,valid@example.com,0909000001,VIP-001',
      'Sai Email,invalid-email,0909000002,VIP-002',
      'Da Ton Tai,existing@example.com,0909000003,VIP-003',
    ].join('\n');

    const result = await service.importCsv(
      organizerId,
      concertId,
      organizerId,
      {
        originalname: 'guests.csv',
        mimetype: 'text/csv',
        size: Buffer.byteLength(csv),
        buffer: Buffer.from(csv),
      },
    );

    expect(result.summary).toEqual({
      total_rows: 3,
      success_rows: 1,
      failed_rows: 2,
      duplicate_rows: 1,
    });
    expect(result.batch.error_log_url).toBe(
      '/organizer/guests/batches/batch-1/error-report',
    );
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ row: 3 }),
        expect.objectContaining({ row: 4 }),
      ]),
    );

    prisma.guestImportBatch.findFirst.mockResolvedValue({
      id: 'batch-1',
      file_name: 'guests.csv',
      error_log_url: result.batch.error_log_url,
    });
    const report = await service.getErrorReport(organizerId, 'batch-1');
    expect(report.content).toContain('Dòng 3');
    expect(report.content).toContain('Dòng 4');
  });

  it('continues scheduled imports when another CSV file is invalid', async () => {
    const inboxDir = process.env.VIP_GUEST_IMPORT_DIR as string;
    await mkdir(inboxDir, { recursive: true });
    const csv = [
      'full_name,email,phone,guest_code',
      'Khach Hop Le,valid@example.com,0909000001,VIP-001',
    ].join('\n');
    await Promise.all([
      writeFile(join(inboxDir, 'invalid-name.csv'), csv, 'utf8'),
      writeFile(join(inboxDir, `${concertId}__valid.csv`), csv, 'utf8'),
    ]);
    prisma.concert.findUnique.mockResolvedValue({ organizer_id: organizerId });

    const result = await service.processScheduledImports();

    expect(result.skipped).toBe(false);
    expect(result.results).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ status: 'FAILED' }),
        expect.objectContaining({ status: 'COMPLETED', batch_id: 'batch-1' }),
      ]),
    );
    expect(await readdir(join(inboxDir, 'processed'))).toHaveLength(1);
    expect(await readdir(join(inboxDir, 'failed'))).toHaveLength(2);
  });
});
