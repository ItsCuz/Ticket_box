'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { EventCard } from '@/components/features/events/event-card';
import { FeaturedCarousel } from '@/components/features/events/featured-carousel';
import { EventData } from '@/components/features/search/event-list-item';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { getEvents } from '@/lib/api/events';

const GENRES = [
  'Tất cả',
  'Pop',
  'Rock',
  'Indie',
  'Rap/Hip-hop',
  'EDM',
  'Acoustic',
];

export default function ConcertsPage() {
  const [activeGenre, setActiveGenre] = React.useState('Tất cả');
  const [concerts, setConcerts] = React.useState<EventData[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const loadEvents = async () => {
      try {
        const response = await getEvents({ category: 'CONCERT' });
        setConcerts(response.data);
      } catch (err) {
        console.error('Failed to load concerts', err);
      } finally {
        setLoading(false);
      }
    };
    loadEvents();
  }, []);

  // Tạm thời bỏ qua filter theo genre vì backend chưa hỗ trợ trường genre
  const filteredConcerts = concerts;

  // Trending (random subset for demo)
  const trendingConcerts = concerts.slice(0, 5); // Take 5 for carousel

  return (
    <div className="bg-background min-h-screen pb-20">
      {/* Hero Banner */}
      <section className="relative h-[70vh] min-h-[500px] w-full bg-[#0C0A20] overflow-hidden">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=1600&auto=format&fit=crop"
            alt="Concert Hero"
            className="w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0C0A20]/90 to-transparent" />
        </div>

        <div className="relative container mx-auto px-4 h-full flex flex-col justify-center max-w-7xl">
          <div className="max-w-2xl space-y-6">
            <span className="inline-block py-1 px-3 rounded-full bg-primary/20 text-primary border border-primary/50 text-sm font-medium tracking-wider uppercase">
              Sự kiện Đỉnh cao
            </span>
            <h1 className="text-5xl md:text-7xl font-extrabold text-white tracking-tight leading-tight">
              Bùng nổ cảm xúc <br /> cùng âm nhạc
            </h1>
            <p className="text-lg md:text-xl text-[#A1A1AA] max-w-lg">
              Săn vé những buổi hòa nhạc hot nhất năm nay. Cháy hết mình cùng
              thần tượng ngay hôm nay!
            </p>
            <div className="pt-4 flex flex-wrap gap-4">
              <Button
                size="lg"
                className="text-base px-8 font-bold h-14 bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/25"
              >
                Xem vé ngay
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="text-base px-8 font-bold h-14 bg-transparent border-white/20 text-white hover:bg-white/10"
              >
                Tìm hiểu thêm
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Trending Carousel */}
      <section className="py-16 bg-gradient-to-b from-background to-[#0C0A20]/30">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold text-white mb-2">
                Đang Thịnh Hành
              </h2>
              <p className="text-[#A1A1AA]">
                Các sự kiện đang được săn đón nhiều nhất
              </p>
            </div>
            <Link
              href="/search?category=Âm nhạc"
              className="hidden sm:flex items-center text-primary hover:text-primary/80 transition-colors font-medium"
            >
              Xem tất cả <ChevronRight className="w-4 h-4 ml-1" />
            </Link>
          </div>

          <FeaturedCarousel events={trendingConcerts} />
        </div>
      </section>

      {/* All Concerts Grid */}
      <section className="py-16 container mx-auto px-4 max-w-7xl">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Khám Phá Concerts
          </h2>

          {/* Genre Filters */}
          <div className="flex flex-wrap justify-center gap-3 max-w-3xl mx-auto">
            {GENRES.map((genre) => (
              <button
                key={genre}
                onClick={() => setActiveGenre(genre)}
                className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 ${
                  activeGenre === genre
                    ? 'bg-primary text-white shadow-lg shadow-primary/30 scale-105'
                    : 'bg-[#1A1633] text-[#A1A1AA] hover:bg-[#2A254D] hover:text-white border border-[#2A254D]'
                }`}
              >
                {genre}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="py-20 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-[#A1A1AA]">Đang tải sự kiện...</p>
          </div>
        ) : filteredConcerts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredConcerts.map((event) => (
              <div key={event.id} className="h-full">
                <EventCard event={event} />
              </div>
            ))}
          </div>
        ) : (
          <div className="py-20 text-center border border-dashed border-[#2A254D] rounded-2xl bg-[#0C0A20]/30">
            <h3 className="text-xl text-white font-medium mb-2">
              Không tìm thấy sự kiện nào
            </h3>
            <p className="text-[#A1A1AA]">
              Hiện chưa có sự kiện âm nhạc nào trên hệ thống!
            </p>
          </div>
        )}

        <div className="mt-12 text-center">
          <Button
            variant="outline"
            className="border-[#2A254D] text-white hover:bg-[#2A254D] px-8 h-12"
          >
            Tải thêm sự kiện
          </Button>
        </div>
      </section>
    </div>
  );
}
