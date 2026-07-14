import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { GuestStatus, Prisma, ProcessingStatus } from '@prisma/client';
import {
  mkdir,
  readFile,
  readdir,
  rename,
  stat,
  writeFile,
} from 'node:fs/promises';
import { basename, join } from 'node:path';
import { PrismaService } from '../../../core/database/prisma.service';
import { GuestBatchQueryDto } from './dto/guest-batch-query.dto';
import { VipGuestQueryDto } from './dto/vip-guest-query.dto';

interface UploadedCsvFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

interface ParsedGuestRow {
  rowNumber: number;
  full_name: string;
  email: string;
  phone: string;
  guest_code: string;
}

interface ImportErrorRow {
  row: number;
  reason: string;
}

interface ScheduledImportResult {
  file_name: string;
  status: 'COMPLETED' | 'FAILED';
  batch_id?: string;
  reason?: string;
}

@Injectable()
export class VipGuestService {
  private readonly logger = new Logger(VipGuestService.name);
  private scheduledImportRunning = false;

  constructor(private readonly prisma: PrismaService) {}

  async importCsv(
    organizerId: string,
    concertId: string,
    uploadedBy: string,
    file?: UploadedCsvFile,
  ) {
    await this.assertOwnedConcert(organizerId, concertId);
    this.validateCsvFile(file);

    const csvText = file.buffer.toString('utf8');
    const { validRows, errors } = this.parseGuests(csvText);

    const batch = await this.prisma.guestImportBatch.create({
      data: {
        concert_id: concertId,
        uploaded_by: uploadedBy,
        file_name: file.originalname,
        status: ProcessingStatus.PROCESSING,
        total_rows: validRows.length + errors.length,
        success_rows: 0,
        failed_rows: errors.length,
      },
      select: this.batchSelect,
    });

    const createResult =
      validRows.length > 0
        ? await this.prisma.vipGuest.createMany({
            data: validRows.map((row) => ({
              concert_id: concertId,
              import_batch_id: batch.id,
              full_name: row.full_name,
              email: row.email,
              phone: row.phone,
              guest_code: row.guest_code,
              status: GuestStatus.IMPORTED,
            })),
            skipDuplicates: true,
          })
        : { count: 0 };

    const insertedRows =
      createResult.count > 0
        ? await this.prisma.vipGuest.findMany({
            where: { import_batch_id: batch.id },
            select: { email: true, guest_code: true },
          })
        : [];
    const insertedEmails = new Set(insertedRows.map((row) => row.email));
    const insertedCodes = new Set(
      insertedRows.map((row) => row.guest_code.toLowerCase()),
    );
    const duplicateErrors = validRows
      .filter(
        (row) =>
          !insertedEmails.has(row.email) ||
          !insertedCodes.has(row.guest_code.toLowerCase()),
      )
      .map((row) => ({
        row: row.rowNumber,
        reason:
          'Email hoặc guest_code đã tồn tại trong concert hoặc được import đồng thời.',
      }));
    const allErrors = [...errors, ...duplicateErrors];
    const errorLogUrl =
      allErrors.length > 0
        ? await this.writeErrorReport(batch.id, file.originalname, allErrors)
        : null;

    const updatedBatch = await this.prisma.guestImportBatch.update({
      where: { id: batch.id },
      data: {
        status: ProcessingStatus.COMPLETED,
        success_rows: createResult.count,
        failed_rows: allErrors.length,
        error_log_url: errorLogUrl,
        finished_at: new Date(),
      },
      select: this.batchSelect,
    });

    return {
      batch: updatedBatch,
      summary: {
        total_rows: validRows.length + errors.length,
        success_rows: createResult.count,
        failed_rows: allErrors.length,
        duplicate_rows: duplicateErrors.length,
      },
      errors: allErrors.slice(0, 20),
    };
  }

  @Cron(CronExpression.EVERY_DAY_AT_2AM, {
    name: 'vip-guest-nightly-import',
    timeZone: 'Asia/Ho_Chi_Minh',
  })
  async runNightlyImport() {
    if (process.env.VIP_GUEST_IMPORT_ENABLED === 'false') return;
    await this.processScheduledImports();
  }

  async processScheduledImports() {
    if (this.scheduledImportRunning) {
      return { skipped: true, reason: 'IMPORT_ALREADY_RUNNING', results: [] };
    }

    this.scheduledImportRunning = true;
    const inboxDir = this.getScheduledInboxDir();
    const processedDir = join(inboxDir, 'processed');
    const failedDir = join(inboxDir, 'failed');
    const results: ScheduledImportResult[] = [];

    try {
      await Promise.all([
        mkdir(inboxDir, { recursive: true }),
        mkdir(processedDir, { recursive: true }),
        mkdir(failedDir, { recursive: true }),
      ]);

      const entries = await readdir(inboxDir, { withFileTypes: true });
      const csvFiles = entries.filter(
        (entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.csv'),
      );

      for (const entry of csvFiles) {
        const inputPath = join(inboxDir, entry.name);

        try {
          const concertId = this.extractConcertId(entry.name);
          const concert = await this.prisma.concert.findUnique({
            where: { id: concertId },
            select: { organizer_id: true },
          });

          if (!concert) {
            throw new Error(`Không tìm thấy concert ${concertId}.`);
          }

          const [buffer, fileStat] = await Promise.all([
            readFile(inputPath),
            stat(inputPath),
          ]);
          const result = await this.importCsv(
            concert.organizer_id,
            concertId,
            concert.organizer_id,
            {
              originalname: entry.name,
              mimetype: 'text/csv',
              size: fileStat.size,
              buffer,
            },
          );

          await this.moveScheduledFile(inputPath, processedDir, entry.name);
          results.push({
            file_name: entry.name,
            status: 'COMPLETED',
            batch_id: result.batch.id,
          });
        } catch (error) {
          const reason = this.getErrorMessage(error);
          await this.moveScheduledFile(inputPath, failedDir, entry.name);
          await writeFile(
            join(failedDir, `${entry.name}.error.txt`),
            `File: ${entry.name}\nLỗi: ${reason}\n`,
            'utf8',
          );
          this.logger.warn(
            `VIP guest import failed for ${entry.name}: ${reason}`,
          );
          results.push({ file_name: entry.name, status: 'FAILED', reason });
        }
      }

      return { skipped: false, results };
    } finally {
      this.scheduledImportRunning = false;
    }
  }

  async getErrorReport(organizerId: string, batchId: string) {
    const batch = await this.prisma.guestImportBatch.findFirst({
      where: {
        id: batchId,
        concert: { organizer_id: organizerId },
      },
      select: { id: true, file_name: true, error_log_url: true },
    });

    if (!batch) {
      throw new NotFoundException({
        code: 'GUEST_IMPORT_BATCH_NOT_FOUND',
        message:
          'Không tìm thấy batch import hoặc bạn không có quyền truy cập.',
      });
    }

    if (!batch.error_log_url) {
      throw new NotFoundException({
        code: 'GUEST_IMPORT_ERROR_REPORT_NOT_FOUND',
        message: 'Batch này không có dòng lỗi hoặc dữ liệu trùng.',
      });
    }

    return {
      fileName: `${batch.file_name}-import-error.txt`,
      content: await readFile(this.getErrorReportPath(batch.id), 'utf8'),
    };
  }

  async findBatches(organizerId: string, query: GuestBatchQueryDto) {
    if (query.concert_id) {
      await this.assertOwnedConcert(organizerId, query.concert_id);
    }

    const where: Prisma.GuestImportBatchWhereInput = {
      concert: {
        organizer_id: organizerId,
        ...(query.concert_id ? { id: query.concert_id } : {}),
      },
    };

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.guestImportBatch.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { created_at: 'desc' },
        select: {
          ...this.batchSelect,
          concert: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      }),
      this.prisma.guestImportBatch.count({ where }),
    ]);

    return {
      items,
      pagination: this.pagination(query.page, query.limit, total),
    };
  }

  async findGuests(organizerId: string, query: VipGuestQueryDto) {
    if (query.concert_id) {
      await this.assertOwnedConcert(organizerId, query.concert_id);
    }

    const where: Prisma.VipGuestWhereInput = {
      concert: {
        organizer_id: organizerId,
        ...(query.concert_id ? { id: query.concert_id } : {}),
      },
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              {
                full_name: {
                  contains: query.search,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
              {
                email: {
                  contains: query.search,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
              {
                phone: {
                  contains: query.search,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
              {
                guest_code: {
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
      this.prisma.vipGuest.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { created_at: 'desc' },
        select: {
          id: true,
          email: true,
          phone: true,
          full_name: true,
          guest_code: true,
          status: true,
          created_at: true,
          updated_at: true,
          concert: {
            select: {
              id: true,
              title: true,
            },
          },
          batch: {
            select: {
              id: true,
              file_name: true,
            },
          },
        },
      }),
      this.prisma.vipGuest.count({ where }),
    ]);

    return {
      items,
      pagination: this.pagination(query.page, query.limit, total),
    };
  }

  private validateCsvFile(
    file?: UploadedCsvFile,
  ): asserts file is UploadedCsvFile {
    if (!file) {
      throw new BadRequestException({
        code: 'CSV_FILE_REQUIRED',
        message: 'Vui lòng chọn file CSV danh sách khách mời.',
      });
    }

    const isCsv =
      file.mimetype === 'text/csv' ||
      file.originalname.toLowerCase().endsWith('.csv');

    if (!isCsv) {
      throw new BadRequestException({
        code: 'INVALID_CSV_FILE',
        message: 'Chỉ hỗ trợ import file CSV.',
      });
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new BadRequestException({
        code: 'CSV_FILE_TOO_LARGE',
        message: 'File CSV không được vượt quá 5MB.',
      });
    }
  }

  private parseGuests(csvText: string) {
    const lines = csvText
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0);

    if (lines.length < 2) {
      throw new BadRequestException({
        code: 'CSV_EMPTY',
        message: 'File CSV cần có header và ít nhất một dòng dữ liệu.',
      });
    }

    const headers = this.parseCsvLine(lines[0]).map((header) =>
      header.trim().toLowerCase(),
    );
    const requiredHeaders = ['full_name', 'email', 'phone', 'guest_code'];
    const missingHeaders = requiredHeaders.filter(
      (header) => !headers.includes(header),
    );

    if (missingHeaders.length > 0) {
      throw new BadRequestException({
        code: 'CSV_HEADER_INVALID',
        message: `Thiếu cột bắt buộc: ${missingHeaders.join(', ')}.`,
      });
    }

    const validRows: ParsedGuestRow[] = [];
    const errors: ImportErrorRow[] = [];
    const seenEmails = new Set<string>();
    const seenCodes = new Set<string>();

    lines.slice(1).forEach((line, index) => {
      const rowNumber = index + 2;
      const columns = this.parseCsvLine(line);
      const row = Object.fromEntries(
        headers.map((header, columnIndex) => [
          header,
          columns[columnIndex]?.trim() ?? '',
        ]),
      );

      const fullName = row.full_name;
      const email = row.email.toLowerCase();
      const phone = row.phone;
      const guestCode = row.guest_code;

      const reason = this.validateGuestRow({
        rowNumber,
        full_name: fullName,
        email,
        phone,
        guest_code: guestCode,
      });

      if (reason) {
        errors.push({ row: rowNumber, reason });
        return;
      }

      if (seenEmails.has(email) || seenCodes.has(guestCode.toLowerCase())) {
        errors.push({
          row: rowNumber,
          reason: 'Trùng email hoặc guest_code trong cùng file CSV.',
        });
        return;
      }

      seenEmails.add(email);
      seenCodes.add(guestCode.toLowerCase());
      validRows.push({
        rowNumber,
        full_name: fullName,
        email,
        phone,
        guest_code: guestCode,
      });
    });

    return { validRows, errors };
  }

  private parseCsvLine(line: string) {
    const values: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let index = 0; index < line.length; index += 1) {
      const char = line[index];
      const nextChar = line[index + 1];

      if (char === '"' && inQuotes && nextChar === '"') {
        current += '"';
        index += 1;
      } else if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(current);
        current = '';
      } else {
        current += char;
      }
    }

    values.push(current);
    return values;
  }

  private validateGuestRow(row: ParsedGuestRow) {
    if (!row.full_name) return 'Thiếu full_name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) {
      return 'Email không hợp lệ.';
    }
    if (!row.phone) return 'Thiếu phone.';
    if (!row.guest_code) return 'Thiếu guest_code.';
    return '';
  }

  private async writeErrorReport(
    batchId: string,
    fileName: string,
    errors: ImportErrorRow[],
  ) {
    await mkdir(this.getErrorReportDir(), { recursive: true });
    const content = [
      `File: ${fileName}`,
      `Batch: ${batchId}`,
      `Số dòng bị bỏ qua: ${errors.length}`,
      '',
      ...errors.map((error) => `Dòng ${error.row}: ${error.reason}`),
      '',
    ].join('\n');
    await writeFile(this.getErrorReportPath(batchId), content, 'utf8');
    return `/organizer/guests/batches/${batchId}/error-report`;
  }

  private getErrorReportDir() {
    return (
      process.env.VIP_GUEST_ERROR_DIR ||
      join(process.cwd(), 'uploads', 'vip-guests', 'errors')
    );
  }

  private getErrorReportPath(batchId: string) {
    return join(this.getErrorReportDir(), `${batchId}-import-error.txt`);
  }

  private getScheduledInboxDir() {
    return (
      process.env.VIP_GUEST_IMPORT_DIR ||
      join(process.cwd(), 'uploads', 'vip-guests', 'inbox')
    );
  }

  private extractConcertId(fileName: string) {
    const concertId = basename(fileName).split('__')[0];
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        concertId,
      )
    ) {
      throw new Error('Tên file phải có dạng <concert-uuid>__<tên-file>.csv.');
    }
    return concertId;
  }

  private async moveScheduledFile(
    inputPath: string,
    targetDir: string,
    fileName: string,
  ) {
    const targetName = `${Date.now()}-${basename(fileName)}`;
    await rename(inputPath, join(targetDir, targetName));
  }

  private getErrorMessage(error: unknown) {
    if (error instanceof Error) return error.message;
    return 'Lỗi không xác định khi import CSV.';
  }

  private async assertOwnedConcert(organizerId: string, concertId: string) {
    const concert = await this.prisma.concert.findFirst({
      where: { id: concertId, organizer_id: organizerId },
      select: { id: true },
    });

    if (!concert) {
      throw new ForbiddenException({
        code: 'CONCERT_NOT_OWNED',
        message: 'Bạn không có quyền thao tác với concert này.',
      });
    }
  }

  private pagination(page: number, limit: number, total: number) {
    return {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    };
  }

  private readonly batchSelect = {
    id: true,
    concert_id: true,
    uploaded_by: true,
    file_name: true,
    status: true,
    total_rows: true,
    success_rows: true,
    failed_rows: true,
    error_log_url: true,
    created_at: true,
    finished_at: true,
  } satisfies Prisma.GuestImportBatchSelect;
}
