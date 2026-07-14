import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const concerts = await prisma.concert.findMany({
    select: { id: true, title: true, starts_at: true }
  });
  console.log(concerts);
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
