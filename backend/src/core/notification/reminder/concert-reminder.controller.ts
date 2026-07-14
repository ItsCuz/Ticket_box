import { Controller, Post, Body, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ConcertReminderService } from './concert-reminder.service';
import { Public } from '../../gateway/decorators/public.decorator';

@ApiTags('Admin Reminders (Demo Trigger)')
@Controller('admin/reminders')
export class ConcertReminderController {
  constructor(private readonly reminderService: ConcertReminderService) {}

  @Public()
  @Post('trigger-24h')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Kích hoạt thủ công tiến trình nhắc nhở trước 24h cho sự kiện (Phục vụ Demo Đồ án)' })
  @ApiResponse({ status: 200, description: 'Đã kích hoạt gửi thông báo nhắc nhở 24h thành công.' })
  async trigger24hReminders(@Body() body?: { concertId?: string }) {
    const result = await this.reminderService.runReminderCheck(body?.concertId);
    return {
      success: true,
      message: 'Kích hoạt tiến trình nhắc nhở 24h thành công',
      data: result,
    };
  }
}
