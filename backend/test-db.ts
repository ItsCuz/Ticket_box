import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  try {
    const log = await prisma.auditLog.create({
      data: {
        action_code: 'TEST_CRITICAL',
        status: 'FAILED',
        ip_address: '127.0.0.1',
        payload: { details: 'Test critical log' }
      }
    });
    console.log('Created log:', log.id);

    const logs = await prisma.auditLog.findMany({
      where: {
        AND: [
          {
            OR: [
              { status: 'FAILED' },
              { action_code: { in: ['SECURITY_ALERT', 'TEST_CRITICAL'] } }
            ]
          }
        ]
      }
    });
    console.log('Found critical logs:', logs.length);
  } catch (e) {
    console.error('Error:', e);
  } finally {
    await prisma.$disconnect();
  }
}

main();
