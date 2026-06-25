import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class OrganizerService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });

    if (!user) {
      throw new NotFoundException({
        code: 'ORGANIZER_NOT_FOUND',
        message: 'Organizer account not found.',
      });
    }

    if (user.role.code !== 'ORGANIZER') {
      throw new ForbiddenException({
        code: 'ORGANIZER_ROLE_REQUIRED',
        message: 'This area is only available to organizer accounts.',
      });
    }

    return {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      phone: user.phone,
      role: user.role.code,
      status: user.status,
    };
  }
}
