import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { Prisma, KycStatus, UserStatus } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getAudiences(search?: string, isVip?: boolean) {
    const whereClause: Prisma.UserWhereInput = {
      role: { code: 'CUSTOMER' },
      status: { not: 'DISABLED' },
    };

    if (search) {
      whereClause.OR = [
        { full_name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const users = await this.prisma.user.findMany({
      where: whereClause,
      include: {
        tickets: true,
        orders: {
          where: { status: 'PAID' },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    let result = users.map((u: any) => {
      const ticketsCount = u.tickets.length;
      const spent = u.orders.reduce(
        (sum: number, order: any) => sum + Number(order.total_amount),
        0,
      );
      return {
        id: u.id,
        name: u.full_name,
        email: u.email,
        tickets: ticketsCount,
        spent: spent,
        status: u.status,
        joinedDate: u.created_at.toISOString().split('T')[0],
        avatar:
          u.avatar_url ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(u.full_name)}`,
      };
    });

    if (isVip !== undefined) {
      if (isVip) {
        result = result.filter((u: any) => u.spent > 30000000);
      } else {
        result = result.filter((u: any) => u.spent <= 30000000);
      }
    }

    return result;
  }

  async getOrganizers(search?: string, kycStatus?: string) {
    const whereClause: Prisma.UserWhereInput = {
      role: { code: 'ORGANIZER' },
    };

    if (search) {
      whereClause.OR = [
        { full_name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (kycStatus) {
      whereClause.kyc_status = kycStatus as KycStatus;
    }

    const organizers = await this.prisma.user.findMany({
      where: whereClause,
      include: {
        concerts: {
          include: {
            orders: {
              where: { status: 'PAID' },
            },
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    return organizers.map((org: any) => {
      const eventsCount = org.concerts.length;
      let revenue = 0;
      for (const concert of org.concerts) {
        const concertRev = concert.orders.reduce(
          (sum: number, order: any) => sum + Number(order.total_amount),
          0,
        );
        revenue += concertRev;
      }

      return {
        id: org.id,
        name: org.full_name,
        email: org.email,
        rep: org.full_name, // Simplifying for mock UI
        events: eventsCount,
        revenue: revenue,
        status: org.kyc_status,
        avatar:
          org.avatar_url ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(org.full_name)}`,
      };
    });
  }

  async getBannedUsers(search?: string, roleCode?: string) {
    const whereClause: Prisma.UserWhereInput = {
      status: 'DISABLED',
    };

    if (search) {
      whereClause.OR = [
        { full_name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (roleCode) {
      whereClause.role = { code: roleCode };
    }

    const bannedUsers = await this.prisma.user.findMany({
      where: whereClause,
      include: {
        role: true,
      },
      orderBy: { banned_at: 'desc' },
    });

    return bannedUsers.map((u: any) => ({
      id: u.id,
      name: u.full_name,
      email: u.email,
      role: u.role.code,
      reason: u.ban_reason || 'Vi phạm điều khoản dịch vụ',
      bannedDate: u.banned_at ? u.banned_at.toISOString() : 'N/A',
      avatar:
        u.avatar_url ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(u.full_name)}`,
      status: u.status,
      joinedDate: u.created_at.toISOString().split('T')[0],
    }));
  }

  async banUser(id: string, reason: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.user.update({
      where: { id },
      data: {
        status: UserStatus.DISABLED,
        ban_reason: reason,
        banned_at: new Date(),
      },
    });
  }

  async unbanUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.user.update({
      where: { id },
      data: {
        status: UserStatus.ACTIVE,
        ban_reason: null,
        banned_at: null,
      },
    });
  }

  async updateKycStatus(id: string, kycStatus: KycStatus) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.user.update({
      where: { id },
      data: { kyc_status: kycStatus },
    });
  }
}
