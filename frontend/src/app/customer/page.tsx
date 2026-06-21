import React from 'react';
import { HeroBanner } from '@/components/customer/home/hero-banner';

export default function CustomerHomePage() {
  return (
    <div className="flex flex-col min-h-[200vh]">
      <HeroBanner />

      {/* Temporary dummy content to test scroll */}
      <div className="container mx-auto px-4 md:px-8 mt-16 grid grid-cols-1 md:grid-cols-2 gap-8 text-left pb-32">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="p-6 rounded-2xl bg-[#0C0A20]/80 border border-[#2A254D] shadow-xl"
          >
            <div className="h-40 w-full bg-[#1C1836] rounded-xl mb-4 animate-pulse"></div>
            <h3 className="text-xl font-bold text-white mb-2">
              Sự kiện mẫu {i + 1}
            </h3>
            <p className="text-[#A1A1AA] text-sm">
              Mô tả ngắn gọn về sự kiện này. Cuộn qua banner này để xem nó nhòe
              đi dưới thanh Menu Bar phía trên.
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
