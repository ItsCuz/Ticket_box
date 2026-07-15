import { PrismaClient, UserStatus, EventCategory, ConcertStatus, TicketZoneType, SeatStatus, OrderStatus, OrderItemStatus, PaymentProvider, PaymentStatus, TicketStatus, AuditLogStatus } from '@prisma/client';
import { faker } from '@faker-js/faker';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing old data...');
  // Delete in reverse dependency order
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.checkinEvent.deleteMany();
  await prisma.checkinDevice.deleteMany();
  await prisma.vipGuest.deleteMany();
  await prisma.guestImportBatch.deleteMany();
  await prisma.artistDocument.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.seat.deleteMany();
  await prisma.ticketType.deleteMany();
  await prisma.userFavorite.deleteMany();
  await prisma.concertArtist.deleteMany();
  await prisma.artist.deleteMany();
  await prisma.concert.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();
  await prisma.role.deleteMany();

  console.log('Seeding Roles...');
  const adminRole = await prisma.role.create({
    data: {
      id: '00000000-0000-0000-0000-000000000001',
      code: 'ADMIN',
      name: 'System Admin',
      description: 'System Administrator with full access',
      is_system: true,
    },
  });

  const organizerRole = await prisma.role.create({
    data: {
      id: '00000000-0000-0000-0000-000000000002',
      code: 'ORGANIZER',
      name: 'Event Organizer',
      description: 'Can manage concerts and tickets',
      is_system: true,
    },
  });

  const customerRole = await prisma.role.create({
    data: {
      id: '00000000-0000-0000-0000-000000000003',
      code: 'CUSTOMER',
      name: 'Customer',
      description: 'Regular user who can buy tickets',
      is_system: true,
    },
  });

  const staffRole = await prisma.role.create({
    data: {
      id: '00000000-0000-0000-0000-000000000004',
      code: 'STAFF',
      name: 'Staff',
      description: 'Event staff for check-in',
      is_system: true,
    },
  });

  console.log('Seeding Users...');
  const passwordHash = await bcrypt.hash('Admin@123', 10);

  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@ticketbox.com',
      password_hash: passwordHash,
      full_name: 'Super Admin',
      phone: '0987654321',
      role_id: adminRole.id,
      status: UserStatus.ACTIVE,
    },
  });

  const organizers = [];
  const defaultOrganizer = await prisma.user.create({
    data: {
      email: 'organizer@ticketbox.com',
      password_hash: passwordHash,
      full_name: 'Test Organizer',
      phone: '0987654322',
      role_id: organizerRole.id,
      status: UserStatus.ACTIVE,
    },
  });
  organizers.push(defaultOrganizer);

  for (let i = 0; i < 4; i++) {
    const organizer = await prisma.user.create({
      data: {
        email: faker.internet.email(),
        password_hash: passwordHash,
        full_name: faker.person.fullName(),
        phone: faker.phone.number(),
        role_id: organizerRole.id,
        status: faker.helpers.arrayElement([UserStatus.ACTIVE, UserStatus.ACTIVE, UserStatus.DISABLED]),
        avatar_url: faker.image.avatar(),
      },
    });
    organizers.push(organizer);
  }

  const customers = [];
  const defaultCustomer = await prisma.user.create({
    data: {
      email: 'customer@ticketbox.com',
      password_hash: passwordHash,
      full_name: 'Test Customer',
      phone: '0987654323',
      role_id: customerRole.id,
      status: UserStatus.ACTIVE,
    },
  });
  customers.push(defaultCustomer);

  for (let i = 0; i < 49; i++) {
    const customer = await prisma.user.create({
      data: {
        email: faker.internet.email(),
        password_hash: passwordHash,
        full_name: faker.person.fullName(),
        phone: faker.phone.number(),
        role_id: customerRole.id,
        status: faker.helpers.arrayElement([UserStatus.ACTIVE, UserStatus.ACTIVE, UserStatus.ACTIVE, UserStatus.DISABLED]),
        avatar_url: faker.image.avatar(),
        created_at: faker.date.past({ years: 1 }),
      },
    });
    customers.push(customer);
  }

  const staffs = [];
  for (let i = 0; i < 5; i++) {
    const staff = await prisma.user.create({
      data: {
        email: `staff${i + 1}@ticketbox.com`,
        password_hash: passwordHash,
        full_name: faker.person.fullName() + ' (Staff)',
        phone: faker.phone.number(),
        role_id: staffRole.id,
        status: UserStatus.ACTIVE,
        avatar_url: faker.image.avatar(),
        created_at: faker.date.past({ years: 1 }),
      },
    });
    staffs.push(staff);
  }

  console.log('Seeding Artists...');
  const artists = [];
  for (let i = 0; i < 20; i++) {
    const artist = await prisma.artist.create({
      data: {
        name: faker.person.fullName(),
        role: faker.helpers.arrayElement(['Singer', 'Band', 'DJ', 'Comedian']),
        bio: faker.lorem.paragraphs(2),
        image_url: faker.image.urlLoremFlickr({ category: 'people' }),
      },
    });
    artists.push(artist);
  }

  console.log('Seeding Concerts...');
  const concerts = [];
  for (let i = 0; i < 20; i++) {
    const organizer = faker.helpers.arrayElement(organizers);
    const startsAt = faker.date.soon({ days: 60 });
    const endsAt = new Date(startsAt.getTime() + 3 * 60 * 60 * 1000);
    const salesStartsAt = faker.date.recent({ days: 30 });
    const salesEndsAt = new Date(startsAt.getTime() - 1 * 60 * 60 * 1000);
    
    // 🟢 THAY ĐỔI: Ép bản ghi đầu tiên nhận ID cố định chuyên để test luồng di động
    const isFirstTestConcert = i === 0;
    const fixedTestId = 'a112f6d4-d832-4cf1-8157-c80ca3fa5d1a';

    const concert = await prisma.concert.create({
      data: {
        id: isFirstTestConcert ? fixedTestId : uuidv4(), // Khóa cứng ID nếu là bản ghi đầu tiên
        organizer_id: organizer.id,
        title: faker.company.catchPhrase() + ' Live Concert',
        category: faker.helpers.arrayElement(Object.values(EventCategory)),
        artist_name: faker.person.fullName(),
        description: faker.lorem.paragraphs(3),
        artist_image_url: faker.image.urlLoremFlickr({ category: 'people' }),
        cover_image_url: faker.image.urlLoremFlickr({ category: 'concert' }),
        thumbnail_url: faker.image.urlLoremFlickr({ category: 'concert' }),
        venue_name: faker.company.name() + ' Arena',
        venue_address: faker.location.streetAddress(),
        city_code: faker.location.city(),
        starts_at: startsAt,
        ends_at: endsAt,
        sales_starts_at: salesStartsAt,
        sales_ends_at: salesEndsAt,
        seat_map_url: 'https://d34h0er4locxgn.cloudfront.net/events/sample-zone-map.svg',
        min_price: faker.number.int({ min: 100000, max: 500000 }),
        // 🟢 Ép concert test này luôn luôn PUBLISHED để bộ lọc quét thiết bị tìm thấy ngay
        status: isFirstTestConcert ? ConcertStatus.PUBLISHED : faker.helpers.arrayElement([ConcertStatus.PUBLISHED, ConcertStatus.DRAFT, ConcertStatus.FINISHED]),
        created_at: faker.date.past({ years: 1 }),
      },
    });

    const concertArtistsCount = faker.number.int({ min: 1, max: 3 });
    const selectedArtists = faker.helpers.arrayElements(artists, concertArtistsCount);
    for (const [index, artist] of selectedArtists.entries()) {
      await prisma.concertArtist.create({
        data: {
          concert_id: concert.id,
          artist_id: artist.id,
          is_headliner: index === 0,
        },
      });
    }

    const ticketTypesCount = faker.number.int({ min: 2, max: 4 });
    for (let j = 0; j < ticketTypesCount; j++) {
      const isSeating = faker.datatype.boolean();
      const totalQty = isSeating ? faker.number.int({ min: 50, max: 100 }) : faker.number.int({ min: 100, max: 200 });
      const price = faker.number.int({ min: 100000, max: 2000000 });
      
      const ticketType = await prisma.ticketType.create({
        data: {
          concert_id: concert.id,
          code: `TT-${j + 1}-${uuidv4().substring(0, 4)}`.toUpperCase(),
          name: faker.commerce.productName() + (isSeating ? ' Seat' : ' GA'),
          price: price,
          total_quantity: totalQty,
          type: isSeating ? TicketZoneType.SEATING : TicketZoneType.STANDING,
          color_code: faker.color.rgb(),
          svg_ref: isSeating ? 'zone_vip' : faker.helpers.arrayElement(['zone_standing', 'zone_ga']),
          detailed_map_url: isSeating ? 'https://d34h0er4locxgn.cloudfront.net/events/sample-detailed-map.svg' : null,
        },
      });

      const seatsData = [];
      for (let s = 1; s <= totalQty; s++) {
        let seatCode = isSeating ? `R${Math.ceil(s / 10)}-${s % 10 === 0 ? 10 : s % 10}` : `GA-${s}`;
        seatsData.push({
          ticket_type_id: ticketType.id,
          seat_code: seatCode,
          svg_ref: seatCode,
          status: SeatStatus.AVAILABLE,
        });
      }
      await prisma.seat.createMany({ data: seatsData });
    }

    concerts.push(concert);
  }

  console.log('Seeding Orders, Payments and Tickets...');
  for (let i = 0; i < 200; i++) {
    const customer = faker.helpers.arrayElement(customers);
    const concert = faker.helpers.arrayElement(concerts.filter(c => c.status !== ConcertStatus.DRAFT));
    
    const ticketTypes = await prisma.ticketType.findMany({ where: { concert_id: concert.id } });
    if (ticketTypes.length === 0) continue;

    const ticketType = faker.helpers.arrayElement(ticketTypes);
    const quantity = faker.number.int({ min: 1, max: 4 });
    const orderStatus = faker.helpers.arrayElement([OrderStatus.PAID, OrderStatus.PAID, OrderStatus.PENDING, OrderStatus.CANCELLED, OrderStatus.REFUNDED]);
    const createdAt = faker.date.between({ from: concert.created_at, to: new Date() });

    const availableSeats = await prisma.seat.findMany({
      where: { ticket_type_id: ticketType.id, status: SeatStatus.AVAILABLE },
      take: quantity,
    });
    
    if (availableSeats.length < quantity) continue; 

    const unitPrice = ticketType.price;
    const totalAmount = Number(unitPrice) * quantity;

    const order = await prisma.order.create({
      data: {
        user_id: customer.id,
        concert_id: concert.id,
        status: orderStatus,
        total_amount: totalAmount,
        idempotency_key: uuidv4(),
        expires_at: new Date(createdAt.getTime() + 15 * 60 * 1000), 
        paid_at: orderStatus === OrderStatus.PAID ? new Date(createdAt.getTime() + faker.number.int({ min: 1, max: 10 }) * 60000) : null,
        cancelled_at: orderStatus === OrderStatus.CANCELLED ? new Date(createdAt.getTime() + 16 * 60 * 1000) : null,
        created_at: createdAt,
      },
    });

    if (orderStatus === OrderStatus.PAID || orderStatus === OrderStatus.PENDING) {
      await prisma.payment.create({
        data: {
          order_id: order.id,
          provider: faker.helpers.arrayElement([PaymentProvider.VNPAY, PaymentProvider.MOMO]),
          provider_transaction_id: faker.string.alphanumeric(10),
          amount: totalAmount,
          status: orderStatus === OrderStatus.PAID ? PaymentStatus.SUCCEEDED : PaymentStatus.INITIATED,
          created_at: createdAt,
        }
      });
    }

    for (let j = 0; j < quantity; j++) {
      const seat = availableSeats[j];
      let seatStatus: SeatStatus = SeatStatus.AVAILABLE;
      if (orderStatus === OrderStatus.PENDING) seatStatus = SeatStatus.RESERVED;
      if (orderStatus === OrderStatus.PAID) seatStatus = SeatStatus.SOLD;
      
      await prisma.seat.update({
        where: { id: seat.id },
        data: { status: seatStatus }
      });

      let itemStatus: OrderItemStatus = OrderItemStatus.RESERVED;
      if (orderStatus === OrderStatus.PAID) itemStatus = OrderItemStatus.PAID;
      else if (orderStatus === OrderStatus.CANCELLED) itemStatus = OrderItemStatus.CANCELLED;
      else if (orderStatus === OrderStatus.REFUNDED) itemStatus = OrderItemStatus.REFUNDED;

      const orderItem = await prisma.orderItem.create({
        data: {
          order_id: order.id,
          ticket_type_id: ticketType.id,
          seat_id: seat.id,
          quantity: 1,
          unit_price: unitPrice,
          status: itemStatus,
          created_at: createdAt,
        }
      });

      if (orderStatus === OrderStatus.PAID) {
        await prisma.ticket.create({
          data: {
            order_id: order.id,
            order_item_id: orderItem.id,
            user_id: customer.id,
            concert_id: concert.id,
            ticket_type_id: ticketType.id,
            seat_id: seat.id,
            qr_token_hash: uuidv4(),
            status: TicketStatus.VALID,
            issued_at: new Date(createdAt.getTime() + faker.number.int({ min: 1, max: 10 }) * 60000),
            created_at: createdAt,
          }
        });
        
        await prisma.ticketType.update({
          where: { id: ticketType.id },
          data: { sold_quantity: { increment: 1 } }
        });
      } else if (orderStatus === OrderStatus.PENDING) {
        await prisma.ticketType.update({
          where: { id: ticketType.id },
          data: { reserved_quantity: { increment: 1 } }
        });
      }
    }
  }

  console.log('Seeding Audit Logs...');
  for (let i = 0; i < 100; i++) {
    const user = faker.helpers.arrayElement([...organizers, adminUser]);
    await prisma.auditLog.create({
      data: {
        user_id: user.id,
        action_code: faker.helpers.arrayElement(['USER_LOGIN', 'EVENT_CREATED', 'EVENT_UPDATED', 'TICKET_SCANNED', 'SETTINGS_UPDATED']),
        status: faker.helpers.arrayElement([AuditLogStatus.SUCCESS, AuditLogStatus.SUCCESS, AuditLogStatus.FAILED]),
        ip_address: faker.internet.ipv4(),
        user_agent: faker.internet.userAgent(),
        created_at: faker.date.recent({ days: 30 }),
      }
    });
  }
  // ======================== SEED CHECKIN DEVICES =======================
  console.log('Seeding Checkin Devices...');
  
  const assignedStaff = staffs[0];
  const assignedStaff2 = staffs[1];
  const targetConcertId = 'a112f6d4-d832-4cf1-8157-c80ca3fa5d1a'; // 🟢 Trỏ đúng vào ID cố định ở trên
  // 1. 🟢 Tìm Concert có trạng thái PUBLISHED đầu tiên trong Database
  const validConcert = await prisma.concert.findUnique({
    where: { id: targetConcertId }
  });

  if (assignedStaff && validConcert) {
    // 2. 🟢 Ép in ra ID thực tế để bạn sao chép cấu hình vào Mobile App
    console.log(`\n🔍 [DEBUG]`);
    console.log(`📌 ID CONCERT ĐANG SỬ DỤNG: ${validConcert.id}`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

    // 3. 🟢 Đăng ký/Cập nhật thiết bị soát vé vào đúng Concert này
    const checkinDevice = await prisma.checkinDevice.upsert({
      where: { device_code: 'b13c8674cc232d93' },
      update: {
        staff_id: assignedStaff.id,       
        concert_id: validConcert.id,
      },
      create: {
        device_code: 'b13c8674cc232d93',
        name: 'Thiết bị Staff 1', 
        staff_id: assignedStaff.id,       
        concert_id: validConcert.id,     
        created_at: new Date(),   
      },
    });
    console.log(`✅ Registered device '${checkinDevice.device_code}' successfully for Concert: "${validConcert.title}"`);

    // Thiết bị 2 cho staff2
    const checkinDevice2 = await prisma.checkinDevice.upsert({
      where: { device_code: '5a9a03ff19a6d81a' },
      update: {
        staff_id: assignedStaff2.id,       
        concert_id: validConcert.id,
      },
      create: {
        device_code: '5a9a03ff19a6d81a',
        name: 'Thiết bị Staff 2', 
        staff_id: assignedStaff2.id,       
        concert_id: validConcert.id,     
        created_at: new Date(),   
      },
    });
    console.log(`✅ Registered device '${checkinDevice2.device_code}' successfully for Concert: "${validConcert.title}"`);

    // 🟢 ĐOẠN BỔ SUNG: Tìm một vé có thật của concert này vừa được sinh ra ở trên
    const testTicket = await prisma.ticket.findFirst({
      where: { 
        concert_id: validConcert.id,
        status: TicketStatus.VALID 
      }
    });

    console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`🎫 MÃ VÉ HỢP LỆ ĐỂ BẠN TẠO QR CODE TEST:`);
    if (testTicket) {
      console.log(`👉 ${testTicket.qr_token_hash} 👈`);
    } else {
      console.log(`👉 SOLARIS-TEST-001 (Hãy tự tạo thủ công một bản ghi nếu trống) 👈`);
    }
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);
    // Kiểm tra xem sự kiện này đã có vé nào được sinh ra ở vòng lặp Order phía trên chưa
    const existingTickets = await prisma.ticket.findMany({
      where: { concert_id: validConcert.id }
    });

    // Nếu chưa có hoặc quá ít, ta chủ động tạo thêm 2 vé cố định để test quét mã
    if (existingTickets.length === 0) {
      console.log('🎫 Sinh thêm vé mẫu để phục vụ test quét QR code...');
      
      // Tìm một TicketType và Seat có sẵn của concert này để gán khóa ngoại
      const availableType = await prisma.ticketType.findFirst({ where: { concert_id: validConcert.id } });
      const availableSeat = await prisma.seat.findFirst({ where: { ticket_type_id: availableType?.id } });

      if (availableType && availableSeat) {
        await prisma.ticket.createMany({
          data: [
            {
              id: uuidv4(),
              order_id: uuidv4(), // Giả lập id đơn hàng
              order_item_id: uuidv4(),
              user_id: customers[0].id,
              concert_id: validConcert.id,
              ticket_type_id: availableType.id,
              seat_id: availableSeat.id,
              qr_token_hash: 'SOLARIS-TEST-001', // 🟢 Mã QR test số 1
              status: TicketStatus.VALID,
              issued_at: new Date(),
              created_at: new Date(),
            },
            {
              id: uuidv4(),
              order_id: uuidv4(),
              order_item_id: uuidv4(),
              user_id: customers[1].id,
              concert_id: validConcert.id,
              ticket_type_id: availableType.id,
              seat_id: availableSeat.id,
              qr_token_hash: 'SOLARIS-TEST-002', // 🟢 Mã QR test số 2
              status: TicketStatus.VALID,
              issued_at: new Date(),
              created_at: new Date(),
            }
          ],
          skipDuplicates: true
        });
        console.log('✅ Đã tạo thành công mã vé test: "SOLARIS-TEST-001" và "SOLARIS-TEST-002"');
      }
    } else {
      // Nếu đã có vé sinh tự động từ vòng lặp trước, in ra mã QR đầu tiên để bạn quét test
      console.log(`✅ Sự kiện đã có sẵn ${existingTickets.length} vé. Bạn có thể dùng mã QR này để quét: "${existingTickets[0].qr_token_hash}"`);
    }

  } else {
    console.warn('⚠️ Warning: Không tìm thấy bất kỳ Concert nào có trạng thái PUBLISHED trong Database để liên kết thiết bị!');
  }
  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
