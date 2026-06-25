import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../core/gateway/decorators/current-user.decorator';
import { RequirePermissions } from '../../core/gateway/decorators/require-permissions.decorator';
import { PERMISSIONS } from '../../core/common/constants/permissions.constants';
import type { UserContext } from '../../core/common/types/user-context.type';
import { OrganizerService } from './organizer.service';

@ApiTags('Organizer')
@ApiBearerAuth()
@Controller('organizer')
export class OrganizerController {
  constructor(private readonly organizerService: OrganizerService) {}

  @Get('me')
  @RequirePermissions(PERMISSIONS.EVENT_CREATE)
  @ApiOperation({ summary: 'Get the current organizer profile' })
  async getProfile(@CurrentUser() user: UserContext) {
    return {
      success: true,
      data: await this.organizerService.getProfile(user.sub),
    };
  }
}
