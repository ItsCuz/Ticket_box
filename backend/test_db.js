const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const tokens = await prisma.refreshToken.findMany({
    orderBy: { expires_at: 'desc' },
    take: 5
  });
  console.log(tokens);
}
main().finally(() => prisma.$disconnect());
