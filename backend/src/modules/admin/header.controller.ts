import { Controller, Get, Query } from '@nestjs/common';
import { AdminHeaderService } from './header.service';

@Controller('admin/header')
export class AdminHeaderController {
  constructor(private readonly headerService: AdminHeaderService) {}

  @Get('search')
  async globalSearch(@Query('q') query: string) {
    return this.headerService.search(query);
  }

  @Get('notifications')
  async getNotifications() {
    return this.headerService.getNotifications();
  }
}
