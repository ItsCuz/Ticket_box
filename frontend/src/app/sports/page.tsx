'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { EventCard } from '@/components/features/events/event-card';
import { FeaturedCarousel } from '@/components/features/events/featured-carousel';
import {
  MatchFixture,
  FixtureData,
} from '@/components/features/events/match-fixture';
import { EventData } from '@/components/features/search/event-list-item';
import Link from 'next/link';
import { ChevronRight, Trophy } from 'lucide-react';

const SPORTS_CATEGORIES = [
  'Tất cả',
  'Bóng đá',
  'Marathon',
  'eSports',
  'Bóng rổ',
  'Võ thuật',
];

const MOCK_FIXTURES: FixtureData[] = [
  {
    id: 'm1',
    tournament: 'V-League 2026',
    date: '25/08/2026',
    time: '19:15',
    teamA: {
      name: 'Hà Nội FC',
      logo: 'https://upload.wikimedia.org/wikipedia/vi/thumb/9/91/H%C3%A0_N%E1%BB%99i_FC_logo.svg/1200px-H%C3%A0_N%E1%BB%99i_FC_logo.svg.png',
    },
    teamB: {
      name: 'Công An HN',
      logo: 'https://upload.wikimedia.org/wikipedia/vi/4/4e/Logo_CLB_Cong_an_Ha_Noi_2023.png',
    },
    status: 'Sắp diễn ra',
    minPrice: 100000,
  },
  {
    id: 'm2',
    tournament: 'VCS Mùa Hè 2026',
    date: '10/09/2026',
    time: '17:00',
    teamA: {
      name: 'GAM Esports',
      logo: 'https://upload.wikimedia.org/wikipedia/vi/thumb/6/6d/GAM_Esports_logo.png/220px-GAM_Esports_logo.png',
    },
    teamB: {
      name: 'Team Flash',
      logo: 'https://upload.wikimedia.org/wikipedia/vi/4/4b/Logo_Team_Flash.png',
    },
    status: 'Sắp diễn ra',
    minPrice: 200000,
  },
  {
    id: 'm3',
    tournament: 'VBA 2026',
    date: 'Hôm nay',
    time: '19:30',
    teamA: {
      name: 'Saigon Heat',
      logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/0/07/Saigon_Heat_logo.svg/1200px-Saigon_Heat_logo.svg.png',
    },
    teamB: {
      name: 'Hanoi Buffalo',
      logo: 'https://upload.wikimedia.org/wikipedia/vi/4/4a/Hanoi_Buffaloes_logo.png',
    },
    status: 'Đang diễn ra',
    minPrice: 150000,
  },
];

const MOCK_SPORTS_EVENTS: EventData[] = [
  {
    id: 's1',
    title: 'VnExpress Marathon Marvelous Nha Trang 2026',
    date: '16/08/2026 03:00',
    location: 'Quảng trường 2/4, Nha Trang',
    minPrice: 990000,
    imageUrl:
      'https://images.unsplash.com/photo-1552674605-152ff530cb5e?q=80&w=800&auto=format&fit=crop',
    status: 'Đang mở bán',
    category: 'Marathon',
  },
  {
    id: 's2',
    title: 'Giao hữu quốc tế: ĐTQG Việt Nam vs ĐTQG Hàn Quốc',
    date: '12/10/2026 20:00',
    location: 'Sân vận động Mỹ Đình, Hà Nội',
    minPrice: 500000,
    imageUrl:
      'https://images.unsplash.com/photo-1518605368461-1ee7e551fb2e?q=80&w=800&auto=format&fit=crop',
    status: 'Sắp mở bán',
    category: 'Bóng đá',
  },
  {
    id: 's3',
    title: 'Giải Vô địch MMA LION Championship 2026',
    date: '05/09/2026 18:00',
    location: 'Nhà thi đấu Rạch Miễu, TP.HCM',
    minPrice: 300000,
    imageUrl:
      'https://images.unsplash.com/photo-1555597673-b21d5c935865?q=80&w=800&auto=format&fit=crop',
    status: 'Đang mở bán',
    category: 'Võ thuật',
  },
  {
    id: 's4',
    title: 'Chung kết Thế giới Liên Minh Huyền Thoại - Viewing Party',
    date: '19/11/2026 15:00',
    location: 'Nhà thi đấu Phú Thọ, TP.HCM',
    minPrice: 250000,
    imageUrl:
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=800&auto=format&fit=crop',
    status: 'Sắp mở bán',
    category: 'eSports',
  },
  {
    id: 's5',
    title: 'Techcombank Ho Chi Minh City International Marathon',
    date: '12/12/2026 04:00',
    location: 'Thảo Điền, TP.HCM',
    minPrice: 1200000,
    imageUrl:
      'https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?q=80&w=800&auto=format&fit=crop',
    status: 'Đang mở bán',
    category: 'Marathon',
  },
];

export default function SportsPage() {
  const [activeCategory, setActiveCategory] = useState('Tất cả');

  const filteredEvents =
    activeCategory === 'Tất cả'
      ? MOCK_SPORTS_EVENTS
      : MOCK_SPORTS_EVENTS.filter((e) => e.category === activeCategory);

  const trendingEvents = MOCK_SPORTS_EVENTS.slice(0, 5);

  return (
    <div className="bg-[#080808] min-h-screen pb-20">
      {/* Hero Section - Versus Style */}
      <section className="relative h-[60vh] min-h-[500px] w-full bg-[#121212] overflow-hidden flex">
        {/* Team A Side */}
        <div className="w-1/2 h-full relative overflow-hidden group">
          <img
            src="https://images.unsplash.com/photo-1518605368461-1ee7e551fb2e?q=80&w=1000&auto=format&fit=crop"
            alt="Team A"
            className="w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-1000 group-hover:opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#080808] to-transparent opacity-80" />
        </div>

        {/* Team B Side */}
        <div className="w-1/2 h-full relative overflow-hidden group">
          <img
            src="https://images.unsplash.com/photo-1522778119026-d647f0596c20?q=80&w=1000&auto=format&fit=crop"
            alt="Team B"
            className="w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-1000 group-hover:opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-[#080808] to-transparent opacity-80" />
        </div>

        {/* Center Skew Overlay */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[120%] h-32 bg-primary/90 -rotate-3 transform translate-y-8 blur-3xl opacity-30" />
        </div>

        {/* Hero Content */}
        <div className="absolute inset-0 container mx-auto px-4 h-full flex flex-col justify-center items-center text-center max-w-7xl">
          <span className="inline-block py-1 px-4 rounded-full bg-red-600 text-white font-bold tracking-widest uppercase text-sm mb-6 animate-pulse shadow-[0_0_15px_rgba(220,38,38,0.5)]">
            SUPER MATCH
          </span>

          <div className="flex items-center justify-center gap-4 md:gap-12 w-full">
            <div className="flex flex-col items-center w-1/3">
              <h2 className="text-3xl md:text-6xl font-black text-white uppercase italic tracking-tighter drop-shadow-lg">
                VIỆT NAM
              </h2>
            </div>

            <div className="w-1/3 flex flex-col items-center justify-center">
              <span className="text-5xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-500 italic drop-shadow-xl">
                VS
              </span>
              <span className="text-primary font-bold mt-2 bg-[#121212] px-3 py-1 rounded-full text-xs md:text-sm border border-[#2A254D]">
                12 THÁNG 10
              </span>
            </div>

            <div className="flex flex-col items-center w-1/3">
              <h2 className="text-3xl md:text-6xl font-black text-white uppercase italic tracking-tighter drop-shadow-lg">
                HÀN QUỐC
              </h2>
            </div>
          </div>

          <div className="mt-12 flex gap-4">
            <Button
              size="lg"
              className="text-base px-10 font-bold h-14 bg-white text-black hover:bg-gray-200 uppercase tracking-wider"
            >
              Mua Vé Ngay
            </Button>
          </div>
        </div>
      </section>

      {/* Fixtures & Trending Section */}
      <section className="container mx-auto px-4 py-16 max-w-7xl">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Top Fixtures */}
          <div className="w-full lg:w-1/3 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white flex items-center uppercase italic">
                <Trophy className="w-6 h-6 mr-2 text-primary" /> Lịch Thi Đấu
                Hot
              </h2>
            </div>
            <div className="space-y-4 flex-1">
              {MOCK_FIXTURES.map((fixture) => (
                <MatchFixture key={fixture.id} fixture={fixture} />
              ))}
            </div>
            <Button
              variant="ghost"
              className="w-full mt-4 text-primary hover:bg-[#121212] hover:text-primary uppercase tracking-widest font-bold"
            >
              Tất cả lịch đấu <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>

          {/* Trending Carousel */}
          <div className="w-full lg:w-2/3 flex flex-col">
            <div className="flex items-end justify-between mb-6 pl-4 sm:pl-12">
              <h2 className="text-2xl font-bold text-white uppercase italic">
                Giải Đấu Nổi Bật
              </h2>
            </div>
            <div className="flex-1">
              <FeaturedCarousel events={trendingEvents} />
            </div>
          </div>
        </div>
      </section>

      {/* Explore Grid */}
      <section className="py-16 container mx-auto px-4 max-w-7xl border-t border-[#2A254D]">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-black text-white mb-6 uppercase italic">
            Tất Cả Thể Thao
          </h2>

          {/* Category Filters */}
          <div className="flex flex-wrap justify-center gap-3 max-w-4xl mx-auto">
            {SPORTS_CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={`px-6 py-2.5 rounded text-sm font-bold transition-all duration-300 uppercase tracking-wider ${
                  activeCategory === category
                    ? 'bg-primary text-white shadow-[4px_4px_0px_rgba(255,255,255,0.1)] -translate-y-1 -translate-x-1'
                    : 'bg-[#121212] text-[#A1A1AA] border border-[#2A254D] hover:text-white hover:border-primary'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {filteredEvents.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredEvents.map((event) => (
              <div key={event.id} className="h-full">
                <EventCard event={event} />
              </div>
            ))}
          </div>
        ) : (
          <div className="py-24 text-center border border-dashed border-[#2A254D] bg-[#121212]">
            <h3 className="text-2xl text-white font-bold mb-3 uppercase italic">
              Không tìm thấy sự kiện
            </h3>
            <p className="text-[#A1A1AA]">
              Hãy thử chọn một môn thể thao khác nhé!
            </p>
          </div>
        )}

        <div className="mt-16 text-center">
          <Button
            variant="outline"
            className="border-primary text-primary hover:bg-primary hover:text-white px-10 h-14 rounded-none font-bold uppercase tracking-widest shadow-[4px_4px_0px_rgba(255,255,255,0.1)] transition-all active:translate-y-1 active:translate-x-1 active:shadow-none"
          >
            Tải thêm sự kiện
          </Button>
        </div>
      </section>
    </div>
  );
}
