import { Controller, Post, Get, Param, UseGuards } from '@nestjs/common';
import { FavoriteService } from './favorite.service';
import { JwtAuthGuard } from '../../../core/gateway/guards/jwt-auth.guard';
import { CurrentUser } from '../../../core/gateway/decorators/current-user.decorator';
import type { UserContext } from '../../../core/common/types/user-context.type';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Customer Favorites')
@Controller('customer/favorites')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class FavoriteController {
  constructor(private readonly favoriteService: FavoriteService) {}

  @Post(':concertId')
  @ApiOperation({ summary: 'Toggle favorite status for a concert' })
  async toggleFavorite(
    @CurrentUser() user: UserContext,
    @Param('concertId') concertId: string,
  ) {
    const data = await this.favoriteService.toggleFavorite(user.sub, concertId);
    return { success: true, data };
  }

  @Get()
  @ApiOperation({ summary: 'Get list of favorited concerts' })
  async getFavorites(@CurrentUser() user: UserContext) {
    const data = await this.favoriteService.getFavorites(user.sub);
    return { success: true, data };
  }

  @Get('check/:concertId')
  @ApiOperation({ summary: 'Check if a concert is favorited' })
  async checkFavorite(
    @CurrentUser() user: UserContext,
    @Param('concertId') concertId: string,
  ) {
    const data = await this.favoriteService.checkFavorite(user.sub, concertId);
    return { success: true, data };
  }
}
