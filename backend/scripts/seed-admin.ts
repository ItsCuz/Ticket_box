import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';
import { ROLES } from '../src/core/common/constants/roles.constants';

dotenv.config();

const prisma = new PrismaClient();

async function seedAdmin() {
  try {
    console.log('Connecting to database...');
    await prisma.$connect();
    console.log('Database connected!');

    const adminRole = await prisma.role.findUnique({
      where: { code: ROLES.ADMIN },
    });

    if (!adminRole) {
      console.error('Error: ADMIN role not found. Please run seed-roles first.');
      return;
    }

    const email = 'admin@ticketbox.vn';
    const plainPassword = 'Admin@123';
    
    const existingAdmin = await prisma.user.findUnique({ where: { email } });
    if (existingAdmin) {
      console.log(`Admin user ${email} already exists.`);
      return;
    }

    const passwordHash = await bcrypt.hash(plainPassword, 12);

    await prisma.user.create({
      data: {
        email,
        full_name: 'System Administrator',
        password_hash: passwordHash,
        role_id: adminRole.id,
        status: 'ACTIVE',
        // Note: totp_secret is left null intentionally.
        // Admin will set it up during their first login on the UI.
      },
    });

    console.log(`Successfully created admin user: ${email}`);
    console.log(`Password: ${plainPassword}`);
    console.log(`Please login on the frontend to set up MFA.`);
  } catch (error) {
    console.error('Error seeding admin user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedAdmin();
