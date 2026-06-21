'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { EventCard } from '@/components/features/events/event-card';
import { FeaturedCarousel } from '@/components/features/events/featured-carousel';
import { EventData } from '@/components/features/search/event-list-item';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

const GENRES = [
  'Tất cả',
  'Pop',
  'Rock',
  'Indie',
  'Rap/Hip-hop',
  'EDM',
  'Acoustic',
];

const MOCK_CONCERTS: EventData[] = [
  {
    id: 'c1',
    title: 'The Eras Tour - Taylor Swift Experience',
    date: '15/08/2026 19:00',
    location: 'Sân vận động Mỹ Đình, Hà Nội',
    minPrice: 1500000,
    imageUrl:
      'https://images.unsplash.com/photo-1540039155732-6761b54f6c4d?q=80&w=800&auto=format&fit=crop',
    status: 'Đang mở bán',
    category: 'Pop',
  },
  {
    id: 'c2',
    title: 'Rock Xuyên Việt 2026',
    date: '20/09/2026 18:00',
    location: 'Sân vận động Hoa Lư, TP.HCM',
    minPrice: 500000,
    imageUrl:
      'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=800&auto=format&fit=crop',
    status: 'Đang mở bán',
    category: 'Rock',
  },
  {
    id: 'c3',
    title: 'Đêm Nhạc Acoustic: Chuyện Của Mùa Đông',
    date: '05/11/2026 20:00',
    location: 'Nhà hát lớn, Hà Nội',
    minPrice: 800000,
    imageUrl:
      'https://images.unsplash.com/photo-1485145782098-4f5fd605a66b?q=80&w=800&auto=format&fit=crop',
    status: 'Sắp mở bán',
    category: 'Acoustic',
  },
  {
    id: 'c4',
    title: 'Ravolution Music Festival - EDM Nite',
    date: '31/12/2026 16:00',
    location: 'Khu công nghệ cao, TP.HCM',
    minPrice: 1200000,
    imageUrl:
      'https://images.unsplash.com/photo-1470229722913-7c090be5f56b?q=80&w=800&auto=format&fit=crop',
    status: 'Sắp mở bán',
    category: 'EDM',
  },
  {
    id: 'c5',
    title: 'Indie Show: Những Kẻ Mộng Mơ',
    date: '12/10/2026 19:30',
    location: 'Cung Văn hóa Hữu nghị Việt Xô',
    minPrice: 350000,
    imageUrl:
      'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?q=80&w=800&auto=format&fit=crop',
    status: 'Đang mở bán',
    category: 'Indie',
  },
  {
    id: 'c6',
    title: 'Rap Việt All-Star Concert 2026',
    date: '25/07/2026 20:00',
    location: 'SECC, Quận 7, TP.HCM',
    minPrice: 900000,
    imageUrl:
      'https://images.unsplash.com/photo-1493225457124-a1a2a44bb447?q=80&w=800&auto=format&fit=crop',
    status: 'Hết vé',
    category: 'Rap/Hip-hop',
  },
];

export default function ConcertsPage() {
  const [activeGenre, setActiveGenre] = useState('Tất cả');

  const filteredConcerts =
    activeGenre === 'Tất cả'
      ? MOCK_CONCERTS
      : MOCK_CONCERTS.filter((c) => c.category === activeGenre);

  // Trending (random subset for demo)
  const trendingConcerts = MOCK_CONCERTS.slice(0, 5); // Take 5 for carousel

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
        {filteredConcerts.length > 0 ? (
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
              Thử chọn một thể loại âm nhạc khác nhé!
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
