import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';

@Injectable()
export class FavoriteService {
  constructor(private readonly prisma: PrismaService) {}

  async toggleFavorite(userId: string, concertId: string) {
    const concert = await this.prisma.concert.findUnique({
      where: { id: concertId },
    });

    if (!concert) {
      throw new NotFoundException('Concert not found');
    }

    const existingFavorite = await this.prisma.userFavorite.findUnique({
      where: {
        user_id_concert_id: {
          user_id: userId,
          concert_id: concertId,
        },
      },
    });

    if (existingFavorite) {
      await this.prisma.userFavorite.delete({
        where: { id: existingFavorite.id },
      });
      return { favorited: false };
    } else {
      await this.prisma.userFavorite.create({
        data: {
          user_id: userId,
          concert_id: concertId,
        },
      });
      return { favorited: true };
    }
  }

  async getFavorites(userId: string) {
    const favorites = await this.prisma.userFavorite.findMany({
      where: { user_id: userId },
      include: {
        concert: true,
      },
      orderBy: { created_at: 'desc' },
    });

    return favorites.map((f: any) => f.concert);
  }

  async checkFavorite(userId: string, concertId: string) {
    const favorite = await this.prisma.userFavorite.findUnique({
      where: {
        user_id_concert_id: {
          user_id: userId,
          concert_id: concertId,
        },
      },
    });

    return { favorited: !!favorite };
  }
}
