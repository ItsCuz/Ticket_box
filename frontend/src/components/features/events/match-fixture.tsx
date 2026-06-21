import React from 'react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import Link from 'next/link';

export interface FixtureData {
  id: string;
  tournament: string;
  date: string;
  time: string;
  teamA: { name: string; logo: string };
  teamB: { name: string; logo: string };
  status: 'Sắp diễn ra' | 'Đang diễn ra' | 'Kết thúc';
  minPrice: number;
}

export function MatchFixture({ fixture }: { fixture: FixtureData }) {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between p-4 rounded-xl bg-[#121212] border border-[#2A254D] hover:border-primary/50 transition-colors gap-4 group">
      <div className="flex flex-col w-full sm:w-1/4 text-center sm:text-left border-b sm:border-b-0 sm:border-r border-[#2A254D] pb-3 sm:pb-0 pr-0 sm:pr-4">
        <span className="text-xs text-primary font-bold uppercase tracking-wider mb-1">
          {fixture.tournament}
        </span>
        <span className="text-sm text-white font-medium">{fixture.date}</span>
        <span className="text-xs text-[#A1A1AA]">{fixture.time}</span>
      </div>

      <div className="flex items-center justify-center flex-1 w-full gap-4 sm:gap-8">
        <div className="flex flex-col items-center flex-1">
          <div className="w-12 h-12 rounded-full bg-white p-1 mb-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={fixture.teamA.logo}
              alt={fixture.teamA.name}
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <span className="text-sm font-bold text-white text-center">
            {fixture.teamA.name}
          </span>
        </div>

        <div className="flex flex-col items-center justify-center">
          <span className="text-2xl font-black text-[#A1A1AA] italic opacity-50 group-hover:text-primary group-hover:opacity-100 transition-colors">
            VS
          </span>
          {fixture.status === 'Đang diễn ra' && (
            <Badge className="bg-red-500/10 text-red-500 mt-1 animate-pulse border-none">
              LIVE
            </Badge>
          )}
        </div>

        <div className="flex flex-col items-center flex-1">
          <div className="w-12 h-12 rounded-full bg-white p-1 mb-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={fixture.teamB.logo}
              alt={fixture.teamB.name}
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <span className="text-sm font-bold text-white text-center">
            {fixture.teamB.name}
          </span>
        </div>
      </div>

      <div className="flex flex-col items-center sm:items-end w-full sm:w-1/4 border-t sm:border-t-0 sm:border-l border-[#2A254D] pt-3 sm:pt-0 pl-0 sm:pl-4 mt-2 sm:mt-0">
        <span className="text-xs text-[#A1A1AA] mb-1">
          Vé từ {fixture.minPrice.toLocaleString()}đ
        </span>
        <Link
          href={`/events/${fixture.id}`}
          className={cn(
            buttonVariants({ size: 'sm' }),
            'w-full sm:w-auto bg-primary hover:bg-primary/90 text-white',
          )}
        >
          Mua Vé
        </Link>
      </div>
    </div>
  );
}
