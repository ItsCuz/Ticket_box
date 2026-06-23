import { Controller, Get, Query, Patch, Param, Body } from '@nestjs/common';
import { UsersService } from './users.service';
import { KycStatus } from '@prisma/client';

@Controller('admin/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('audiences')
  async getAudiences(
    @Query('search') search?: string,
    @Query('isVip') isVip?: string,
  ) {
    let vipFilter: boolean | undefined = undefined;
    if (isVip === 'true') vipFilter = true;
    if (isVip === 'false') vipFilter = false;

    const audiences = await this.usersService.getAudiences(search, vipFilter);
    return { data: audiences };
  }

  @Get('organizers')
  async getOrganizers(
    @Query('search') search?: string,
    @Query('kycStatus') kycStatus?: string,
  ) {
    const organizers = await this.usersService.getOrganizers(search, kycStatus);
    return { data: organizers };
  }

  @Get('banned')
  async getBannedUsers(
    @Query('search') search?: string,
    @Query('roleCode') roleCode?: string,
  ) {
    const bannedUsers = await this.usersService.getBannedUsers(search, roleCode);
    return { data: bannedUsers };
  }

  @Patch(':id/ban')
  async banUser(
    @Param('id') id: string,
    @Body('reason') reason: string,
  ) {
    const user = await this.usersService.banUser(id, reason);
    return { data: user, message: 'User banned successfully' };
  }

  @Patch(':id/unban')
  async unbanUser(@Param('id') id: string) {
    const user = await this.usersService.unbanUser(id);
    return { data: user, message: 'User unbanned successfully' };
  }

  @Patch(':id/kyc')
  async updateKyc(
    @Param('id') id: string,
    @Body('status') status: KycStatus,
  ) {
    const user = await this.usersService.updateKycStatus(id, status);
    return { data: user, message: 'KYC status updated' };
  }
}
