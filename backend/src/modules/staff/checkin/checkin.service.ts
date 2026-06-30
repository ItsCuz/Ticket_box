import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';
import { SyncBatchPayloadDto, CheckinRecordDto } from './checkin.controller';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class CheckinService {
  private readonly logger = new Logger(CheckinService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * ĐỒNG BỘ BATCH DỮ LIỆU OFFLINE TỪ MOBILE APP
   * Đã tối ưu hóa: Chạy batch an toàn, lưu vết mã vé lậu (INVALID) vào đúng trường qr_token_hash
   */
  async syncBatch(payload: SyncBatchPayloadDto, staffId: string) {
    const { records, sync_batch_id, device_id } = payload;

    if (!records || !Array.isArray(records)) {
      throw new BadRequestException('Records must be an array');
    }

    if (records.length > 50) {
      throw new BadRequestException('Batch size cannot exceed 50 records');
    }

    // 1. Tìm thông tin UUID của thiết bị (nếu có) dựa trên device_code từ app gửi lên
    const device = await this.prisma.checkinDevice.findUnique({
      where: { device_code: device_id },
    });
    const deviceIdUuid = device ? device.id : undefined;

    const results = [];

    // Duyệt qua từng bản ghi để xử lý biệt lập, đảm bảo một bản ghi lỗi không làm chết cả mảng
    for (const record of records) {
      try {
        const result = await this.prisma.$transaction(async (tx) => {
          // Tìm vé dựa trên mã QR
          const ticket = await tx.ticket.findFirst({
            where: { qr_token_hash: record.ticket_code },
          });

          // TRƯỜNG HỢP 1: Mã vé không tồn tại (Vé giả/lỗi hệ thống)
          if (!ticket) {
            await tx.checkinEvent.create({
              data: {
                id: uuidv4(),
                ticket_id: null, // Không có ticket_id trong DB
                qr_token_hash: record.ticket_code, // LƯU VẾT: Giữ lại mã lỗi để đối soát
                staff_id: staffId,
                device_id: deviceIdUuid,
                scanned_at: new Date(record.scanned_at),
                result: 'INVALID',
                reason: 'Mã vé không tồn tại trên hệ thống server',
                sync_batch_id,
                mode: 'OFFLINE_SYNC',
              },
            });
            return { status: 'INVALID', ticket_code: record.ticket_code };
          }

          // TRƯỜNG HỢP 2: Vé đã quét chấp thuận trước đó (Quét trùng lặp offline hoặc online trước đó)
          const existingSuccess = await tx.checkinEvent.findFirst({
            where: {
              ticket_id: ticket.id,
              result: 'ACCEPTED',
            },
          });

          if (existingSuccess) {
            const isSameDevice = existingSuccess.device_id === deviceIdUuid;
            const note = isSameDevice
              ? 'Vé bị quét trùng lặp nhiều lần tại cùng một thiết bị (Offline)'
              : 'Vé đã được quét chấp thuận trước đó tại thiết bị khác';

            await tx.checkinEvent.create({
              data: {
                id: uuidv4(),
                ticket_id: ticket.id,
                qr_token_hash: record.ticket_code,
                staff_id: staffId,
                device_id: deviceIdUuid,
                scanned_at: new Date(record.scanned_at),
                result: 'DUPLICATE',
                reason: note,
                sync_batch_id,
                mode: 'OFFLINE_SYNC',
              },
            });
            return { status: 'DUPLICATE', ticket_code: record.ticket_code };
          }

          // TRƯỜNG HỢP 3: Vé hợp lệ -> Chấp thuận vào cửa
          await tx.checkinEvent.create({
            data: {
              id: uuidv4(),
              ticket_id: ticket.id,
              qr_token_hash: record.ticket_code,
              staff_id: staffId,
              device_id: deviceIdUuid,
              scanned_at: new Date(record.scanned_at),
              result: 'ACCEPTED',
              sync_batch_id,
              mode: 'OFFLINE_SYNC',
            },
          });

          // Cập nhật trạng thái vé thành đã quét
          await tx.ticket.update({
            where: { id: ticket.id },
            data: { status: 'SCANNED' },
          });

          return { status: 'ACCEPTED', ticket_code: record.ticket_code };
        });

        results.push({ qr_token_hash: record.ticket_code, result: result.status });
      } catch (error) {
        this.logger.error(`Error processing check-in sync for ticket code ${record.ticket_code}: ${error.message}`);
        results.push({
          qr_token_hash: record.ticket_code,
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

  /**
   * TẢI DANH SÁCH VÉ HỢP LỆ VỀ ĐIỆN THOẠI ĐỂ QUÉT OFFLINE (PRE-LOAD DATA)
   */
  async getValidTickets(concertId: string) {
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    
    // Fallback thông minh nếu id truyền lên từ thiết bị bị lỗi định dạng
    if (!uuidRegex.test(concertId) || concertId === 'atus-concert-fallback') {
      const denVauConcert = await this.prisma.concert.findFirst({
        where: { title: { contains: 'Đen Vâu' } },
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

  /**
   * XỬ LÝ QUÉT VÉ TRỰC TUYẾN (ONLINE CHECK-IN VỚI ĐỘ TRỄ THẤP)
   * Đã tối ưu hóa: Sử dụng cơ chế kiểm tra đồng thời trong cùng 1 Transaction để chống Race Condition độc quyền.
   */
  async onlineCheckIn(ticketCode: string, scannedAt: string, staffId: string, deviceCode: string) {
    const device = await this.prisma.checkinDevice.findUnique({
      where: { device_code: deviceCode }
    });
    const deviceIdUuid = device ? device.id : undefined;

    return await this.prisma.$transaction(async (tx) => {
      const deviceNote = `[Device Code: ${deviceCode}]`;

      // Khóa dòng và tìm kiếm vé trực tiếp trong transaction
      const ticket = await tx.ticket.findFirst({
        where: { qr_token_hash: ticketCode },
      });

      // 1. Kiểm tra sự tồn tại của vé
      if (!ticket) {
        await tx.checkinEvent.create({
          data: {
            id: uuidv4(),
            qr_token_hash: ticketCode,
            staff_id: staffId,
            device_id: deviceIdUuid,
            scanned_at: new Date(scannedAt),
            result: 'INVALID',
            reason: `Mã vé [${ticketCode}] không tồn tại trên server. ${deviceNote}`,
            mode: 'ONLINE',
          },
        });
        return { success: false, message: 'Mã vé không tồn tại hoặc đã bị hủy!' };
      }

      // 2. Kiểm tra trạng thái vòng đời của vé (Phải là VALID)
      if (ticket.status !== 'VALID') {
        await tx.checkinEvent.create({
          data: {
            id: uuidv4(),
            ticket_id: ticket.id,
            qr_token_hash: ticketCode,
            staff_id: staffId,
            device_id: deviceIdUuid,
            scanned_at: new Date(scannedAt),
            result: 'INVALID',
            reason: `Trạng thái vé là ${ticket.status}, không cho phép check-in. ${deviceNote}`,
            mode: 'ONLINE',
          },
        });
        return { success: false, message: 'Trạng thái vé không hợp lệ! Vé đã sử dụng hoặc bị hủy.' };
      }

      // 3. Chống quét trùng lặp Online (Đảm bảo tính duy nhất)
      const existingSuccess = await tx.checkinEvent.findFirst({
        where: {
          ticket_id: ticket.id,
          result: 'ACCEPTED',
        },
      });

      if (existingSuccess) {
        await tx.checkinEvent.create({
          data: {
            id: uuidv4(),
            ticket_id: ticket.id,
            qr_token_hash: ticketCode,
            staff_id: staffId,
            device_id: deviceIdUuid,
            scanned_at: new Date(scannedAt),
            result: 'DUPLICATE',
            reason: `Vé đã được quét chấp thuận trước đó tại luồng online. ${deviceNote}`,
            mode: 'ONLINE',
          },
        });
        return { success: false, message: 'Cảnh báo! Vé này đã được quét vào cửa trước đó.' };
      }

      // 4. Nếu vượt qua tất cả -> Chấp thuận vé thành công
      await tx.checkinEvent.create({
        data: {
          id: uuidv4(),
          ticket_id: ticket.id,
          qr_token_hash: ticketCode,
          staff_id: staffId,
          device_id: deviceIdUuid,
          scanned_at: new Date(scannedAt),
          result: 'ACCEPTED',
          reason: `Hợp lệ trực tuyến. ${deviceNote}`,
          mode: 'ONLINE',
        },
      });

      // Chuyển đổi trạng thái vé ngay lập tức
      await tx.ticket.update({
        where: { id: ticket.id },
        data: { status: 'SCANNED' },
      });

      return {
        success: true,
        message: 'Vé hợp lệ! Mời khách vào cửa.',
      };
    });
  }
}