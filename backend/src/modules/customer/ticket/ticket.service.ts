import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';

@Injectable()
export class TicketService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyTickets(userId: string) {
    const tickets = await this.prisma.ticket.findMany({
      where: { user_id: userId },
      include: {
        concert: true,
        ticket_type: true,
        seat: true,
      },
      orderBy: { created_at: 'desc' },
    });

    return tickets;
  }
}
