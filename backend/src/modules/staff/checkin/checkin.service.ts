import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';
import { SyncBatchPayloadDto, CheckinRecordDto } from './checkin.controller';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class CheckinService {
  private readonly logger = new Logger(CheckinService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * ĐỒNG BỘ BATCH DỮ LIỆU OFFLINE
   * RÀO CHẮN: Vé phải thuộc về Concert mà thiết bị này được gán quản lý
   */
  async syncBatch(payload: SyncBatchPayloadDto, staffId: string) {
    const { records, sync_batch_id, device_id } = payload;

    if (!records || !Array.isArray(records)) {
      throw new BadRequestException('Records must be an array');
    }

    if (records.length > 50) {
      throw new BadRequestException('Batch size cannot exceed 50 records');
    }

    // 1. Xác định Concert ID mà thiết bị này có quyền soát vé
    const device = await this.prisma.checkinDevice.findUnique({
      where: { device_code: device_id },
    });

    if (!device) {
      throw new BadRequestException(`Thiết bị [${device_id}] chưa được đăng ký trên hệ thống.`);
    }

    const results = [];

    for (const record of records) {
      try {
        const result = await this.prisma.$transaction(async (tx) => {
          // 🟢 SỬA ĐỔI: Ép điều kiện lọc mã vé PHẢI trùng khớp với concert_id của thiết bị
          const ticket = await tx.ticket.findFirst({
            where: { 
              qr_token_hash: record.ticket_code,
              concert_id: device.concert_id // Chặn đứng quét chéo sự kiện ngoại tuyến
            },
          });

          // TRƯỜNG HỢP 1: Vé không tồn tại HOẶC thuộc về một concert khác
          if (!ticket) {
            await tx.checkinEvent.create({
              data: {
                id: uuidv4(),
                ticket_id: null,
                qr_token_hash: record.ticket_code,
                staff_id: staffId,
                device_id: device.id,
                scanned_at: new Date(record.scanned_at),
                result: 'INVALID',
                reason: `Mã vé không tồn tại hoặc không thuộc sự kiện của cổng kiểm soát này`,
                sync_batch_id,
                mode: 'OFFLINE_SYNC',
              },
            });
            return { status: 'INVALID', ticket_code: record.ticket_code };
          }

          // TRƯỜNG HỢP 2: Vé trùng lặp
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
                qr_token_hash: record.ticket_code,
                staff_id: staffId,
                device_id: device.id,
                scanned_at: new Date(record.scanned_at),
                result: 'DUPLICATE',
                reason: existingSuccess.device_id === device.id 
                  ? 'Vé bị quét trùng lặp nhiều lần tại cùng một thiết bị'
                  : 'Vé đã được quét chấp thuận trước đó tại cổng khác',
                sync_batch_id,
                mode: 'OFFLINE_SYNC',
              },
            });
            return { status: 'DUPLICATE', ticket_code: record.ticket_code };
          }

          // TRƯỜNG HỢP 3: Hợp lệ
          await tx.checkinEvent.create({
            data: {
              id: uuidv4(),
              ticket_id: ticket.id,
              qr_token_hash: record.ticket_code,
              staff_id: staffId,
              device_id: device.id,
              scanned_at: new Date(record.scanned_at),
              result: 'ACCEPTED',
              sync_batch_id,
              mode: 'OFFLINE_SYNC',
            },
          });

          await tx.ticket.update({
            where: { id: ticket.id },
            data: { status: 'SCANNED', scanned_at: new Date(record.scanned_at) }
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
   * KIỂM TRA QUÉT VÉ TRỰC TUYẾN (ONLINE)
   * RÀO CHẮN: Đối chiếu trực tiếp sự trùng khớp concert giữa Vé và Thiết bị
   */
  async onlineCheckIn(ticketCode: string, scannedAt: string, staffId: string, deviceCode: string) {
    const device = await this.prisma.checkinDevice.findUnique({
      where: { device_code: deviceCode }
    });

    if (!device) {
      return { success: false, message: 'Thiết bị quét chưa được cấu hình trên phân hệ máy chủ!' };
    }

    return await this.prisma.$transaction(async (tx) => {
      // 🟢 SỬA ĐỔI: Thêm điều kiện concert_id trực tiếp vào câu lệnh tìm kiếm trực tuyến
      const ticket = await tx.ticket.findFirst({
        where: { 
          qr_token_hash: ticketCode,
          concert_id: device.concert_id // Chỉ chấp nhận nếu vé thuộc về concert của thiết bị này
        },
      });

      // 1. Kiểm tra sự tồn tại & quyền hợp lệ của vé đối với sự kiện
      if (!ticket) {
        await tx.checkinEvent.create({
          data: {
            id: uuidv4(),
            qr_token_hash: ticketCode,
            staff_id: staffId,
            device_id: device.id,
            scanned_at: new Date(scannedAt),
            result: 'INVALID',
            reason: `Vé không tồn tại hoặc không được quyền vào cửa sự kiện gán cho thiết bị này.`,
            mode: 'ONLINE',
          },
        });
        return { success: false, message: 'Mã vé không hợp lệ cho sự kiện này!' };
      }

      // 2. Kiểm tra trạng thái vòng đời vé
      if (ticket.status !== 'VALID') {
        await tx.checkinEvent.create({
          data: {
            id: uuidv4(),
            ticket_id: ticket.id,
            qr_token_hash: ticketCode,
            staff_id: staffId,
            device_id: device.id,
            scanned_at: new Date(scannedAt),
            result: 'INVALID',
            reason: `Trạng thái vé là ${ticket.status}, không cho phép check-in.`,
            mode: 'ONLINE',
          },
        });
        return { success: false, message: 'Trạng thái vé không hợp lệ! Vé đã dùng hoặc bị hủy.' };
      }

      // 3. Chống quét trùng lặp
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
            device_id: device.id,
            scanned_at: new Date(scannedAt),
            result: 'DUPLICATE',
            reason: `Vé đã được quét chấp thuận trước đó tại cổng luồng trực tuyến.`,
            mode: 'ONLINE',
          },
        });
        return { success: false, message: 'Cảnh báo! Vé này đã được quét vào cửa trước đó.' };
      }

      // 4. Chấp thuận hợp lệ
      await tx.checkinEvent.create({
        data: {
          id: uuidv4(),
          ticket_id: ticket.id,
          qr_token_hash: ticketCode,
          staff_id: staffId,
          device_id: device.id,
          scanned_at: new Date(scannedAt),
          result: 'ACCEPTED',
          reason: `Hợp lệ trực tuyến tại ${device.device_code}`,
          mode: 'ONLINE',
        },
      });

      await tx.ticket.update({
        where: { id: ticket.id },
        data: { status: 'SCANNED', scanned_at: new Date(scannedAt) },
      }
    );

      return {
        success: true,
        message: 'Vé hợp lệ! Mời khách vào cửa.',
      };
    });
  }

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
}