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
      {
        id: '00000000-0000-0000-0000-000000000001',
        code: ROLES.CUSTOMER,
        name: 'Customer',
        description: 'Regular customer',
        is_system: true,
      },
      {
        id: '00000000-0000-0000-0000-000000000002',
        code: ROLES.ORGANIZER,
        name: 'Organizer',
        description: 'Event organizer',
        is_system: true,
      },
      {
        id: '00000000-0000-0000-0000-000000000003',
        code: ROLES.STAFF,
        name: 'Staff',
        description: 'Event staff for check-in',
        is_system: true,
      },
      {
        id: '00000000-0000-0000-0000-000000000004',
        code: ROLES.ADMIN,
        name: 'Admin',
        description: 'System administrator',
        is_system: true,
      },
      {
        id: '00000000-0000-0000-0000-000000000005',
        code: ROLES.GUEST,
        name: 'Guest',
        description: 'Unauthenticated user',
        is_system: true,
      },
    ];

    for (const roleData of rolesToSeed) {
      await prisma.role.upsert({
        where: { code: roleData.code },
        update: {
          name: roleData.name,
          description: roleData.description,
          is_system: roleData.is_system,
        },
        create: roleData,
      });
      console.log(`Seeded role: ${roleData.code}`);
    }

    console.log('Seeding completed successfully!');
  } catch (error) {
    console.error('Error seeding roles:', error);
  } finally {
    await prisma.$disconnect();
  }
}

void seedRoles();
