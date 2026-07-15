import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '../../../core/common/constants/permissions.constants';
import type { UserContext } from '../../../core/common/types/user-context.type';
import { CurrentUser } from '../../../core/gateway/decorators/current-user.decorator';
import { RequirePermissions } from '../../../core/gateway/decorators/require-permissions.decorator';
import { ConcertService } from './concert.service';
import { ConcertQueryDto } from './dto/concert-query.dto';
import { CreateConcertDto } from './dto/create-concert.dto';
import { UpdateConcertDto } from './dto/update-concert.dto';

@ApiTags('Organizer Concerts')
@ApiBearerAuth()
@Controller('organizer/concerts')
export class ConcertController {
  constructor(private readonly concertService: ConcertService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.EVENT_CREATE)
  @ApiOperation({ summary: 'Create a draft concert' })
  async create(
    @CurrentUser() user: UserContext,
    @Body() dto: CreateConcertDto,
  ) {
    return {
      success: true,
      data: await this.concertService.create(user.sub, dto),
    };
  }

  @Get()
  @RequirePermissions(PERMISSIONS.EVENT_CREATE)
  @ApiOperation({ summary: 'List concerts owned by the current organizer' })
  async findAll(
    @CurrentUser() user: UserContext,
    @Query() query: ConcertQueryDto,
  ) {
    return {
      success: true,
      data: await this.concertService.findAll(user.sub, query),
    };
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.EVENT_CREATE)
  @ApiOperation({ summary: 'Get an owned concert with aggregate counts' })
  async findOne(
    @CurrentUser() user: UserContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return {
      success: true,
      data: await this.concertService.findOne(user.sub, id),
    };
  }

  @Get(':id/staff')
  @RequirePermissions(PERMISSIONS.ATTENDEE_VIEW_OWN)
  @ApiOperation({ summary: 'List staff accounts assigned to an owned concert' })
  async getAssignedStaff(
    @CurrentUser() user: UserContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return {
      success: true,
      data: await this.concertService.getAssignedStaff(user.sub, id),
    };
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.EVENT_UPDATE_OWN)
  @ApiOperation({ summary: 'Update an owned concert' })
  async update(
    @CurrentUser() user: UserContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateConcertDto,
  ) {
    return {
      success: true,
      data: await this.concertService.update(user.sub, id, dto),
    };
  }

  @Post(':id/submit-review')
  @RequirePermissions(PERMISSIONS.EVENT_UPDATE_OWN)
  @ApiOperation({ summary: 'Submit a draft concert for admin review' })
  async submitForReview(
    @CurrentUser() user: UserContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return {
      success: true,
      data: await this.concertService.submitForReview(user.sub, id),
    };
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.EVENT_DELETE_OWN)
  @ApiOperation({ summary: 'Delete a draft or cancel an active concert' })
  async remove(
    @CurrentUser() user: UserContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return {
      success: true,
      data: await this.concertService.remove(user.sub, id),
    };
  }
}
