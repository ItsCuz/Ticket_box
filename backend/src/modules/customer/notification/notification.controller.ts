import {
  Controller,
  Get,
  Patch,
  Param,
  UseGuards,
  Query,
} from '@nestjs/common';
import { NotificationService } from './notification.service';
import { JwtAuthGuard } from '../../../core/gateway/guards/jwt-auth.guard';
import { CurrentUser } from '../../../core/gateway/decorators/current-user.decorator';
import type { UserContext } from '../../../core/common/types/user-context.type';

@Controller('customer/notifications')
@UseGuards(JwtAuthGuard)
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  async getNotifications(
    @CurrentUser() user: UserContext,
    @Query('page') page: string,
    @Query('limit') limit: string,
  ) {
    return this.notificationService.getNotifications(
      user.sub,
      Number(page) || 1,
      Number(limit) || 10,
    );
  }

  @Get('unread-count')
  async getUnreadCount(@CurrentUser() user: UserContext) {
    return this.notificationService.getUnreadCount(user.sub);
  }

  @Patch('read-all')
  async markAllAsRead(@CurrentUser() user: UserContext) {
    return this.notificationService.markAllAsRead(user.sub);
  }

  @Patch(':id/read')
  async markAsRead(@CurrentUser() user: UserContext, @Param('id') id: string) {
    return this.notificationService.markAsRead(user.sub, id);
  }
}
