import { Controller, Get, Query } from '@nestjs/common';
import { AdminAnalyticsService } from './analytics.service';

@Controller('admin/analytics')
export class AdminAnalyticsController {
  constructor(private readonly analyticsService: AdminAnalyticsService) {}

  @Get()
  async getAnalyticsSummary(@Query('range') range?: string) {
    const timeRange = range || '7d';
    return this.analyticsService.getAnalyticsSummary(timeRange);
  }
}
