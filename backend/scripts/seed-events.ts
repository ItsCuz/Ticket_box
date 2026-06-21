import { PrismaClient, EventCategory, TicketZoneType, SeatStatus } from '@prisma/client';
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

    // Clear old events to ensure clean seed
    await prisma.concert.deleteMany({});
    console.log('Cleared existing events.');

    // 3. Seed Events
    const eventsToSeed = [
      {
        title: 'Đen Vâu - Show Của Đen',
        category: EventCategory.CONCERT,
        artist_name: 'Đen Vâu',
        description: 'Live concert đánh dấu cột mốc 10 năm ca hát của Đen Vâu.',
        artist_image_url: 'https://images.unsplash.com/photo-1493225457124-a1a2a5f0b5d5?w=800&fit=crop',
        cover_image_url: 'https://thethaovanhoa.mediacdn.vn/372676912336973824/2023/5/7/showofden-16834412618522087245868.jpg',
        thumbnail_url: 'https://denvau.vn/assets/images/upload/youtube-cover.jpg',
        seat_map_url: 'https://upload.wikimedia.org/wikipedia/commons/d/df/Sample_SVG_Seat_Map.svg',
        venue_name: 'Sân vận động Mỹ Đình',
        venue_address: 'Đường Lê Đức Thọ, Nam Từ Liêm, Hà Nội',
        city_code: 'hn',
        google_map_url: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3724.304882944535!2d105.76391939999999!3d21.020483499999994!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x31345574d20b8f67%3A0xb34019170665308c!2zU8OibiB24bqtbiDEkeG7mW5nIFF14buRYyBnaWEgTeG7uSDEkMOsbmg!5e0!3m2!1svi!2s!4v1782056154944!5m2!1svi!2s",
        starts_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days later
        ends_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000), // + 4 hours
        sales_starts_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        sales_ends_at: new Date(Date.now() + 29 * 24 * 60 * 60 * 1000), // 29 days later
        artists_data: [
          { name: 'Đen Vâu', role: 'Rapper / Producer', bio: 'Đen Vâu là một nam rapper nổi tiếng của Việt Nam với nhiều bản hit.', image_url: 'https://images.unsplash.com/photo-1493225457124-a1a2a5f0b5d5?w=800&fit=crop' },
          { name: 'JustaTee', role: 'Vocalist / Producer', bio: 'Nhạc sĩ, ca sĩ R&B hàng đầu.', image_url: '/images/artist_1.png' },
          { name: 'Lynk Lee', role: 'Vocalist', bio: 'Ca sĩ khách mời.', image_url: '/images/artist_2.png' }
        ],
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
        city_code: 'hn',
        google_map_url: null,
        starts_at: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // 10 days later
        ends_at: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
        sales_starts_at: new Date(),
        sales_ends_at: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000),
        artists_data: [
          { name: 'Hà Nội FC', role: 'Đội bóng', bio: 'Câu lạc bộ bóng đá Hà Nội.', image_url: 'https://images.unsplash.com/photo-1518605368461-1e12522805a9?w=800&fit=crop' },
          { name: 'HAGL FC', role: 'Đội bóng', bio: 'Câu lạc bộ bóng đá Hoàng Anh Gia Lai.', image_url: 'https://images.unsplash.com/photo-1518605368461-1e12522805a9?w=800&fit=crop' }
        ],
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
        city_code: 'hcm',
        google_map_url: null,
        starts_at: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        ends_at: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
        sales_starts_at: new Date(),
        sales_ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        artists_data: [
          { name: 'NSƯT Thành Lộc', role: 'Diễn viên', bio: 'Nghệ sĩ kịch nói kỳ cựu.', image_url: 'https://images.unsplash.com/photo-1507676184212-d0330a15168c?w=800&fit=crop' }
        ],
      },
      {
        title: 'Lễ hội âm nhạc mùa hè 2026',
        category: EventCategory.FESTIVAL,
        artist_name: 'Nhiều nghệ sĩ',
        description: 'Lễ hội âm nhạc ngoài trời lớn nhất năm.',
        artist_image_url: 'https://images.unsplash.com/photo-1533174000275-68b0826922ff?w=800&fit=crop',
        cover_image_url: 'https://images.unsplash.com/photo-1533174000275-68b0826922ff?w=1200&h=400&fit=crop',
        thumbnail_url: 'https://images.unsplash.com/photo-1533174000275-68b0826922ff?w=400&h=300&fit=crop',
        seat_map_url: 'https://upload.wikimedia.org/wikipedia/commons/d/df/Sample_SVG_Seat_Map.svg',
        venue_name: 'Công viên Yên Sở',
        venue_address: 'Hoàng Mai, Hà Nội',
        city_code: 'hn',
        google_map_url: null,
        starts_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        ends_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000 + 8 * 60 * 60 * 1000),
        sales_starts_at: new Date(),
        sales_ends_at: new Date(Date.now() + 50 * 24 * 60 * 60 * 1000),
        artists_data: [
          { name: 'Martin Garrix', role: 'DJ / Producer', bio: 'DJ hàng đầu thế giới.', image_url: 'https://images.unsplash.com/photo-1533174000275-68b0826922ff?w=800&fit=crop' }
        ],
      }
    ];

    for (const eventData of eventsToSeed) {
      const existingEvent = await prisma.concert.findFirst({
        where: { title: eventData.title }
      });

      if (!existingEvent) {
        // Extract artists_data before passing to prisma create
        const { artists_data, ...eventDataInput } = eventData;
        
        const concert = await prisma.concert.create({
          data: {
            ...eventDataInput,
            min_price: 0,
            organizer_id: organizer.id,
            status: 'PUBLISHED'
          }
        });
        console.log(`Created event: ${concert.title}`);

        // Create artists and relations
        if (artists_data && artists_data.length > 0) {
          for (let i = 0; i < artists_data.length; i++) {
            const artistInfo = artists_data[i];
            // find or create artist
            let artist = await prisma.artist.findFirst({
              where: { name: artistInfo.name }
            });
            if (!artist) {
              artist = await prisma.artist.create({
                data: artistInfo
              });
            }
            
            await prisma.concertArtist.create({
              data: {
                concert_id: concert.id,
                artist_id: artist.id,
                is_headliner: i === 0, // First artist is headliner
              }
            });
          }
        }

        // Seed Ticket Types based on category
        let ticketData = [];
        if (eventData.category === EventCategory.CONCERT) {
          ticketData = [
            { code: 'VVIP', name: 'Vé VVIP (Khu Vực Ngồi Gần Sân Khấu)', price: 5000000, total_quantity: 100, type: TicketZoneType.SEATING, color_code: '#FF0000', svg_ref: 'zone_vvip', detailed_map_url: '/maps/detailed_vvip.svg' },
            { code: 'VIP', name: 'Vé VIP (Khu Vực Ngồi Trung Tâm)', price: 3000000, total_quantity: 300, type: TicketZoneType.SEATING, color_code: '#FF9900', svg_ref: 'zone_vip', detailed_map_url: '/maps/detailed_vip.svg' },
            { code: 'GA', name: 'Vé GA (Ngồi Tự Do)', price: 1500000, total_quantity: 1000, type: TicketZoneType.SEATING, color_code: '#00FF00', svg_ref: 'zone_ga', detailed_map_url: '/maps/detailed_ga.svg' },
            { code: 'STANDING', name: 'Vé Đứng (Khu Vực Fanzone)', price: 1000000, total_quantity: 2000, type: TicketZoneType.STANDING, color_code: '#0000FF', svg_ref: 'zone_standing' },
            { code: 'EARLY', name: 'Vé Early Bird (Đứng)', price: 800000, total_quantity: 500, type: TicketZoneType.STANDING, color_code: '#9900FF', svg_ref: 'zone_early' },
          ];
        } else if (eventData.category === EventCategory.SPORTS) {
          ticketData = [
            { code: 'KDA', name: 'Khán Đài A (Có Mái Che)', price: 1000000, total_quantity: 200 },
            { code: 'KDB', name: 'Khán Đài B', price: 500000, total_quantity: 500 },
            { code: 'KDC', name: 'Khán Đài C, D', price: 200000, total_quantity: 1000 },
          ];
        } else if (eventData.category === EventCategory.FESTIVAL) {
          ticketData = [
            { code: 'COMBO_3_DAYS', name: 'Vé Combo 3 Ngày', price: 2500000, total_quantity: 500 },
            { code: 'DAY_1', name: 'Vé Ngày 1', price: 900000, total_quantity: 1000 },
            { code: 'DAY_2', name: 'Vé Ngày 2', price: 900000, total_quantity: 1000 },
            { code: 'STUDENT', name: 'Vé Ưu đãi Sinh Viên', price: 500000, total_quantity: 300 },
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

        // Update min_price for concert
        const minPrice = Math.min(...ticketData.map(t => t.price));
        await prisma.concert.update({
          where: { id: concert.id },
          data: { min_price: minPrice }
        });

        // Generate Seats for SEATING ticket types
        const createdTicketTypes = await prisma.ticketType.findMany({
          where: { concert_id: concert.id }
        });

        for (const tt of createdTicketTypes) {
          if (tt.type === TicketZoneType.SEATING) {
            const seats = [];
            // Simple logic: total_quantity seats, let's say 20 seats per row
            const numSeats = tt.total_quantity;
            const seatsPerRow = 20;
            let currentSeatCode = 1;
            
            for (let i = 0; i < numSeats; i++) {
              const rowIdx = Math.floor(i / seatsPerRow);
              const colIdx = i % seatsPerRow;
              const rowLetter = String.fromCharCode(65 + rowIdx); // A, B, C...
              const seatCode = `${rowLetter}${colIdx + 1}`;
              
              seats.push({
                ticket_type_id: tt.id,
                seat_code: seatCode,
                svg_ref: `${tt.svg_ref}_${seatCode}`, // e.g. zone_vip_A1
                status: Math.random() > 0.8 ? SeatStatus.SOLD : SeatStatus.AVAILABLE // 20% sold
              });
            }

            // Chunk insert to avoid parameters limit
            const chunkSize = 1000;
            for (let i = 0; i < seats.length; i += chunkSize) {
              await prisma.seat.createMany({
                data: seats.slice(i, i + chunkSize)
              });
            }
            console.log(`Created ${seats.length} seats for ticket type ${tt.code}`);
            
            // update reserved/sold based on the random generation
            const soldCount = seats.filter(s => s.status === SeatStatus.SOLD).length;
            if (soldCount > 0) {
              await prisma.ticketType.update({
                where: { id: tt.id },
                data: { sold_quantity: soldCount }
              });
            }
          }
        }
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
