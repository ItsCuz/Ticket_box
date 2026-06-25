'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { ConcertHero } from '@/components/concerts/ConcertHero';
import { ConcertDetailsSidebar } from '@/components/concerts/ConcertDetailsSidebar';
import { getEventDetails, EventDetailsData } from '@/lib/api/events';

export default function ConcertDetailsPage() {
  const { id } = useParams();
  const [event, setEvent] = React.useState<EventDetailsData | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchEvent = async () => {
      try {
        if (id && typeof id === 'string') {
          const data = await getEventDetails(id);
          setEvent(data);
        }
      } catch (error) {
        console.error('Failed to fetch event details', error);
      } finally {
        setLoading(false);
      }
    };
    fetchEvent();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <h1 className="text-3xl font-bold text-white mb-4">Event not found</h1>
        <p className="text-muted-foreground">
          The event you are looking for does not exist.
        </p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row">
      {/* Visual Left Pane */}
      <div className="w-full lg:w-1/2 xl:w-[55%] h-auto lg:h-screen lg:sticky lg:top-0">
        <ConcertHero event={event} />
      </div>

      {/* Information Right Pane */}
      <div className="w-full lg:w-1/2 xl:w-[45%] h-full">
        <ConcertDetailsSidebar event={event} />
      </div>
    </main>
  );
}
