'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { EventCard } from '@/components/features/events/event-card';
import { FeaturedCarousel } from '@/components/features/events/featured-carousel';
import { EventData } from '@/components/features/search/event-list-item';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

const THEATER_CATEGORIES = [
  'Tất cả',
  'Kịch nói',
  'Nhạc kịch',
  'Hài kịch',
  'Cải lương / Tuồng',
  'Xiếc & Nghệ thuật',
];

const MOCK_THEATER_EVENTS: EventData[] = [
  {
    id: 't1',
    title: 'Ngày Xửa Ngày Xưa 35: Cuộc Phiêu Lưu Của Thuyền Trưởng Sinbad',
    date: '10/08/2026 20:00',
    location: 'Sân khấu Idecaf, TP.HCM',
    minPrice: 350000,
    imageUrl:
      'https://images.unsplash.com/photo-1507676184212-d0330a151f84?q=80&w=800&auto=format&fit=crop',
    status: 'Hết vé',
    category: 'Kịch nói',
  },
  {
    id: 't2',
    title: 'Nhạc kịch Bóng Ma Trong Nhà Hát (The Phantom of the Opera)',
    date: '15/09/2026 19:30',
    location: 'Nhà hát Lớn Hà Nội',
    minPrice: 1500000,
    imageUrl:
      'https://images.unsplash.com/photo-1514306191717-452ec28c7814?q=80&w=800&auto=format&fit=crop',
    status: 'Sắp mở bán',
    category: 'Nhạc kịch',
  },
  {
    id: 't3',
    title: 'Hài kịch: Chuyện Làng Khóc Cười',
    date: '20/08/2026 20:00',
    location: 'Sân khấu Thế Giới Trẻ, TP.HCM',
    minPrice: 200000,
    imageUrl:
      'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?q=80&w=800&auto=format&fit=crop',
    status: 'Đang mở bán',
    category: 'Hài kịch',
  },
  {
    id: 't4',
    title: 'Vở Diễn À Ố Show',
    date: '05/09/2026 18:00',
    location: 'Nhà hát Thành Phố, TP.HCM',
    minPrice: 700000,
    imageUrl:
      'https://images.unsplash.com/photo-1511210459520-2580a65bb742?q=80&w=800&auto=format&fit=crop',
    status: 'Đang mở bán',
    category: 'Xiếc & Nghệ thuật',
  },
  {
    id: 't5',
    title: 'Cải lương Tuồng Cổ: Thái Hậu Dương Vân Nga',
    date: '12/10/2026 20:00',
    location: 'Rạp Trần Hữu Trang, TP.HCM',
    minPrice: 300000,
    imageUrl:
      'https://images.unsplash.com/photo-1563841930606-67e2bce48b78?q=80&w=800&auto=format&fit=crop',
    status: 'Đang mở bán',
    category: 'Cải lương / Tuồng',
  },
  {
    id: 't6',
    title: 'Kịch Tình Cảm: Họa Mi Hót Trong Mưa',
    date: '25/08/2026 20:00',
    location: 'Sân khấu Hoàng Thái Thanh, TP.HCM',
    minPrice: 250000,
    imageUrl:
      'https://images.unsplash.com/photo-1507676184212-d0330a151f84?q=80&w=800&auto=format&fit=crop',
    status: 'Đang mở bán',
    category: 'Kịch nói',
  },
];

export default function TheatersPage() {
  const [activeCategory, setActiveCategory] = useState('Tất cả');

  const filteredEvents =
    activeCategory === 'Tất cả'
      ? MOCK_THEATER_EVENTS
      : MOCK_THEATER_EVENTS.filter((e) => e.category === activeCategory);

  const trendingEvents = MOCK_THEATER_EVENTS.slice(0, 5);

  return (
    <div className="bg-[#0A0505] min-h-screen pb-20 font-sans">
      {/* Google Font for Serif Titles */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400;1,700&display=swap');
        .font-serif-elegant {
          font-family: 'Playfair Display', serif;
        }
        .spotlight {
          background: radial-gradient(circle at 50% 0%, rgba(255,215,0,0.15) 0%, rgba(0,0,0,0) 60%);
        }
      `,
        }}
      />

      {/* Hero Section - Spotlight Style */}
      <section className="relative h-[75vh] min-h-[600px] w-full bg-[#050202] overflow-hidden flex flex-col items-center justify-center pt-16">
        {/* Background & Spotlight */}
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1514306191717-452ec28c7814?q=80&w=1600&auto=format&fit=crop"
            alt="Theater Hero"
            className="w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0505] via-[#0A0505]/60 to-[#0A0505]/80" />
          <div className="absolute inset-0 spotlight pointer-events-none" />
        </div>

        {/* Floating dust particles effect (simplified using tailwind) */}
        <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')]" />

        {/* Content */}
        <div className="relative z-10 container mx-auto px-4 text-center max-w-4xl flex flex-col items-center">
          <span className="text-[#D4AF37] tracking-[0.3em] text-sm uppercase mb-6 font-medium border-y border-[#D4AF37]/30 py-2 px-8">
            Tuyệt Tác Nghệ Thuật Tháng Này
          </span>

          <h1 className="text-5xl md:text-8xl text-white font-serif-elegant font-bold leading-tight drop-shadow-2xl mb-6">
            Bóng Ma <br />
            <span className="italic text-transparent bg-clip-text bg-gradient-to-r from-[#D4AF37] via-[#FFF8DC] to-[#D4AF37]">
              Trong Nhà Hát
            </span>
          </h1>

          <p className="text-lg md:text-xl text-gray-400 font-light max-w-2xl mb-10 leading-relaxed">
            Hòa mình vào không gian nghệ thuật đỉnh cao, nơi những cung bậc cảm
            xúc thăng hoa cùng ánh đèn sân khấu.
          </p>

          <div className="flex flex-wrap justify-center gap-6">
            <Button
              size="lg"
              className="bg-[#D4AF37] hover:bg-[#B8860B] text-black font-bold px-10 h-14 rounded-sm text-base uppercase tracking-widest shadow-[0_0_20px_rgba(212,175,55,0.4)] transition-all"
            >
              Đặt Vé Ngay
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-[#D4AF37]/50 text-[#D4AF37] hover:bg-[#D4AF37]/10 px-10 h-14 rounded-sm text-base uppercase tracking-widest bg-transparent"
            >
              Xem Trailer
            </Button>
          </div>
        </div>
      </section>

      {/* Trending Section */}
      <section className="container mx-auto px-4 py-20 max-w-7xl">
        <div className="flex items-end justify-between mb-10 text-center sm:text-left">
          <div className="w-full sm:w-auto text-center sm:text-left">
            <span className="text-[#D4AF37] tracking-[0.2em] text-xs uppercase mb-2 block">
              Now Showing
            </span>
            <h2 className="text-4xl font-serif-elegant text-white">
              Đang Công Diễn
            </h2>
          </div>
          <Link
            href="/search?category=Sân khấu - Nghệ thuật"
            className="hidden sm:flex items-center text-[#D4AF37] hover:text-[#B8860B] transition-colors tracking-widest uppercase text-sm"
          >
            Tất cả tác phẩm <ChevronRight className="w-4 h-4 ml-1" />
          </Link>
        </div>

        <div className="relative">
          {/* Subtle curtain glow behind carousel */}
          <div className="absolute -inset-4 bg-red-900/10 blur-2xl rounded-full pointer-events-none" />
          <FeaturedCarousel events={trendingEvents} />
        </div>
      </section>

      {/* Explore Grid Section */}
      <section className="py-20 container mx-auto px-4 max-w-7xl border-t border-[#D4AF37]/10">
        <div className="mb-14 text-center">
          <h2 className="text-4xl font-serif-elegant text-white mb-8">
            Khám Phá Sân Khấu
          </h2>

          {/* Category Filters */}
          <div className="flex flex-wrap justify-center gap-4 max-w-4xl mx-auto">
            {THEATER_CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={`px-8 py-3 rounded-sm text-sm uppercase tracking-widest transition-all duration-500 ${
                  activeCategory === category
                    ? 'bg-[#D4AF37] text-black shadow-[0_0_15px_rgba(212,175,55,0.3)]'
                    : 'bg-transparent text-[#A1A1AA] border border-[#D4AF37]/30 hover:border-[#D4AF37] hover:text-[#D4AF37]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {filteredEvents.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {filteredEvents.map((event) => (
              <div key={event.id} className="h-full">
                <EventCard event={event} />
              </div>
            ))}
          </div>
        ) : (
          <div className="py-32 text-center border border-[#D4AF37]/20 bg-[#0A0505]/50 relative overflow-hidden">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-10" />
            <h3 className="text-2xl text-[#D4AF37] font-serif-elegant mb-3 relative z-10">
              Màn nhung chưa mở
            </h3>
            <p className="text-[#A1A1AA] relative z-10 font-light">
              Chưa có tác phẩm nào thuộc thể loại này trong thời gian tới.
            </p>
          </div>
        )}

        <div className="mt-20 text-center">
          <Button
            variant="outline"
            className="border-[#D4AF37]/50 text-[#D4AF37] hover:bg-[#D4AF37] hover:text-black px-12 h-14 rounded-sm uppercase tracking-widest bg-transparent transition-all duration-300"
          >
            Xem Thêm Tác Phẩm
          </Button>
        </div>
      </section>
    </div>
  );
}
