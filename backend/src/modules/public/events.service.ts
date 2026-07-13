import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { ConcertStatus, EventCategory, TicketZoneType } from '@prisma/client';

export interface GetEventsQuery {
  q?: string;
  category?: string | string[];
  location?: string;
  status?: string | string[];
  minPrice?: string;
  maxPrice?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: string;
  limit: number;
  page: number;
}

@Injectable()
export class EventsService {
  constructor(private prisma: PrismaService) {}

  async getEvents(query: GetEventsQuery) {
    const {
      limit = 10,
      page = 1,
      q,
      category,
      location,
      status,
      minPrice,
      maxPrice,
      dateFrom,
      dateTo,
      sort,
    } = query;
    const skip = (page - 1) * limit;

    const whereClause: any = {
      status: ConcertStatus.PUBLISHED,
    };

    if (q) {
      whereClause.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { artist_name: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (location && location !== 'all') {
      whereClause.city_code = location;
    }

    if (category) {
      const categories = Array.isArray(category) ? category : [category];
      const categoryMap: any = {
        'Âm nhạc': EventCategory.CONCERT,
        'Thể thao': EventCategory.SPORTS,
        'Sân khấu': EventCategory.THEATER,
        'Hội thảo': EventCategory.FESTIVAL,
        'Khóa học': EventCategory.FESTIVAL,
        'Triển lãm': EventCategory.FESTIVAL,
      };

      const enumCategories = categories
        .map((c) => {
          // If it's already an enum value, use it directly
          if (Object.values(EventCategory).includes(c as EventCategory)) {
            return c as EventCategory;
          }
          // Otherwise, try to map from Vietnamese name
          return categoryMap[c];
        })
        .filter(Boolean);

      if (enumCategories.length > 0) {
        whereClause.category = { in: enumCategories };
      }
    }

    if (minPrice || maxPrice) {
      whereClause.min_price = {};
      if (minPrice) whereClause.min_price.gte = Number(minPrice);
      if (maxPrice) whereClause.min_price.lte = Number(maxPrice);
    }

    if (dateFrom || dateTo) {
      whereClause.starts_at = {};
      if (dateFrom) whereClause.starts_at.gte = new Date(dateFrom);
      if (dateTo) whereClause.starts_at.lte = new Date(dateTo);
    }

    const now = new Date();
    if (status) {
      const statuses = Array.isArray(status) ? status : [status];
      const statusConditions = [];
      if (statuses.includes('Sắp mở bán')) {
        statusConditions.push({ sales_starts_at: { gt: now } });
      }
      if (statuses.includes('Đang mở bán')) {
        statusConditions.push({
          sales_starts_at: { lte: now },
          sales_ends_at: { gt: now },
        });
      }
      if (statusConditions.length > 0) {
        if (whereClause.OR) {
          whereClause.AND = [{ OR: statusConditions }];
        } else {
          whereClause.OR = statusConditions;
        }
      }
    }

    let orderByClause: any = { starts_at: 'asc' };
    switch (sort) {
      case 'newest':
        orderByClause = { created_at: 'desc' };
        break;
      case 'upcoming':
        orderByClause = { starts_at: 'asc' };
        break;
      case 'price-asc':
        orderByClause = { min_price: 'asc' };
        break;
      case 'price-desc':
        orderByClause = { min_price: 'desc' };
        break;
      case 'trending':
        orderByClause = { starts_at: 'asc' }; // Optional: we can sort by views or sales_quantity if we had it
        break;
    }

    const total = await this.prisma.concert.count({ where: whereClause });

    const events = await this.prisma.concert.findMany({
      where: whereClause,
      take: limit,
      skip,
      include: {
        ticket_types: {
          select: {
            price: true,
          },
        },
      },
      orderBy: orderByClause,
    });

    // Format to match frontend EventData interface
    const formattedEvents = events.map((event: any) => {
      // Find minimum price
      const prices = event.ticket_types.map((t: any) => Number(t.price));
      const minPrice = prices.length > 0 ? Math.min(...prices) : 0;

      // Determine status string
      const now = new Date();
      let statusStr = 'Sắp mở bán';
      if (now >= event.sales_starts_at && now <= event.sales_ends_at) {
        statusStr = 'Đang mở bán';
      } else if (now > event.sales_ends_at) {
        statusStr = 'Hết vé';
      }

      // Format date
      const dateStr = `${event.starts_at.toLocaleDateString('vi-VN')} ${event.starts_at.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;

      return {
        id: event.id,
        title: event.title,
        date: dateStr,
        location: event.venue_name,
        minPrice: event.min_price ? Number(event.min_price) : minPrice,
        imageUrl: event.thumbnail_url || event.cover_image_url || '',
        status: statusStr,
        category: event.category,
      };
    });

    return {
      data: formattedEvents,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getTrendingConcert() {
    const event = await this.prisma.concert.findFirst({
      where: {
        status: ConcertStatus.PUBLISHED,
        starts_at: {
          gt: new Date(),
        },
      },
      orderBy: {
        starts_at: 'asc',
      },
      include: {
        ticket_types: {
          select: {
            price: true,
          },
        },
        concert_artists: {
          include: {
            artist: true,
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundException('No trending concerts found');
    }

    // min price
    const prices = event.ticket_types.map((t: any) => Number(t.price));
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;

    const dateStr = event.starts_at.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const timeStr = event.starts_at.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    return {
      id: event.id,
      title: event.title,
      description: event.description || '',
      date: dateStr,
      time: timeStr,
      venueName: event.venue_name,
      venueAddress: event.venue_address || '',
      coverImageUrl: event.cover_image_url || '',
      minPrice,
      category: event.category,
      artists: event.concert_artists.map((ca) => ca.artist.name),
      seatMapUrl: event.seat_map_url || null,
    };
  }

  async getEventDetails(id: string) {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        id,
      )
    ) {
      throw new NotFoundException('Event not found');
    }

    const event = await this.prisma.concert.findUnique({
      where: { id },
      include: {
        ticket_types: true,
        concert_artists: {
          include: {
            artist: true,
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    // min price
    const prices = event.ticket_types.map((t: any) => Number(t.price));
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;

    // ticketStatus
    let totalQty = 0;
    let soldQty = 0;
    event.ticket_types.forEach((t: any) => {
      totalQty += t.total_quantity;
      soldQty += t.sold_quantity;
    });

    let ticketStatus = 'AVAILABLE';
    if (totalQty > 0) {
      if (soldQty >= totalQty) ticketStatus = 'SOLD_OUT';
      else if (soldQty / totalQty >= 0.8) ticketStatus = 'FAST_SELLING';
    }

    const dateStr = event.starts_at.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const timeStr = event.starts_at.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    const artists = event.concert_artists.map((ca: any) => ({
      name: ca.artist.name,
      role: ca.artist.role,
      image: ca.artist.image_url,
      bio: ca.artist.bio,
      isHeadliner: ca.is_headliner,
    }));

    return {
      id: event.id,
      title: event.title,
      description: event.description || '',
      date: dateStr,
      time: timeStr,
      venueName: event.venue_name,
      venueAddress: event.venue_address || '',
      googleMapUrl: event.google_map_url || '',
      coverImageUrl: event.cover_image_url || '',
      ticketStatus,
      minPrice,
      artists,
      features: ['Live TV Recording', '4K Immersive Sound', 'Merch Available'],
      seatMapUrl: event.seat_map_url || null,
    };
  }

  async getEventZones(eventId: string) {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        eventId,
      )
    ) {
      throw new NotFoundException('Event not found');
    }

    const event = await this.prisma.concert.findUnique({
      where: { id: eventId },
    });
    if (!event) throw new NotFoundException('Event not found');

    const ticketTypes = await this.prisma.ticketType.findMany({
      where: { concert_id: eventId },
      orderBy: { price: 'desc' },
    });

    return ticketTypes.map((t: any) => ({
      id: t.id,
      code: t.code,
      name: t.name,
      price: Number(t.price),
      type: t.type, // SEATING | STANDING
      colorCode: t.color_code,
      svgRef: t.svg_ref,
      detailedMapUrl: t.detailed_map_url,
      totalQuantity: t.total_quantity,
      soldQuantity: t.sold_quantity,
      reservedQuantity: t.reserved_quantity,
      maxPerUser: t.max_per_user,
    }));
  }

  async getZoneSeats(eventId: string, zoneId: string) {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        eventId,
      )
    ) {
      throw new NotFoundException('Event not found');
    }
    // Check if event and zone exist
    const ticketType = await this.prisma.ticketType.findFirst({
      where: { id: zoneId, concert_id: eventId },
    });

    if (!ticketType) {
      throw new NotFoundException('Zone not found for this event');
    }

    if (ticketType.type === TicketZoneType.STANDING) {
      await this.ensureStandingVirtualSeats(
        ticketType.id,
        ticketType.total_quantity,
      );
    }

    const seats = await this.prisma.seat.findMany({
      where: { ticket_type_id: zoneId },
      orderBy: [{ seat_code: 'asc' }],
    });

    return seats.map((s: any) => ({
      id: s.id,
      zoneId: s.ticket_type_id,
      seatCode: s.seat_code,
      svgRef: s.svg_ref,
      status: s.status, // AVAILABLE, RESERVED, SOLD, BLOCKED
      // Optional: row and number can be parsed from seatCode if needed,
      // but UI mainly relies on svgRef to bind to the SVG
    }));
  }

  private async ensureStandingVirtualSeats(
    ticketTypeId: string,
    totalQuantity: number,
  ) {
    const currentCount = await this.prisma.seat.count({
      where: { ticket_type_id: ticketTypeId },
    });

    if (currentCount >= totalQuantity) return;

    const missingCount = totalQuantity - currentCount;
    const batchSize = 1000;

    for (let offset = 0; offset < missingCount; offset += batchSize) {
      const size = Math.min(batchSize, missingCount - offset);
      await this.prisma.seat.createMany({
        data: Array.from({ length: size }, (_, index) => {
          const sequence = currentCount + offset + index + 1;
          return {
            ticket_type_id: ticketTypeId,
            seat_code: `STANDING-${sequence}`,
          };
        }),
        skipDuplicates: true,
      });
    }
  }
}
