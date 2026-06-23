import React from 'react';
import { TrendingUp, Ticket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EventDetailsData } from '@/lib/api/events';
import Link from 'next/link';

interface HeroBannerProps {
  concert?: EventDetailsData;
}

export function HeroBanner({ concert }: HeroBannerProps) {
  if (!concert) {
    return (
      <section className="relative w-full min-h-[600px] md:min-h-[85vh] py-20 flex items-center bg-black">
        <div className="container mx-auto px-4 text-center">
          <p className="text-white text-xl">Loading trending concert...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="relative w-full min-h-[600px] md:min-h-[85vh] py-20 flex items-center">
      {/* Background Image */}
      <div
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url('${concert.coverImageUrl || 'https://images.unsplash.com/photo-1540039155732-6871683dfcc3?q=80&w=2940&auto=format&fit=crop'}')`,
        }}
      >
        {/* Overlays for dark mode blending */}
        <div className="absolute inset-0 bg-black/40"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent w-3/4"></div>
      </div>

      {/* Content Container */}
      <div className="container relative z-10 mx-auto px-4 md:px-8 mt-20">
        <div className="max-w-2xl">
          {/* Trending Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/5 backdrop-blur-md mb-6">
            <TrendingUp className="h-4 w-4 text-[#D946EF]" />
            <span className="text-sm font-medium text-white/90">
              Trending Now
            </span>
          </div>

          {/* Title */}
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold text-white tracking-tight leading-[1.1] mb-6 drop-shadow-lg line-clamp-3">
            {concert.title}
          </h1>

          {/* Description */}
          <div className="mb-10 max-w-xl">
            <p className="text-lg md:text-xl text-[#A1A1AA] leading-relaxed line-clamp-4">
              {concert.description ||
                'Witness the most explosive musical event of the year live.'}
            </p>
            {concert.minPrice > 0 && (
              <p className="mt-2 text-lg md:text-xl text-white font-semibold">
                Tickets from {concert.minPrice.toLocaleString('vi-VN')}đ
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <Link href={`/concerts/${concert.id}`} className="w-full sm:w-auto">
              <Button
                size="lg"
                className="w-full bg-[#D946EF] hover:bg-[#C026D3] text-white px-8 h-14 text-base font-semibold"
              >
                Buy Tickets
                <Ticket className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Button
              size="lg"
              variant="outline"
              className="w-full sm:w-auto border-white/20 bg-black/40 backdrop-blur-md text-white hover:bg-white/10 px-8 h-14 text-base font-semibold"
            >
              View Lineup
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
