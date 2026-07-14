import { NestFactory } from '@nestjs/core';
import { AppModule } from './src/app.module';
import { ConcertReminderService } from './src/core/notification/reminder/concert-reminder.service';
import { PrismaClient } from '@prisma/client';

async function bootstrap() {
  const prisma = new PrismaClient();
  
  // Set one concert to exactly 24 hours from now
  const now = new Date();
  const targetDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  
  const specificConcertId = '0836150c-2410-4900-874b-ed6af9ff32e8';
  const targetConcert = await prisma.concert.findUnique({ where: { id: specificConcertId } });
  
  if (targetConcert) {
    console.log(`Setting concert '${targetConcert.title}' to start at ${targetDate.toISOString()}`);
    await prisma.concert.update({
      where: { id: targetConcert.id },
      data: { starts_at: targetDate }
    });
  } else {
    console.log(`Concert with ID ${specificConcertId} not found in database!`);
  }
  
  console.log('Initializing Standalone Context...');
  const app = await NestFactory.createApplicationContext(AppModule);
  const reminderService = app.get(ConcertReminderService);
  
  console.log('Triggering 24h Reminder Service manually...');
  const result = await reminderService.runReminderCheck();
  
  console.log('Successfully triggered!', result);
  await app.close();
  await prisma.$disconnect();
}
bootstrap();
