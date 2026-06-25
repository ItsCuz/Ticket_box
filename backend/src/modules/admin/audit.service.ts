import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class AdminAuditService {
  constructor(private readonly prisma: PrismaService) {}

  async getAuditLogs(
    search?: string,
    severity?: string,
    page: number = 1,
    limit: number = 20,
  ) {
    const skip = (page - 1) * limit;

    const andClauses: any[] = [];

    if (search) {
      andClauses.push({
        OR: [
          { ip_address: { contains: search, mode: 'insensitive' } },
          { action_code: { contains: search, mode: 'insensitive' } },
        ],
      });
    }

    if (severity) {
      if (severity === 'CRITICAL') {
        andClauses.push({
          OR: [
            { status: 'FAILED' },
            {
              action_code: {
                in: [
                  'SECURITY_ALERT',
                  'UNAUTHORIZED_ACCESS_ATTEMPT',
                  'DATA_OWNERSHIP_VIOLATION',
                  'API_RATE_LIMIT',
                ],
              },
            },
          ],
        });
      } else if (severity === 'WARNING') {
        andClauses.push({
          status: 'SUCCESS',
          action_code: {
            in: [
              'USER_ROLE_UPDATED',
              'CONCERT_DELETED',
              'CONCERT_STATUS_CHANGED',
            ],
          },
        });
      } else if (severity === 'INFO') {
        andClauses.push({
          status: 'SUCCESS',
          action_code: {
            notIn: [
              'USER_ROLE_UPDATED',
              'CONCERT_DELETED',
              'CONCERT_STATUS_CHANGED',
              'SECURITY_ALERT',
              'UNAUTHORIZED_ACCESS_ATTEMPT',
              'DATA_OWNERSHIP_VIOLATION',
              'API_RATE_LIMIT',
            ],
          },
        });
      }
    }

    const whereClause = andClauses.length > 0 ? { AND: andClauses } : {};

    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where: whereClause,
        include: {
          user: {
            select: { id: true, full_name: true },
          },
        },
        orderBy: { created_at: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.auditLog.count({ where: whereClause }),
    ]);

    const mappedLogs = logs.map((log) => {
      // Determine severity
      let computedSeverity = 'INFO';
      if (
        log.status === 'FAILED' ||
        [
          'SECURITY_ALERT',
          'UNAUTHORIZED_ACCESS_ATTEMPT',
          'DATA_OWNERSHIP_VIOLATION',
          'API_RATE_LIMIT',
        ].includes(log.action_code)
      ) {
        computedSeverity = 'CRITICAL';
      } else if (
        log.status === 'SUCCESS' &&
        [
          'USER_ROLE_UPDATED',
          'CONCERT_DELETED',
          'CONCERT_STATUS_CHANGED',
        ].includes(log.action_code)
      ) {
        computedSeverity = 'WARNING';
      }

      // Format timestamp
      const formattedTimestamp = log.created_at
        .toISOString()
        .replace('T', ' ')
        .substring(0, 19);

      // Determine actor
      let actor = log.ip_address;
      if (log.user) {
        const userObj = log.user as any;
        actor = `${userObj.full_name} (ID: ${log.user_id?.split('-')[0]}...)`;
      } else if (log.user_id) {
        actor = `User ID: ${log.user_id.split('-')[0]}...`;
      }

      // Parse payload
      let target = 'System';
      let details = '';
      if (log.payload) {
        const payloadObj = log.payload as any;
        target = payloadObj.target || target;
        details = payloadObj.details || log.action_code;
      }

      return {
        id: log.id.toString(),
        timestamp: formattedTimestamp,
        actor,
        type: log.action_code,
        target,
        severity: computedSeverity,
        details,
      };
    });

    return {
      success: true,
      data: mappedLogs,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
