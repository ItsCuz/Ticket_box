'use client';

import { use } from 'react';
import { ZoneMap } from '@/components/concerts/ZoneMap';
import { SeatCartSidebar } from '@/components/concerts/SeatCartSidebar';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

export default function ZoneSelectionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <ProtectedRoute>
      <main className="min-h-screen bg-[#121212] p-4 lg:p-8 flex flex-col lg:flex-row gap-6">
        <div className="w-full lg:w-[65%] xl:w-[70%] h-auto lg:h-[calc(100vh-4rem)]">
          <ZoneMap eventId={id} />
        </div>
        <div className="w-full lg:w-[35%] xl:w-[30%] h-auto lg:h-[calc(100vh-4rem)] lg:sticky lg:top-8 z-10">
          <SeatCartSidebar />
        </div>
      </main>
    </ProtectedRoute>
  );
}
