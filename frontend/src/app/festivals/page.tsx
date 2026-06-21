'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { EventCard } from '@/components/features/events/event-card';
import { FeaturedCarousel } from '@/components/features/events/featured-carousel';
import { EventData } from '@/components/features/search/event-list-item';
import Link from 'next/link';
import { ChevronRight, Sparkles, Map, Music, Tent } from 'lucide-react';

const CATEGORIES = [
  'Tất cả',
  'EDM / Rave',
  'Indie / Camping',
  'Văn hóa',
  'Ẩm thực & Âm nhạc',
];

const MOCK_FESTIVALS: EventData[] = [
  {
    id: 'f1',
    title: 'Tomorrowland Asia 2026',
    date: '15/07 - 17/07/2026',
    location: 'Khu du lịch sinh thái, Bangkok',
    minPrice: 4500000,
    imageUrl:
      'https://images.unsplash.com/photo-1470229722913-7c090be5f56b?q=80&w=800&auto=format&fit=crop',
    status: 'Đang mở bán',
    category: 'EDM / Rave',
  },
  {
    id: 'f2',
    title: 'Hội An Lantern & Music Festival',
    date: '10/08 - 12/08/2026',
    location: 'Phố cổ Hội An, Quảng Nam',
    minPrice: 800000,
    imageUrl:
      'https://images.unsplash.com/photo-1533174000243-ea84c9b0e277?q=80&w=800&auto=format&fit=crop',
    status: 'Đang mở bán',
    category: 'Văn hóa',
  },
  {
    id: 'f3',
    title: 'Măng Đen Camping & Indie Fest',
    date: '02/09 - 04/09/2026',
    location: 'Thị trấn Măng Đen, Kon Tum',
    minPrice: 1200000,
    imageUrl:
      'https://images.unsplash.com/photo-1523987355523-c7b5b0dd90a7?q=80&w=800&auto=format&fit=crop',
    status: 'Sắp mở bán',
    category: 'Indie / Camping',
  },
  {
    id: 'f4',
    title: 'Saigon Beer & BBQ Festival',
    date: '20/10 - 22/10/2026',
    location: 'Khu đô thị Sala, TP.HCM',
    minPrice: 350000,
    imageUrl:
      'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=800&auto=format&fit=crop',
    status: 'Sắp mở bán',
    category: 'Ẩm thực & Âm nhạc',
  },
  {
    id: 'f5',
    title: 'Color Me Run & Rave',
    date: '15/11/2026',
    location: 'Khu công nghệ cao, TP.HCM',
    minPrice: 650000,
    imageUrl:
      'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?q=80&w=800&auto=format&fit=crop',
    status: 'Hết vé',
    category: 'EDM / Rave',
  },
  {
    id: 'f6',
    title: 'Hanoi Rock City Anniversary Fest',
    date: '05/12 - 06/12/2026',
    location: 'Tây Hồ, Hà Nội',
    minPrice: 500000,
    imageUrl:
      'https://images.unsplash.com/photo-1533147670608-2a2f9776d3ac?q=80&w=800&auto=format&fit=crop',
    status: 'Đang mở bán',
    category: 'Indie / Camping',
  },
];

export default function FestivalsPage() {
  const [activeCategory, setActiveCategory] = useState('Tất cả');

  const filteredFestivals =
    activeCategory === 'Tất cả'
      ? MOCK_FESTIVALS
      : MOCK_FESTIVALS.filter((f) => f.category === activeCategory);

  const trendingFestivals = MOCK_FESTIVALS.slice(0, 5);

  return (
    <div className="bg-[#050510] min-h-screen pb-20">
      {/* Internal CSS for Marquee */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @keyframes marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          display: flex;
          width: 200%;
          animation: marquee 25s linear infinite;
        }
        .animate-marquee:hover {
          animation-play-state: paused;
        }
      `,
        }}
      />

      {/* Hero Section - Bento Grid */}
      <section className="container mx-auto px-4 pt-8 pb-12 max-w-7xl">
        <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-500 to-red-500 tracking-tight leading-tight">
              LỄ HỘI
              <br />
              BÙNG NỔ
            </h1>
            <p className="text-[#A1A1AA] text-lg mt-2 max-w-xl">
              Thoát khỏi nhịp sống thường ngày. Trải nghiệm không gian đa giác
              quan với âm nhạc, ánh sáng và văn hóa.
            </p>
          </div>
          <Button
            size="lg"
            className="bg-white text-black hover:bg-gray-200 font-bold px-8 h-12 rounded-full shrink-0"
          >
            Khám phá ngay <Sparkles className="w-4 h-4 ml-2" />
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-auto md:h-[500px]">
          {/* Main Large Item */}
          <div className="md:col-span-2 relative rounded-3xl overflow-hidden group">
            <img
              src="https://images.unsplash.com/photo-1533174000243-ea84c9b0e277?q=80&w=1200&auto=format&fit=crop"
              alt="Main Festival"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6">
              <span className="bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-3 inline-block">
                Sắp diễn ra
              </span>
              <h2 className="text-3xl md:text-5xl font-bold text-white mb-2 leading-tight">
                Hội An Lantern & Music
              </h2>
              <div className="flex items-center text-gray-300 gap-4 text-sm md:text-base">
                <span className="flex items-center">
                  <Map className="w-4 h-4 mr-1" /> Hội An
                </span>
                <span className="flex items-center">
                  <Music className="w-4 h-4 mr-1" /> 3 Ngày
                </span>
              </div>
            </div>
          </div>

          {/* Side Items */}
          <div className="grid grid-cols-2 md:grid-cols-1 gap-4">
            <div className="relative rounded-3xl overflow-hidden group h-48 md:h-auto">
              <img
                src="https://images.unsplash.com/photo-1523987355523-c7b5b0dd90a7?q=80&w=600&auto=format&fit=crop"
                alt="Camping"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
              <div className="absolute bottom-4 left-4">
                <h3 className="text-xl font-bold text-white mb-1">
                  Măng Đen Camp
                </h3>
                <span className="flex items-center text-xs text-gray-300">
                  <Tent className="w-3 h-3 mr-1" /> Cắm trại & Indie
                </span>
              </div>
            </div>

            <div className="relative rounded-3xl overflow-hidden group h-48 md:h-auto">
              <img
                src="https://images.unsplash.com/photo-1470229722913-7c090be5f56b?q=80&w=600&auto=format&fit=crop"
                alt="Rave"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
              <div className="absolute bottom-4 left-4">
                <h3 className="text-xl font-bold text-white mb-1">
                  Tomorrowland Asia
                </h3>
                <span className="flex items-center text-xs text-gray-300">
                  <Sparkles className="w-3 h-3 mr-1" /> EDM & Rave
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Marquee Section */}
      <section className="bg-gradient-to-r from-purple-900/20 via-pink-900/20 to-red-900/20 border-y border-white/5 py-3 overflow-hidden">
        <div className="animate-marquee whitespace-nowrap flex items-center">
          {/* First set */}
          <div className="flex items-center w-1/2 justify-around">
            <span className="text-2xl font-black text-white/40 uppercase">
              ★ Martin Garrix
            </span>
            <span className="text-2xl font-black text-white/40 uppercase">
              ★ Đen Vâu
            </span>
            <span className="text-2xl font-black text-white/40 uppercase">
              ★ Ngọt
            </span>
            <span className="text-2xl font-black text-white/40 uppercase">
              ★ Skrillex
            </span>
            <span className="text-2xl font-black text-white/40 uppercase">
              ★ SpaceSpeakers
            </span>
          </div>
          {/* Second set (duplicate for infinite effect) */}
          <div className="flex items-center w-1/2 justify-around">
            <span className="text-2xl font-black text-white/40 uppercase">
              ★ Martin Garrix
            </span>
            <span className="text-2xl font-black text-white/40 uppercase">
              ★ Đen Vâu
            </span>
            <span className="text-2xl font-black text-white/40 uppercase">
              ★ Ngọt
            </span>
            <span className="text-2xl font-black text-white/40 uppercase">
              ★ Skrillex
            </span>
            <span className="text-2xl font-black text-white/40 uppercase">
              ★ SpaceSpeakers
            </span>
          </div>
        </div>
      </section>

      {/* Trending Carousel */}
      <section className="py-16">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold text-white mb-2">
                Đáng Mong Chờ Nhất
              </h2>
              <p className="text-[#A1A1AA]">
                Những lễ hội quy mô lớn sắp đổ bộ
              </p>
            </div>
            <Link
              href="/search?category=Festival"
              className="hidden sm:flex items-center text-primary hover:text-primary/80 transition-colors font-medium"
            >
              Xem tất cả <ChevronRight className="w-4 h-4 ml-1" />
            </Link>
          </div>

          <FeaturedCarousel events={trendingFestivals} />
        </div>
      </section>

      {/* Explore Grid */}
      <section className="py-16 container mx-auto px-4 max-w-7xl border-t border-white/5">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-bold text-white mb-6">
            Trải Nghiệm Theo Cách Của Bạn
          </h2>

          {/* Category Filters */}
          <div className="flex flex-wrap justify-center gap-3 max-w-4xl mx-auto">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={`px-6 py-3 rounded-full text-sm font-bold transition-all duration-300 ${
                  activeCategory === category
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/30 scale-105'
                    : 'bg-[#1A1633] text-[#A1A1AA] hover:bg-[#2A254D] hover:text-white'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {filteredFestivals.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredFestivals.map((festival) => (
              <div key={festival.id} className="h-full">
                <EventCard event={festival} />
              </div>
            ))}
          </div>
        ) : (
          <div className="py-24 text-center border border-dashed border-[#2A254D] rounded-3xl bg-[#0C0A20]/20">
            <h3 className="text-2xl text-white font-bold mb-3">
              Chưa có lễ hội nào
            </h3>
            <p className="text-[#A1A1AA]">
              Hãy quay lại sau hoặc thử một trải nghiệm khác nhé!
            </p>
          </div>
        )}

        <div className="mt-16 text-center">
          <Button
            variant="outline"
            className="border-[#2A254D] text-white hover:bg-[#2A254D] px-10 h-14 rounded-full font-bold"
          >
            Xem thêm lễ hội
          </Button>
        </div>
      </section>
    </div>
  );
}
