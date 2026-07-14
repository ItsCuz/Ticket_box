import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { PERMISSIONS } from '../../../core/common/constants/permissions.constants';
import type { UserContext } from '../../../core/common/types/user-context.type';
import { CurrentUser } from '../../../core/gateway/decorators/current-user.decorator';
import { RequirePermissions } from '../../../core/gateway/decorators/require-permissions.decorator';
import { GuestBatchQueryDto } from './dto/guest-batch-query.dto';
import { VipGuestQueryDto } from './dto/vip-guest-query.dto';
import { VipGuestService } from './vip-guest.service';

interface UploadedCsvFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

@ApiTags('Organizer VIP Guests')
@ApiBearerAuth()
@Controller('organizer/guests')
export class VipGuestController {
  constructor(private readonly vipGuestService: VipGuestService) {}

  @Post('import')
  @RequirePermissions(PERMISSIONS.DOCUMENT_UPLOAD)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['concert_id', 'file'],
      properties: {
        concert_id: { type: 'string', format: 'uuid' },
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOperation({ summary: 'Import VIP guests from CSV for an owned concert' })
  async importCsv(
    @CurrentUser() user: UserContext,
    @Body('concert_id') concertId: string,
    @UploadedFile() file?: UploadedCsvFile,
  ): Promise<{ success: true; data: unknown }> {
    return {
      success: true,
      data: await this.vipGuestService.importCsv(
        user.sub,
        concertId,
        user.sub,
        file,
      ),
    };
  }

  @Get('batches')
  @RequirePermissions(PERMISSIONS.ATTENDEE_VIEW_OWN)
  @ApiOperation({ summary: 'List VIP guest import batches' })
  async findBatches(
    @CurrentUser() user: UserContext,
    @Query() query: GuestBatchQueryDto,
  ) {
    return {
      success: true,
      data: await this.vipGuestService.findBatches(user.sub, query),
    };
  }

  @Get('batches/:batchId/error-report')
  @RequirePermissions(PERMISSIONS.ATTENDEE_VIEW_OWN)
  @ApiOperation({ summary: 'Download invalid and duplicate row report' })
  async downloadErrorReport(
    @CurrentUser() user: UserContext,
    @Param('batchId') batchId: string,
    @Res() response: Response,
  ) {
    const report = await this.vipGuestService.getErrorReport(user.sub, batchId);
    response.setHeader('Content-Type', 'text/plain; charset=utf-8');
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(report.fileName)}"`,
    );
    response.send(report.content);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.ATTENDEE_VIEW_OWN)
  @ApiOperation({ summary: 'List VIP guests from owned concerts' })
  async findGuests(
    @CurrentUser() user: UserContext,
    @Query() query: VipGuestQueryDto,
  ) {
    return {
      success: true,
      data: await this.vipGuestService.findGuests(user.sub, query),
    };
  }
}
