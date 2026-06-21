import React from 'react';
import { CalendarIcon, MapPinIcon, TicketIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import Link from 'next/link';

export interface EventData {
  id: string;
  title: string;
  date: string;
  location: string;
  minPrice: number;
  imageUrl: string;
  status: 'Sắp mở bán' | 'Đang mở bán' | 'Hết vé';
  category: string;
}

export function EventListItem({ event }: { event: EventData }) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Đang mở bán':
        return 'bg-green-500/10 text-green-500 hover:bg-green-500/20';
      case 'Sắp mở bán':
        return 'bg-blue-500/10 text-blue-500 hover:bg-blue-500/20';
      case 'Hết vé':
        return 'bg-red-500/10 text-red-500 hover:bg-red-500/20';
      default:
        return 'bg-gray-500/10 text-gray-500';
    }
  };

  return (
    <div className="flex flex-col md:flex-row gap-6 p-4 rounded-xl bg-[#0C0A20]/60 hover:bg-[#0C0A20] transition-colors border border-[#2A254D] hover:border-primary/50 group">
      {/* Image */}
      <div className="relative w-full md:w-64 h-40 rounded-lg overflow-hidden shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={event.imageUrl}
          alt={event.title}
          className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-2 left-2 flex gap-2">
          <Badge className={getStatusColor(event.status)} variant="secondary">
            {event.status}
          </Badge>
          <Badge className="bg-[#1A1633]/80 text-white hover:bg-[#1A1633]">
            {event.category}
          </Badge>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 justify-between py-1">
        <div className="space-y-2">
          <h3 className="text-xl font-bold text-white line-clamp-2 group-hover:text-primary transition-colors">
            {event.title}
          </h3>

          <div className="space-y-1.5 text-sm text-[#A1A1AA]">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-primary/70" />
              <span>{event.date}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPinIcon className="w-4 h-4 text-primary/70" />
              <span>{event.location}</span>
            </div>
            <div className="flex items-center gap-2">
              <TicketIcon className="w-4 h-4 text-primary/70" />
              <span>Từ {event.minPrice.toLocaleString()} VNĐ</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end justify-end w-full sm:w-1/4 border-t sm:border-t-0 sm:border-l border-[#2A254D] pt-4 sm:pt-0 pl-0 sm:pl-4 mt-4 sm:mt-0">
          <span className="text-xs text-[#A1A1AA] mb-1">Giá từ</span>
          <span className="text-lg font-bold text-primary mb-3">
            {event.minPrice.toLocaleString()} đ
          </span>
          <Link
            href={`/events/${event.id}`}
            className={cn(
              buttonVariants({ size: 'default' }),
              'w-full sm:w-auto font-semibold shadow-lg shadow-primary/20',
            )}
          >
            Mua Vé
          </Link>
        </div>
      </div>
    </div>
  );
}
