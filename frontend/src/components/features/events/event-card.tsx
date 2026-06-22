import React from 'react';
import { CalendarIcon, MapPinIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { EventData } from '../search/event-list-item'; // Reusing the interface
import { FavoriteButton } from '@/components/ui/favorite-button';

export function EventCard({
  event,
  onFavoriteToggle,
}: {
  event: EventData;
  onFavoriteToggle?: (newStatus: boolean) => void;
}) {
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

  const getEventPath = (category: string) => {
    switch (category?.toUpperCase()) {
      case 'CONCERT':
        return '/concerts';
      case 'SPORTS':
        return '/sports';
      case 'THEATER':
        return '/theaters';
      case 'FESTIVAL':
        return '/festivals';
      default:
        return '/concerts'; // Fallback
    }
  };

  const href = `${getEventPath(event.category)}/${event.id}`;

  return (
    <div className="relative flex flex-col h-full rounded-2xl bg-[#0C0A20]/80 overflow-hidden border border-[#2A254D] hover:border-primary/60 transition-all duration-300 hover:-translate-y-1 shadow-lg hover:shadow-primary/20 group">
      <Link
        href={href}
        className="absolute inset-0 z-0"
        aria-label={`Xem chi tiết ${event.title}`}
      />

      {/* Image Section */}
      <div className="relative h-56 w-full overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={event.imageUrl}
          alt={event.title}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0C0A20] to-transparent opacity-80" />

        <div className="absolute top-3 left-3 flex gap-2 z-10">
          <Badge className={getStatusColor(event.status)} variant="secondary">
            {event.status}
          </Badge>
        </div>
        <div className="absolute top-3 right-3 flex flex-col items-end gap-2 z-10">
          <Badge className="bg-black/60 backdrop-blur-md text-white hover:bg-black/80 border-none">
            {event.category}
          </Badge>
          <FavoriteButton concertId={event.id} onToggle={onFavoriteToggle} />
        </div>
      </div>

      {/* Content Section */}
      <div className="flex flex-col flex-1 p-5 pt-4">
        <h3 className="text-lg font-bold text-white line-clamp-2 mb-3 group-hover:text-primary transition-colors">
          {event.title}
        </h3>

        <div className="space-y-2 mt-auto">
          <div className="flex items-center text-sm text-[#A1A1AA]">
            <CalendarIcon className="w-4 h-4 mr-2 text-primary/70 shrink-0" />
            <span className="truncate">{event.date}</span>
          </div>
          <div className="flex items-center text-sm text-[#A1A1AA]">
            <MapPinIcon className="w-4 h-4 mr-2 text-primary/70 shrink-0" />
            <span className="truncate">{event.location}</span>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-[#2A254D] flex items-center justify-between">
          <span className="text-xs text-[#A1A1AA]">Giá từ</span>
          <span className="text-base font-bold text-primary">
            {event.minPrice.toLocaleString()} đ
          </span>
        </div>
      </div>
    </div>
  );
}
