import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../../core/database/prisma.service';
import {
  decryptStaffPassword,
  encryptStaffPassword,
} from '../../core/security/staff-credential.crypto';
import { ConcertStatus, OrderStatus, Prisma, UserStatus } from '@prisma/client';

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: {
    status?: ConcertStatus;
    search?: string;
    isUrgent?: boolean;
  }) {
    const where: any = {};

    if (query.status) {
      where.status = query.status;
    } else {
      // By default, exclude DRAFT for All Events
      where.status = { not: ConcertStatus.DRAFT };
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { id: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (query.isUrgent) {
      const next30Days = new Date();
      next30Days.setDate(next30Days.getDate() + 30);
      where.starts_at = {
        lte: next30Days,
        gte: new Date(),
      };
    }

    const concerts = await this.prisma.concert.findMany({
      where,
      include: {
        organizer: { select: { full_name: true } },
        ticket_types: {
          select: {
            total_quantity: true,
            sold_quantity: true,
          },
        },
        _count: { select: { staff_assignments: true } },
      },
      orderBy: { created_at: 'desc' },
    });

    const result = await Promise.all(
      concerts.map(async (c) => {
        const ticketTypes = c.ticket_types || [];
        const capacity = ticketTypes.reduce(
          (acc, curr) => acc + (curr.total_quantity || 0),
          0,
        );
        const sold = ticketTypes.reduce(
          (acc, curr) => acc + (curr.sold_quantity || 0),
          0,
        );

        // Calculate revenue
        const orders = await this.prisma.order.aggregate({
          where: {
            concert_id: c.id,
            status: OrderStatus.PAID,
          },
          _sum: { total_amount: true },
        });

        const revenue = Number(orders._sum?.total_amount) || 0;

        return {
          id: c.id,
          name: c.title || 'Chưa đặt tên',
          organizer: c.organizer?.full_name || 'Ban tổ chức',
          date: c.starts_at
            ? new Date(c.starts_at).toISOString().split('T')[0]
            : '',
          category: c.category || 'Concert',
          status: c.status,
          sales_starts_at: c.sales_starts_at,
          sales_ends_at: c.sales_ends_at,
          capacity,
          sold,
          revenue,
          required_staff_count: c.required_staff_count,
          assigned_staff_count: c._count.staff_assignments,
        };
      }),
    );

    return result;
  }

  async updateStatus(id: string, status: ConcertStatus, adminId: string) {
    const concert = await this.prisma.concert.findUnique({
      where: { id },
      include: { staff_assignments: true },
    });
    if (!concert) {
      throw new NotFoundException(`Concert with ID ${id} not found`);
    }

    if (status !== ConcertStatus.PUBLISHED) {
      const updated = await this.prisma.concert.update({
        where: { id },
        data: { status },
      });

      return {
        id: updated.id,
        status: updated.status,
        required_staff_count: updated.required_staff_count,
        assigned_staff_count: concert.staff_assignments.length,
      };
    }

    if (
      concert.status !== ConcertStatus.PENDING_REVIEW &&
      concert.status !== ConcertStatus.PUBLISHED
    ) {
      throw new ConflictException({
        code: 'CONCERT_NOT_PENDING_REVIEW',
        message: 'Chỉ concert đang chờ duyệt mới có thể được phê duyệt.',
      });
    }

    const credentialAssignmentCount = concert.staff_assignments.filter(
      (assignment) => assignment.password_ciphertext !== null,
    ).length;
    const credentialsToProvision = await this.prepareStaffCredentials(
      id,
      credentialAssignmentCount,
      Math.max(0, concert.required_staff_count - credentialAssignmentCount),
    );

    return this.prisma.$transaction(
      async (tx) => {
        const current = await tx.concert.findUnique({
          where: { id },
          include: { staff_assignments: true },
        });

        if (!current) {
          throw new NotFoundException(`Concert with ID ${id} not found`);
        }

        const legacyAssignmentIds = current.staff_assignments
          .filter((assignment) => assignment.password_ciphertext === null)
          .map((assignment) => assignment.id);

        if (legacyAssignmentIds.length > 0) {
          await tx.concertStaffAssignment.deleteMany({
            where: { id: { in: legacyAssignmentIds } },
          });
        }

        const credentialAssignmentCount =
          current.staff_assignments.length - legacyAssignmentIds.length;
        const missingCount = Math.max(
          0,
          current.required_staff_count - credentialAssignmentCount,
        );

        if (missingCount > 0) {
          const staffRole = await tx.role.findUnique({
            where: { code: 'STAFF' },
            select: { id: true },
          });

          if (!staffRole) {
            throw new ConflictException({
              code: 'STAFF_ROLE_NOT_CONFIGURED',
              message: 'Hệ thống chưa được cấu hình vai trò STAFF.',
            });
          }

          for (const [index, credentials] of credentialsToProvision
            .slice(0, missingCount)
            .entries()) {
            const accountNumber = credentialAssignmentCount + index + 1;
            const staff = await tx.user.create({
              data: {
                email: credentials.email,
                password_hash: credentials.passwordHash,
                full_name: `Event Staff ${accountNumber}`,
                phone: null,
                role_id: staffRole.id,
                status: UserStatus.ACTIVE,
              },
              select: { id: true },
            });

            await tx.concertStaffAssignment.create({
              data: {
                concert_id: id,
                staff_id: staff.id,
                assigned_by: adminId,
                password_ciphertext: credentials.passwordCiphertext,
              },
            });
          }
        }

        const updated = await tx.concert.update({
          where: { id },
          data: { status: ConcertStatus.PUBLISHED },
          include: {
            staff_assignments: {
              orderBy: { assigned_at: 'asc' },
              select: this.staffAssignmentSelect,
            },
          },
        });

        return this.toStaffAssignmentResponse(updated);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  async findOne(id: string) {
    const concert = await this.prisma.concert.findUnique({
      where: { id },
      include: {
        organizer: {
          select: {
            id: true,
            full_name: true,
            email: true,
            phone: true,
          },
        },
        ticket_types: true,
        staff_assignments: {
          orderBy: { assigned_at: 'asc' },
          select: this.staffAssignmentSelect,
        },
      },
    });

    if (!concert) {
      throw new NotFoundException(`Concert with ID ${id} not found`);
    }

    return this.toStaffAssignmentResponse(concert);
  }

  async getAssignedStaff(id: string) {
    const concert = await this.prisma.concert.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        required_staff_count: true,
        staff_assignments: {
          orderBy: { assigned_at: 'asc' },
          select: this.staffAssignmentSelect,
        },
      },
    });

    if (!concert) {
      throw new NotFoundException(`Concert with ID ${id} not found`);
    }

    return this.toStaffAssignmentResponse(concert);
  }

  private async prepareStaffCredentials(
    concertId: string,
    existingCount: number,
    count: number,
  ) {
    const credentials: Array<{
      email: string;
      password: string;
      passwordHash: string;
      passwordCiphertext: string;
    }> = [];

    for (let index = 0; index < count; index += 1) {
      const accountNumber = existingCount + index + 1;
      const suffix = randomBytes(3).toString('hex');
      const concertRef =
        concertId
          .replace(/[^a-zA-Z0-9]/g, '')
          .slice(0, 8)
          .toLowerCase() || 'event';
      const password = `TB@1${randomBytes(9).toString('base64url')}`;

      credentials.push({
        email: `staff.${concertRef}.${String(accountNumber).padStart(2, '0')}.${suffix}@ticketbox.com`,
        password,
        passwordHash: await bcrypt.hash(password, 10),
        passwordCiphertext: encryptStaffPassword(password),
      });
    }

    return credentials;
  }

  private toStaffAssignmentResponse<
    T extends {
      id: string;
      status: ConcertStatus;
      required_staff_count: number;
      staff_assignments: Array<{
        assigned_at: Date;
        password_ciphertext: string | null;
        staff: {
          id: string;
          email: string;
        };
      }>;
    },
  >(concert: T) {
    const { staff_assignments: assignments, ...data } = concert;
    return {
      ...data,
      assigned_staff_count: assignments.length,
      staff_accounts: assignments.map((assignment) => ({
        id: assignment.staff.id,
        email: assignment.staff.email,
        password: decryptStaffPassword(assignment.password_ciphertext),
        assigned_at: assignment.assigned_at,
      })),
    };
  }

  private readonly staffAssignmentSelect = {
    assigned_at: true,
    password_ciphertext: true,
    staff: {
      select: {
        id: true,
        email: true,
      },
    },
  } satisfies Prisma.ConcertStaffAssignmentSelect;
}
