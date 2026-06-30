import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { CheckinService } from './checkin.service';
import { JwtAuthGuard } from '../../../core/gateway/guards/jwt-auth.guard';
import { RbacGuard } from '../../../core/gateway/guards/rbac.guard';
import { RequirePermissions } from '../../../core/gateway/decorators/require-permissions.decorator';
import { PERMISSIONS } from '../../../core/common/constants/permissions.constants';
import { Type } from 'class-transformer';   // Đảm bảo đã có import Type
import { IsString, IsArray, ValidateNested, IsOptional, IsNumber } from 'class-validator';

export class CheckinRecordDto {
  @IsString()
  ticket_code: string;

  @IsString()
  scanned_at: string;

  @IsString()
  @IsOptional() // 🟢 CHÌA KHÓA: Cho phép trường này hợp lệ kể cả khi bị rỗng/lỗi kiểu từ Mobile
  device_id: string;

  @IsString()
  mode: string;
}

export class SyncBatchPayloadDto {
  @IsString()
  sync_batch_id: string;

  @IsString()
  device_id: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CheckinRecordDto)
  records: CheckinRecordDto[];
}

export class CalibrateTimeDto {
  @IsNumber()
  @Type(() => Number) // Ép kiểu tường minh từ payload JSON sang Number cho NestJS ValidationPipe
  device_time: number;
}

@Controller('checkin')
@UseGuards(JwtAuthGuard, RbacGuard)
export class CheckinController {
  constructor(private readonly checkinService: CheckinService) {}

  /**
   * Đồng bộ & hiệu chuẩn sai lệch thời gian hệ thống chống Time-spoofing
   * Endpoint chuẩn hóa: POST /api/v1/checkin/calibrate
   */
  @Post('calibrate')
  async calibrateTime(@Body() body: CalibrateTimeDto) {
    const serverTime = Date.now();
    const deviceTime = Number(body.device_time) || serverTime; 
    const timeOffset = serverTime - deviceTime;

    return {
      success: true,
      server_time: serverTime,
      device_time: deviceTime,
      time_offset: timeOffset,
    };
  }

  /**
   * Tiếp nhận lô dữ liệu check-in ngoại tuyến đóng gói dạng Object từ Mobile
   */
  @Post('sync')
  @RequirePermissions(PERMISSIONS.STAFF_SYNC_DATA)
  async syncBatch(@Body() payload: SyncBatchPayloadDto, @Request() req: any) {
    const staffId = req.user.sub;
    return this.checkinService.syncBatch(payload, staffId);
  }

  @Get('pre-load') // Đổi từ 'tickets/:concertId' thành 'pre-load'
  @RequirePermissions(PERMISSIONS.ATTENDEE_SCAN_TICKET)
  async getValidTickets(@Query('concert_id') concertId: string) { // Đổi từ @Param thành @Query
    const tickets = await this.checkinService.getValidTickets(concertId);
  
    // Trả về một Object chứa cả cấu trúc root lẫn cấu trúc lồng data để dù Mobile App bóc tách kiểu gì cũng đọc được dữ liệu mảng
    return {
      success: true,
      concert_id: concertId,
      total_tickets: tickets.length,
      tickets: tickets, // Đảm bảo trường tickets nằm ngay ở lớp ngoài cùng
      data: {
        concert_id: concertId,
        total_tickets: tickets.length,
        tickets: tickets,
      }
    };
  }
  @Post('scan') // 🟢 THÊM ENDPOINT NÀY ĐỂ ĐỒNG BỘ VỚI MOBILE
  @RequirePermissions(PERMISSIONS.ATTENDEE_SCAN_TICKET) // Quyền soát vé của Staff
  async onlineCheckIn(@Body() dto: CheckinRecordDto, @Request() req: any) {
    const staffId = req.user.sub; // Lấy ID tài khoản Staff từ token JWT

    // 🟢 ĐỐI SOÁT AN TOÀN: Nếu Mobile gửi lên lỗi, ép dùng chuỗi thiết bị chuẩn để khớp DB
    const cleanDeviceId = (typeof dto.device_id === 'string' && dto.device_id.trim() !== '') 
      ? dto.device_id 
      : 'atus-device';
    
    /// 🟢 Truyền dto.device_id nhận được từ Mobile App xuống Service
    return this.checkinService.onlineCheckIn(
      dto.ticket_code, 
      dto.scanned_at, 
      staffId, 
      cleanDeviceId
    );
  }
}