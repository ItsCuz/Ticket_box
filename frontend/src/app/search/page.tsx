import React, { Suspense } from 'react';
import { SearchFilters } from '@/components/features/search/search-filters';
import { SearchSort } from '@/components/features/search/search-sort';
import {
  EventListItem,
  EventData,
} from '@/components/features/search/event-list-item';
import { SearchPagination } from '@/components/features/search/search-pagination';

// Mock data
const mockEvents: EventData[] = [
  {
    id: '1',
    title: 'The Eras Tour - Taylor Swift Experience',
    date: '15/08/2026 19:00',
    location: 'Sân vận động Mỹ Đình, Hà Nội',
    minPrice: 1500000,
    imageUrl:
      'https://images.unsplash.com/photo-1540039155732-6761b54f6c4d?q=80&w=800&auto=format&fit=crop',
    status: 'Đang mở bán',
    category: 'Âm nhạc',
  },
  {
    id: '2',
    title: 'Hội thảo Công nghệ Tech Summit 2026',
    date: '20/09/2026 08:00',
    location: 'SECC, Quận 7, TP.HCM',
    minPrice: 500000,
    imageUrl:
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=800&auto=format&fit=crop',
    status: 'Sắp mở bán',
    category: 'Hội thảo',
  },
  {
    id: '3',
    title: 'Kịch nói: Tiếng Chuông Cảnh Tỉnh',
    date: '05/07/2026 20:00',
    location: 'Nhà hát kịch Idecaf, TP.HCM',
    minPrice: 250000,
    imageUrl:
      'https://images.unsplash.com/photo-1507676184212-d0c30a377bb5?q=80&w=800&auto=format&fit=crop',
    status: 'Đang mở bán',
    category: 'Sân khấu',
  },
  {
    id: '4',
    title: 'Giải bóng đá tứ hùng quốc tế',
    date: '10/10/2026 18:00',
    location: 'Sân vận động Thống Nhất, TP.HCM',
    minPrice: 100000,
    imageUrl:
      'https://images.unsplash.com/photo-1518605368461-1ee7e551fb2e?q=80&w=800&auto=format&fit=crop',
    status: 'Hết vé',
    category: 'Thể thao',
  },
];

export default function SearchPage() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Tìm kiếm sự kiện</h1>
        <p className="text-[#A1A1AA]">
          Khám phá các sự kiện thú vị dành cho bạn
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar Filters */}
        <div className="w-full lg:w-1/4">
          <Suspense
            fallback={
              <div className="h-96 rounded-xl bg-[#0C0A20]/80 animate-pulse"></div>
            }
          >
            <SearchFilters />
          </Suspense>
        </div>

        {/* Main Content */}
        <div className="flex-1 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-white">
              Tìm thấy{' '}
              <span className="font-bold text-primary">
                {mockEvents.length}
              </span>{' '}
              sự kiện
            </h2>
            <Suspense
              fallback={
                <div className="w-48 h-10 rounded bg-[#1A1633] animate-pulse"></div>
              }
            >
              <SearchSort />
            </Suspense>
          </div>

          {/* Event List */}
          <div className="space-y-4">
            {mockEvents.map((event) => (
              <EventListItem key={event.id} event={event} />
            ))}
          </div>

          {/* Pagination */}
          <Suspense
            fallback={<div className="h-10 w-full animate-pulse"></div>}
          >
            <SearchPagination totalPages={5} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
