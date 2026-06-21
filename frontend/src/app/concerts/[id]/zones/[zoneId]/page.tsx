'use client';

import { SeatMap } from '@/components/concerts/SeatMap';
import { SeatCartSidebar } from '@/components/concerts/SeatCartSidebar';
import { use } from 'react';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

export default function DetailedSeatSelectionPage({
  params,
}: {
  params: Promise<{ id: string; zoneId: string }>;
}) {
  const { id, zoneId } = use(params);

  return (
    <ProtectedRoute>
      <main className="min-h-screen bg-[#121212] p-4 lg:p-8 flex flex-col lg:flex-row gap-6">
        <div className="w-full lg:w-[65%] xl:w-[70%] h-auto lg:h-[calc(100vh-4rem)]">
          <SeatMap eventId={id} zoneId={zoneId} />
        </div>
        <div className="w-full lg:w-[35%] xl:w-[30%] h-auto lg:h-[calc(100vh-4rem)] lg:sticky lg:top-8 z-10">
          <SeatCartSidebar />
        </div>
      </main>
    </ProtectedRoute>
  );
}
