import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../core/database/prisma.service';
import { v4 as uuidv4 } from 'uuid';

export interface CheckinSyncDto {
  ticket_id: string;
  scanned_at: string;
  device_id: string;
}

@Injectable()
export class CheckinService {
  private readonly logger = new Logger(CheckinService.name);

  constructor(private readonly prisma: PrismaService) {}

  async syncBatch(records: CheckinSyncDto[], staffId: string) {
    if (!records || !Array.isArray(records)) {
      throw new BadRequestException('Records must be an array');
    }
    if (records.length > 50) {
      throw new BadRequestException('Batch size cannot exceed 50 records');
    }

    const syncBatchId = uuidv4();
    const results = [];

    for (const record of records) {
      try {
        // First-to-Scan Wins logic
        const result = await this.prisma.$transaction(async (tx) => {
          // Check existing successful checkins for this ticket
          const existing = await tx.checkinEvent.findFirst({
            where: {
              ticket_id: record.ticket_id,
              result: 'ACCEPTED',
            },
          });

          let checkinResult:
            | 'ACCEPTED'
            | 'DUPLICATE'
            | 'INVALID'
            | 'CANCELLED' = 'ACCEPTED';
          let note = 'Success';

          if (existing) {
            checkinResult = 'DUPLICATE';
            note = `Already checked in at ${existing.scanned_at} on device ${existing.device_id}`;
            this.logger.warn(
              `Double check-in detected for ticket ${record.ticket_id}`,
            );
          }

          // Verify ticket exists
          const ticket = await tx.ticket.findUnique({
            where: { id: record.ticket_id },
          });
          if (!ticket) {
            checkinResult = 'INVALID';
            note = 'Ticket not found';
          } else if (ticket.status !== 'VALID') {
            checkinResult = 'INVALID';
            note = `Ticket status is ${ticket.status}`;
          }

          const log = await tx.checkinEvent.create({
            data: {
              ticket_id: record.ticket_id,
              staff_id: staffId,
              device_id: record.device_id,
              mode: 'OFFLINE_SYNC',
              scanned_at: new Date(record.scanned_at),
              result: checkinResult,
              reason: note,
              sync_batch_id: syncBatchId,
            },
          });

          if (checkinResult === 'ACCEPTED' && ticket) {
            await tx.ticket.update({
              where: { id: ticket.id },
              data: { status: 'SCANNED' },
            });
          }

          return log;
        });

        results.push({ ticket_id: record.ticket_id, result: result.result });
      } catch (error: any) {
        this.logger.error(
          `Error processing check-in for ticket ${record.ticket_id}: ${error.message}`,
        );
        results.push({
          ticket_id: record.ticket_id,
          result: 'ERROR',
          error: error.message,
        });
      }
    }

    return {
      sync_batch_id: syncBatchId,
      processed: records.length,
      results,
    };
  }

  async getValidTickets(concertId: string) {
    const tickets = await this.prisma.ticket.findMany({
      where: {
        concert_id: concertId,
        status: 'VALID',
      },
      select: {
        id: true,
        order_item: {
          select: {
            seat: { select: { seat_code: true } },
            ticket_type: { select: { name: true } },
          },
        },
      },
    });

    return tickets.map((t) => ({
      ticket_id: t.id,
      seat_code: t.order_item?.seat?.seat_code,
      ticket_type: t.order_item?.ticket_type?.name,
    }));
  }
}
