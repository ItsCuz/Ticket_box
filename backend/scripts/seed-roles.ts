import { PrismaClient } from '@prisma/client';
import { ROLES } from '../src/core/common/constants/roles.constants';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function seedRoles() {
  try {
    console.log('Connecting to database...');
    await prisma.$connect();
    console.log('Database connected!');

    const rolesToSeed = [
      { code: ROLES.GUEST, name: 'Guest', description: 'Unauthenticated user', is_system: true },
      { code: ROLES.CUSTOMER, name: 'Customer', description: 'Regular customer', is_system: true },
      { code: ROLES.ORGANIZER, name: 'Organizer', description: 'Event organizer', is_system: true },
      { code: ROLES.STAFF, name: 'Staff', description: 'Event staff for check-in', is_system: true },
      { code: ROLES.ADMIN, name: 'Admin', description: 'System administrator', is_system: true },
    ];

    for (const roleData of rolesToSeed) {
      const existingRole = await prisma.role.findUnique({ where: { code: roleData.code } });
      if (!existingRole) {
        await prisma.role.create({ data: roleData });
        console.log(`Seeded role: ${roleData.code}`);
      } else {
        console.log(`Role ${roleData.code} already exists.`);
      }
    }

    console.log('Seeding completed successfully!');
  } catch (error) {
    console.error('Error seeding roles:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedRoles();
