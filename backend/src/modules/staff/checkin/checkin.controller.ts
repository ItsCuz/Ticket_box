import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Request,
  Query,
  BadRequestException,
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

export class GetValidTicketsQueryDto {
  @IsString()
  concert_id: string;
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

  @Get('pre-load')
@RequirePermissions(PERMISSIONS.STAFF_SYNC_DATA)
async getValidTickets(@Query() query: GetValidTicketsQueryDto) { // 🟢 Sử dụng DTO để validate tự động
  const { concert_id: concertId } = query;
  const tickets = await this.checkinService.getValidTickets(concertId);
  
  return {
    success: true,
    concert_id: concertId,
    total_tickets: tickets.length,
    tickets: tickets,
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

    // 🟢 ĐỐI SOÁT AN TOÀN: Bắt buộc phải có device_id từ thiết bị quét
    const cleanDeviceId = (typeof dto.device_id === 'string' && dto.device_id.trim() !== '') 
      ? dto.device_id.trim()
      : null;
      
    if (!cleanDeviceId) {
      throw new BadRequestException('Mã thiết bị (device_id) bị thiếu hoặc không hợp lệ!');
    }
    
    /// 🟢 Truyền dto.device_id nhận được từ Mobile App xuống Service
    return this.checkinService.onlineCheckIn(
      dto.ticket_code, 
      dto.scanned_at, 
      staffId, 
      cleanDeviceId
    );
  }
}