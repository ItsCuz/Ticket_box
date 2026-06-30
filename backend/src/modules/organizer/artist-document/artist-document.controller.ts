import {
  Body,
  Controller,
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
import { ArtistDocumentService } from './artist-document.service';
import { ArtistDocumentQueryDto } from './dto/artist-document-query.dto';
import { CreateArtistDocumentDto } from './dto/create-artist-document.dto';
import { UpdateArtistBioDto } from './dto/update-artist-bio.dto';

@ApiTags('Organizer Artist Documents')
@ApiBearerAuth()
@Controller('organizer/artist-documents')
export class ArtistDocumentController {
  constructor(private readonly artistDocumentService: ArtistDocumentService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.DOCUMENT_UPLOAD)
  @ApiOperation({ summary: 'Create artist document record after PDF upload' })
  async create(
    @CurrentUser() user: UserContext,
    @Body() dto: CreateArtistDocumentDto,
  ) {
    return {
      success: true,
      data: await this.artistDocumentService.create(user.sub, user.sub, dto),
    };
  }

  @Get()
  @RequirePermissions(PERMISSIONS.DOCUMENT_UPLOAD)
  @ApiOperation({ summary: 'List artist documents from owned concerts' })
  async findAll(
    @CurrentUser() user: UserContext,
    @Query() query: ArtistDocumentQueryDto,
  ) {
    return {
      success: true,
      data: await this.artistDocumentService.findAll(user.sub, query),
    };
  }

  @Post(':id/generate-bio')
  @RequirePermissions(PERMISSIONS.DOCUMENT_UPLOAD)
  @ApiOperation({ summary: 'Generate artist bio from a PDF using Gemini' })
  async generateBio(
    @CurrentUser() user: UserContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return {
      success: true,
      data: await this.artistDocumentService.generateBio(user.sub, id),
    };
  }

  @Patch('concerts/:concertId/bio')
  @RequirePermissions(PERMISSIONS.EVENT_UPDATE_OWN)
  @ApiOperation({ summary: 'Manually update artist bio for an owned concert' })
  async updateConcertBio(
    @CurrentUser() user: UserContext,
    @Param('concertId', ParseUUIDPipe) concertId: string,
    @Body() dto: UpdateArtistBioDto,
  ) {
    return {
      success: true,
      data: await this.artistDocumentService.updateConcertBio(
        user.sub,
        concertId,
        dto,
      ),
    };
  }
}
