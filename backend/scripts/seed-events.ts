import { PrismaClient, EventCategory } from '@prisma/client';
import { ROLES } from '../src/core/common/constants/roles.constants';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function seedEvents() {
  try {
    console.log('Connecting to database...');
    await prisma.$connect();
    console.log('Database connected!');

    // 1. Ensure ORGANIZER role exists
    let organizerRole = await prisma.role.findUnique({ where: { code: ROLES.ORGANIZER } });
    if (!organizerRole) {
      organizerRole = await prisma.role.create({
        data: {
          code: ROLES.ORGANIZER,
          name: 'Organizer',
          description: 'Event organizer',
          is_system: true,
        },
      });
    }

    // 2. Ensure an organizer user exists
    const organizerEmail = 'seed_organizer@ticketbox.local';
    let organizer = await prisma.user.findUnique({ where: { email: organizerEmail } });
    if (!organizer) {
      const passwordHash = await bcrypt.hash('password123', 10);
      organizer = await prisma.user.create({
        data: {
          email: organizerEmail,
          password_hash: passwordHash,
          full_name: 'Seed Organizer',
          phone: '0901234567',
          role_id: organizerRole.id,
          avatar_url: 'https://images.unsplash.com/photo-1511367461989-f85a21fda167?w=200&h=200&fit=crop',
        },
      });
      console.log(`Created organizer: ${organizerEmail}`);
    }

    // 3. Seed Events
    const eventsToSeed = [
      {
        title: 'Đen Vâu - Show Của Đen',
        category: EventCategory.CONCERT,
        artist_name: 'Đen Vâu',
        description: 'Live concert đánh dấu cột mốc 10 năm ca hát của Đen Vâu.',
        artist_image_url: 'https://images.unsplash.com/photo-1493225457124-a1a2a5f0b5d5?w=800&fit=crop',
        cover_image_url: 'https://images.unsplash.com/photo-1540039155732-68c8121650b9?w=1200&h=400&fit=crop',
        thumbnail_url: 'https://images.unsplash.com/photo-1540039155732-68c8121650b9?w=400&h=300&fit=crop',
        seat_map_url: 'https://upload.wikimedia.org/wikipedia/commons/d/df/Sample_SVG_Seat_Map.svg',
        venue_name: 'Sân vận động Mỹ Đình',
        venue_address: 'Đường Lê Đức Thọ, Nam Từ Liêm, Hà Nội',
        starts_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days later
        ends_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000), // + 4 hours
        sales_starts_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        sales_ends_at: new Date(Date.now() + 29 * 24 * 60 * 60 * 1000), // 29 days later
      },
      {
        title: 'V-League 2026: Hà Nội FC vs HAGL',
        category: EventCategory.SPORTS,
        artist_name: 'Hà Nội FC & HAGL',
        description: 'Trận cầu tâm điểm vòng 10 V-League 2026.',
        artist_image_url: 'https://images.unsplash.com/photo-1518605368461-1e12522805a9?w=800&fit=crop', // Football
        cover_image_url: 'https://images.unsplash.com/photo-1508344928928-7165b67de128?w=1200&h=400&fit=crop',
        thumbnail_url: 'https://images.unsplash.com/photo-1508344928928-7165b67de128?w=400&h=300&fit=crop',
        seat_map_url: 'https://upload.wikimedia.org/wikipedia/commons/d/df/Sample_SVG_Seat_Map.svg',
        venue_name: 'Sân vận động Hàng Đẫy',
        venue_address: 'Trịnh Hoài Đức, Đống Đa, Hà Nội',
        starts_at: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // 10 days later
        ends_at: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
        sales_starts_at: new Date(),
        sales_ends_at: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000),
      },
      {
        title: 'Kịch nói: Dạ cổ hoài lang',
        category: EventCategory.THEATER,
        artist_name: 'Sân khấu Idecaf',
        description: 'Vở diễn kinh điển tái hiện lại tại sân khấu.',
        artist_image_url: 'https://images.unsplash.com/photo-1507676184212-d0330a15168c?w=800&fit=crop',
        cover_image_url: 'https://images.unsplash.com/photo-1521404176465-b1a134301d0a?w=1200&h=400&fit=crop',
        thumbnail_url: 'https://images.unsplash.com/photo-1521404176465-b1a134301d0a?w=400&h=300&fit=crop',
        seat_map_url: 'https://upload.wikimedia.org/wikipedia/commons/d/df/Sample_SVG_Seat_Map.svg',
        venue_name: 'Nhà hát Bến Thành',
        venue_address: 'Mạc Đĩnh Chi, Quận 1, TP.HCM',
        starts_at: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        ends_at: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
        sales_starts_at: new Date(),
        sales_ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      }
    ];

    for (const eventData of eventsToSeed) {
      const existingEvent = await prisma.concert.findFirst({
        where: { title: eventData.title }
      });

      if (!existingEvent) {
        const concert = await prisma.concert.create({
          data: {
            ...eventData,
            organizer_id: organizer.id,
            status: 'PUBLISHED'
          }
        });
        console.log(`Created event: ${concert.title}`);

        // Seed Ticket Types based on category
        let ticketData = [];
        if (eventData.category === EventCategory.CONCERT) {
          ticketData = [
            { code: 'VVIP', name: 'Vé VVIP (Khu Vực Ngồi Gần Sân Khấu)', price: 5000000, total_quantity: 100 },
            { code: 'VIP', name: 'Vé VIP (Khu Vực Ngồi Trung Tâm)', price: 3000000, total_quantity: 300 },
            { code: 'GA', name: 'Vé GA (Ngồi Tự Do)', price: 1500000, total_quantity: 1000 },
            { code: 'STANDING', name: 'Vé Đứng (Khu Vực Fanzone)', price: 1000000, total_quantity: 2000 },
            { code: 'EARLY', name: 'Vé Early Bird', price: 800000, total_quantity: 500 },
          ];
        } else if (eventData.category === EventCategory.SPORTS) {
          ticketData = [
            { code: 'KDA', name: 'Khán Đài A (Có Mái Che)', price: 1000000, total_quantity: 200 },
            { code: 'KDB', name: 'Khán Đài B', price: 500000, total_quantity: 500 },
            { code: 'KDC', name: 'Khán Đài C, D', price: 200000, total_quantity: 1000 },
          ];
        } else {
          ticketData = [
            { code: 'VIP_A', name: 'Hàng Ghế A (VIP)', price: 800000, total_quantity: 50 },
            { code: 'STD_B', name: 'Hàng Ghế B', price: 500000, total_quantity: 150 },
            { code: 'ECO_C', name: 'Hàng Ghế C, D', price: 300000, total_quantity: 200 },
          ];
        }

        await prisma.ticketType.createMany({
          data: ticketData.map(t => ({
            ...t,
            concert_id: concert.id,
            sales_starts_at: eventData.sales_starts_at,
            sales_ends_at: eventData.sales_ends_at,
          }))
        });
        console.log(`Created ${ticketData.length} ticket types for ${concert.title}`);
      } else {
        console.log(`Event already exists: ${eventData.title}`);
      }
    }

    console.log('Seeding events completed successfully!');
  } catch (error) {
    console.error('Error seeding events:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedEvents();
