import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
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
