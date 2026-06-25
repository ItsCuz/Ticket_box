import { Controller, Get, Query } from '@nestjs/common';
import { AdminAuditService } from './audit.service';

@Controller('admin/audit-logs')
export class AdminAuditController {
  constructor(private readonly auditService: AdminAuditService) {}

  @Get()
  async getAuditLogs(
    @Query('search') search?: string,
    @Query('severity') severity?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const pageNumber = page ? parseInt(page, 10) : 1;
    const limitNumber = limit ? parseInt(limit, 10) : 20;

    return this.auditService.getAuditLogs(
      search,
      severity,
      pageNumber,
      limitNumber,
    );
  }
}
