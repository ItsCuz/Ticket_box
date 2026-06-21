import Image from 'next/image';
import Link from 'next/link';
import { EventDetailsData } from '@/lib/api/events';
import { Calendar, MapPin, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface TrendingHeroProps {
  concert: EventDetailsData;
}

export function TrendingHero({ concert }: TrendingHeroProps) {
  return (
    <div className="relative w-full h-[70vh] min-h-[600px] flex items-end justify-center overflow-hidden bg-black group">
      {/* Background Image with Parallax & Gradient Overlay */}
      <div className="absolute inset-0 w-full h-full">
        <Image
          src={
            concert.coverImageUrl ||
            concert.imageUrl ||
            'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1600&h=900&fit=crop'
          }
          alt={concert.title}
          fill
          className="object-cover transform transition-transform duration-1000 group-hover:scale-105"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#121212] via-[#121212]/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#121212]/80 via-transparent to-transparent" />
      </div>

      {/* Content Container */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 lg:pb-24 flex flex-col items-start gap-6">
        <Badge className="bg-primary/20 text-primary border border-primary/50 backdrop-blur-md px-4 py-1.5 text-sm uppercase tracking-wider font-semibold shadow-[0_0_15px_rgba(var(--primary),0.5)]">
          🔥 Trending Now
        </Badge>

        <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold text-white leading-tight drop-shadow-2xl max-w-4xl">
          {concert.title}
        </h1>

        {/* Glassmorphism Info Cards */}
        <div className="flex flex-wrap items-center gap-4 mt-2">
          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-full px-5 py-2.5 shadow-xl">
            <Calendar className="w-5 h-5 text-primary" />
            <span className="text-white font-medium">
              {concert.date} • {concert.time}
            </span>
          </div>
          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-full px-5 py-2.5 shadow-xl">
            <MapPin className="w-5 h-5 text-primary" />
            <span className="text-white font-medium">{concert.venueName}</span>
          </div>
          {concert.minPrice > 0 && (
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-full px-5 py-2.5 shadow-xl">
              <Tag className="w-5 h-5 text-primary" />
              <span className="text-white font-medium">
                From {concert.minPrice.toLocaleString('vi-VN')}đ
              </span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="mt-8">
          <Link href={`/concerts/${concert.id}`}>
            <Button
              size="lg"
              className="h-14 px-10 text-lg font-bold rounded-full shadow-[0_0_30px_rgba(var(--primary),0.6)] hover:shadow-[0_0_45px_rgba(var(--primary),0.8)] transition-all duration-300 hover:-translate-y-1"
            >
              Get Tickets
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
