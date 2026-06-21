import React from 'react';
import { TrendingUp, Ticket } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function HeroBanner() {
  return (
    <section className="relative w-full h-[85vh] min-h-[600px] flex items-center">
      {/* Background Image */}
      <div
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1540039155732-6871683dfcc3?q=80&w=2940&auto=format&fit=crop')",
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
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold text-white tracking-tight leading-[1.1] mb-6">
            Anh Trai Say Hi: <br />
            The Grand Finale
          </h1>

          {/* Description */}
          <p className="text-lg md:text-xl text-[#A1A1AA] mb-10 leading-relaxed max-w-xl">
            Witness the most explosive musical competition of the year live.
            Join the top artists for a night of unforgettable performances and
            spectacular visuals.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <Button
              size="lg"
              className="w-full sm:w-auto bg-[#D946EF] hover:bg-[#C026D3] text-white px-8 h-14 text-base font-semibold"
            >
              Buy Tickets
              <Ticket className="ml-2 h-5 w-5" />
            </Button>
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
