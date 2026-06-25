import React, { Suspense } from 'react';
import { SearchFilters } from '@/components/features/search/search-filters';
import { SearchSort } from '@/components/features/search/search-sort';
import { EventListItem } from '@/components/features/search/event-list-item';
import { SearchPagination } from '@/components/features/search/search-pagination';

import { getEvents } from '@/lib/api/events';

interface SearchPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  // Extract query parameters correctly, awaiting searchParams if necessary in newer Next.js versions
  const params = await searchParams; // Next.js 15+ sometimes requires awaiting searchParams, we do it safely here.

  const eventsResponse = await getEvents(
    params as Record<string, string | string[] | undefined>,
  );
  const events = eventsResponse.data || [];
  const totalPages = eventsResponse.meta?.totalPages || 1;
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
                {eventsResponse.meta?.total || 0}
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
            {events.length > 0 ? (
              events.map((event) => (
                <EventListItem key={event.id} event={event} />
              ))
            ) : (
              <div className="text-center py-10 text-[#A1A1AA]">
                Không tìm thấy sự kiện nào phù hợp.
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <Suspense
              fallback={<div className="h-10 w-full animate-pulse"></div>}
            >
              <SearchPagination totalPages={totalPages} />
            </Suspense>
          )}
        </div>
      </div>
    </div>
  );
}
