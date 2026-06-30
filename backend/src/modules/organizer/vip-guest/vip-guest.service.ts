import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { GuestStatus, Prisma, ProcessingStatus } from '@prisma/client';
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

@Injectable()
export class VipGuestService {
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

    const duplicateRows = validRows.length - createResult.count;
    const updatedBatch = await this.prisma.guestImportBatch.update({
      where: { id: batch.id },
      data: {
        status: ProcessingStatus.COMPLETED,
        success_rows: createResult.count,
        failed_rows: errors.length + duplicateRows,
        finished_at: new Date(),
      },
      select: this.batchSelect,
    });

    return {
      batch: updatedBatch,
      summary: {
        total_rows: validRows.length + errors.length,
        success_rows: createResult.count,
        failed_rows: errors.length + duplicateRows,
        duplicate_rows: duplicateRows,
      },
      errors: errors.slice(0, 20),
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
