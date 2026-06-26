import { PrismaClient, EventCategory, TicketZoneType } from '@prisma/client';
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
        cover_image_url: 'https://thethaovanhoa.mediacdn.vn/372676912336973824/2023/5/7/showofden-16834412618522087245868.jpg',
        thumbnail_url: 'https://denvau.vn/assets/images/upload/youtube-cover.jpg',
        seat_map_url: 'https://upload.wikimedia.org/wikipedia/commons/d/df/Sample_SVG_Seat_Map.svg',
        venue_name: 'Sân vận động Mỹ Đình',
        venue_address: 'Đường Lê Đức Thọ, Nam Từ Liêm, Hà Nội',
        city_code: 'hn',
        google_map_url: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3724.304882944535!2d105.76391939999999!3d21.020483499999994!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x31345574d20b8f67%3A0xb34019170665308c!2zU8OibiB24bqtbiDEkeG7mW5nIFF14buRYyBnaWEgTeG7uSDEkMOsbmg!5e0!3m2!1svi!2s!4v1782056154944!5m2!1svi!2s",
        starts_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 
        ends_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000), 
        sales_starts_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), 
        sales_ends_at: new Date(Date.now() + 29 * 24 * 60 * 60 * 1000), 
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
        artist_image_url: 'https://images.unsplash.com/photo-1518605368461-1e12522805a9?w=800&fit=crop', 
        cover_image_url: 'https://images.unsplash.com/photo-1508344928928-7165b67de128?w=1200&h=400&fit=crop',
        thumbnail_url: 'https://images.unsplash.com/photo-1508344928928-7165b67de128?w=400&h=300&fit=crop',
        seat_map_url: 'https://upload.wikimedia.org/wikipedia/commons/d/df/Sample_SVG_Seat_Map.svg',
        venue_name: 'Sân vận động Hàng Đẫy',
        venue_address: 'Trịnh Hoài Đức, Đống Đa, Hà Nội',
        city_code: 'hn',
        google_map_url: null,
        starts_at: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), 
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
      let existingEvent = await prisma.concert.findFirst({
        where: { title: eventData.title }
      });

      if (!existingEvent) {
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
        existingEvent = concert;

        if (artists_data && artists_data.length > 0) {
          for (let i = 0; i < artists_data.length; i++) {
            const artistInfo = artists_data[i];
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
                is_headliner: i === 0,
              }
            });
          }
        }

        let ticketData = [];
        if (eventData.category === EventCategory.CONCERT) {
          ticketData = [
            { code: 'VVIP', name: 'Vé VVIP', price: 5000000, total_quantity: 100, type: TicketZoneType.SEATING, color_code: '#FF0000', svg_ref: 'zone_vvip' },
            { code: 'VIP', name: 'Vé VIP', price: 3000000, total_quantity: 300, type: TicketZoneType.SEATING, color_code: '#FF9900', svg_ref: 'zone_vip' },
            { code: 'GA', name: 'Vé GA', price: 1500000, total_quantity: 1000, type: TicketZoneType.SEATING, color_code: '#00FF00', svg_ref: 'zone_ga' },
            { code: 'STANDING', name: 'Vé Đứng', price: 1000000, total_quantity: 2000, type: TicketZoneType.STANDING, color_code: '#0000FF', svg_ref: 'zone_standing' },
          ];
        } else {
          ticketData = [
            { code: 'STD_A', name: 'Khán Đài A', price: 500000, total_quantity: 500 },
            { code: 'STD_B', name: 'Khán Đài B', price: 300000, total_quantity: 1000 },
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

        const minPrice = Math.min(...ticketData.map(t => t.price));
        await prisma.concert.update({
          where: { id: concert.id },
          data: { min_price: minPrice }
        });
      } else {
        console.log(`Event already exists: ${eventData.title}`);
      }
    }

    // 4. Staff và Device Configuration
    console.log('Checking online test staff configuration...');
    const staffEmail = 'staff_online@ticketbox.local';
    let staffUser = await prisma.user.findUnique({ where: { email: staffEmail } });
    
    const staffRole = await prisma.role.findUnique({ where: { code: ROLES.STAFF } });
    const targetConcert = await prisma.concert.findFirst({
      where: { title: 'Đen Vâu - Show Của Đen' }
    });

    if (staffRole && targetConcert) {
      if (!staffUser) {
        const passwordHash = await bcrypt.hash('password123', 10);
        staffUser = await prisma.user.create({
          data: {
            email: staffEmail,
            password_hash: passwordHash,
            full_name: 'Nhân Viên Kiểm Vé Online',
            phone: '0907654321',
            role_id: staffRole.id, 
            status: 'ACTIVE' as any, 
            avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop',
            concerts: {
              connect: { id: targetConcert.id }
            }
          },
        });
        console.log(`🚀 Created staff user for online testing: ${staffEmail}`);
      } else {
        console.log(`Staff user ${staffEmail} already exists.`);
      }

      // 5. Seed thiết bị mẫu
      const targetDeviceCode = 'atus-device';
      const existingDevice = await prisma.checkinDevice.findFirst({
        where: { device_code: targetDeviceCode, concert_id: targetConcert.id }
      });

      if (!existingDevice) {
        await prisma.checkinDevice.create({
          data: {
            device_code: targetDeviceCode,
            staff_id: staffUser.id,
            concert_id: targetConcert.id,
            name: 'Thiết bị Test Mobile',
            last_sync_at: new Date(),
          }
        });
        console.log(`📱 Seeded device code [${targetDeviceCode}] successfully!`);
      }

      // 🟢 6. ĐỒNG BỘ HOÀN HẢO: KẾT NỐI ĐƠN HÀNG VỚI CONCERT ĐÍCH
      console.log('🎟️ Đang sinh danh sách vé hợp lệ cho Show Của Đen...');
      
      const targetType = await prisma.ticketType.findFirst({
        where: { concert_id: targetConcert.id, code: 'GA' }
      });

      if (targetType) {
        const testTicketCodes = [
          'SOLARIS-VIP-001',
          'SOLARIS-VIP-002',
          'SOLARIS-GA-102',
          'SOLARIS-GA-555',
          'DENVAU-SHOW-999'
        ];

        const crypto = require('crypto');

        // 1. Lấy hoặc sinh một chỗ ngồi (Seat) kết nối trực tiếp với hạng vé GA
        let testSeat = await prisma.seat.findFirst();
        if (!testSeat) {
          testSeat = await prisma.seat.create({
            data: {
              seat_code: 'TEST-GA-01',
              status: 'AVAILABLE',
              ticket_type: {
                connect: { id: targetType.id }
              }
            } as any
          });
        }

        // 2. Lấy hoặc tự sinh một đơn hàng (Order) bao gồm liên kết user và concert
        let testOrder = await prisma.order.findFirst();
        if (!testOrder) {
          testOrder = await prisma.order.create({
            data: {
              total_amount: 0,
              status: 'PAID', 
              idempotency_key: crypto.randomUUID(),
              expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000),
              user: {
                connect: { id: staffUser.id }
              },
              // Thêm dòng này để thỏa mãn ràng buộc khóa ngoại của schema:
              concert: {
                connect: { id: targetConcert.id }
              }
            } as any
          });
        }

        // 3. Quét vòng lặp và đẩy trực tiếp 5 mã vé test vào cơ sở dữ liệu
        for (const code of testTicketCodes) {
          const existingTicket = await prisma.ticket.findFirst({
            where: {
              qr_token_hash: code,
              concert_id: targetConcert.id
            }
          });

          if (!existingTicket) {
            await prisma.ticket.create({
              data: {
                concert_id: targetConcert.id,
                ticket_type_id: targetType.id,
                qr_token_hash: code,
                status: 'VALID',
                order_id: testOrder.id,
                user_id: staffUser.id,
                seat_id: testSeat.id
              }
            });
          }
        }
        console.log(`✅ Đã đồng bộ thành công ${testTicketCodes.length} vé thật vào bảng Tickets thành công rực rỡ!`);
      }

    } else {
      console.warn('⚠️ Cannot process staff/device seeding: STAFF role or Show Của Đen not found.');
    }

    console.log('Seeding completed successfully!');
  } catch (error) {
    console.error('Error seeding events:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedEvents();