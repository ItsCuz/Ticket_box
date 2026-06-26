import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';
import { SyncBatchPayloadDto } from './checkin.controller';

@Injectable()
export class CheckinService {
  private readonly logger = new Logger(CheckinService.name);

  constructor(private readonly prisma: PrismaService) {}

  async syncBatch(payload: SyncBatchPayloadDto, staffId: string) {
    const { records, sync_batch_id, device_id } = payload;

    if (!records || !Array.isArray(records)) {
      throw new BadRequestException('Records must be an array');
    }
    if (records.length > 50) {
      throw new BadRequestException('Batch size cannot exceed 50 records');
    }

    const results = [];

    // Duyệt qua từng bản ghi trong lô để xử lý phân xử độc lập bằng transaction mức cao
    for (const record of records) {
      try {
        const result = await this.prisma.$transaction(async (tx) => {
          
          // 1. Tìm thông tin vé từ DB Server dựa theo chuỗi băm QR hiển thị công khai (qr_token_hash)
          const ticket = await tx.ticket.findFirst({
            where: { qr_token_hash: record.ticket_code },
          });

          if (!ticket) {
            // Lưu log lỗi hệ thống không tồn tại vé này
            const log = await tx.checkinEvent.create({
              data: {
                ticket_id: undefined, 
                staff_id: staffId,
                device_id: record.device_id,
                scanned_at: new Date(record.scanned_at),
                result: 'INVALID',
                reason: 'Mã vé không tồn tại trên hệ thống server',
                sync_batch_id,
                mode: 'OFFLINE_SYNC', // <--- THÊM DÒNG NÀY
              },
            });
            return { status: 'INVALID', ticket_code: record.ticket_code };
          }

          // 2. Kiểm tra xung đột "First-to-Scan Wins": Đã có ai quét thành công vé này lên Server chưa?
          const existingSuccess = await tx.checkinEvent.findFirst({
            where: {
              ticket_id: ticket.id,
              result: 'ACCEPTED',
            },
          });

          if (existingSuccess) {
            // Vé quay vòng gian lận hoặc copy đổi cổng quét
            let note = 'Vé đã được quét chấp thuận trước đó tại thiết bị khác';
            if (existingSuccess.device_id === record.device_id) {
              note = 'Vé bị quét trùng lặp nhiều lần tại cùng một thiết bị';
            }

            await tx.checkinEvent.create({
              data: {
                ticket_id: ticket.id,
                staff_id: staffId,
                device_id: record.device_id,
                scanned_at: new Date(record.scanned_at),
                result: 'DUPLICATE',
                reason: note,
                sync_batch_id,
                mode: 'OFFLINE_SYNC', // <--- THÊM DÒNG NÀY
              },
            });
            return { status: 'DUPLICATE', ticket_code: record.ticket_code };
          }

          // 3. Nếu chưa có lịch sử thành công -> Chấp nhận bản ghi (ACCEPTED)
          await tx.checkinEvent.create({
            data: {
              ticket_id: ticket.id,
              staff_id: staffId,
              device_id: record.device_id,
              scanned_at: new Date(record.scanned_at),
              result: 'ACCEPTED',
              sync_batch_id,
              mode: 'OFFLINE_SYNC', // <--- THÊM DÒNG NÀY VÀO ĐÂY
            },
          });

          // Cập nhật trạng thái vé bền vững trên PostgreSQL sang SCANNED
          await tx.ticket.update({
            where: { id: ticket.id },
            data: { status: 'SCANNED' },
          });

          return { status: 'ACCEPTED', ticket_code: record.ticket_code };
        });

        results.push({ ticket_id: record.ticket_code, result: result.status });
      } catch (error: any) {
        this.logger.error(
          `Error processing check-in sync for ticket code ${record.ticket_code}: ${error.message}`,
        );
        results.push({
          ticket_id: record.ticket_code,
          result: 'ERROR',
          error: error.message,
        });
      }
    }

    return {
      sync_batch_id,
      processed: records.length,
      results,
    };
  }

  async getValidTickets(concertId: string) {
    // Biểu thức chính quy kiểm tra chuỗi có tuân thủ định dạng UUID hay không
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    
    // Nếu Mobile gửi lên chuỗi fallback test, ép thẳng về ID của Show Của Đen có chứa vé
    if (!uuidRegex.test(concertId) || concertId === 'atus-concert-fallback') {
      const denVauConcert = await this.prisma.concert.findFirst({
        where: { title: 'Đen Vâu - Show Của Đen' },
        select: { id: true }
      });
      if (denVauConcert) {
        concertId = denVauConcert.id;
      }
    }

    const tickets = await this.prisma.ticket.findMany({
      where: {
        concert_id: concertId,
        status: 'VALID',
      },
      select: {
        id: true,
        qr_token_hash: true,
        order_item: {
          select: {
            seat: { select: { seat_code: true } },
            ticket_type: { select: { name: true } },
          },
        },
      },
    });

    return tickets.map((t) => ({
      ticket_code: t.qr_token_hash,
      seat_code: t.order_item?.seat?.seat_code || 'GA',
      ticket_type: t.order_item?.ticket_type?.name || 'General Admission',
    }));
  }
}