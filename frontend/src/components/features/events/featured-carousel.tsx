import React from 'react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import { EventCard } from './event-card';
import { EventData } from '../search/event-list-item';

export function FeaturedCarousel({ events }: { events: EventData[] }) {
  if (!events || events.length === 0) return null;

  return (
    <div className="relative px-4 sm:px-12">
      <Carousel
        opts={{
          align: 'start',
          loop: true,
        }}
        className="w-full"
      >
        <CarouselContent className="-ml-4 md:-ml-6">
          {events.map((event) => (
            <CarouselItem
              key={event.id}
              className="pl-4 md:pl-6 sm:basis-1/2 lg:basis-1/3 xl:basis-1/4"
            >
              <div className="h-full py-4">
                <EventCard event={event} />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className="hidden sm:flex bg-[#1A1633] text-white border-[#2A254D] hover:bg-primary hover:text-white -left-12" />
        <CarouselNext className="hidden sm:flex bg-[#1A1633] text-white border-[#2A254D] hover:bg-primary hover:text-white -right-12" />
      </Carousel>
    </div>
  );
}
