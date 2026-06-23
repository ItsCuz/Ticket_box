import { Controller, Get, Put, Body, Query, UseGuards } from '@nestjs/common';
import { AdminSettingsService } from './settings.service';

@Controller('admin/settings')
export class AdminSettingsController {
  constructor(private readonly settingsService: AdminSettingsService) {}

  @Get()
  async getSettings(@Query('keys') keysParam?: string) {
    const keys = keysParam ? keysParam.split(',') : undefined;
    return this.settingsService.getSettings(keys);
  }

  @Put()
  async updateSettings(
    @Body() settings: { key: string; value: any }[]
  ) {
    return this.settingsService.updateSettings(settings);
  }
}
