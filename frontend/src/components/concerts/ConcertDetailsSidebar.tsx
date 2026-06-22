'use client';

import React from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { CalendarDays, Clock, Ticket, AlertCircle } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { Badge } from '@/components/ui/badge';
import { FavoriteButton } from '@/components/ui/favorite-button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { LocationCard } from './LocationCard';
import { EventDetailsData, ArtistData } from '@/lib/api/events';

interface ConcertDetailsSidebarProps {
  event: EventDetailsData;
}

export function ConcertDetailsSidebar({ event }: ConcertDetailsSidebarProps) {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  const [selectedArtist, setSelectedArtist] = React.useState<ArtistData | null>(
    null,
  );
  const [showAllArtists, setShowAllArtists] = React.useState(false);

  const ticketStatus = event.ticketStatus;
  const headliners = event.artists.filter((a) => a.isHeadliner).slice(0, 5);

  return (
    <div className="flex flex-col h-full lg:max-h-screen overflow-y-auto custom-scrollbar p-6 md:p-12 pb-32 lg:pb-12 bg-background">
      {/* Header Info */}
      <div className="mb-8 animate-in fade-in slide-in-from-right-8 duration-500">
        <div className="flex justify-between items-start mb-4 gap-4">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground flex-1">
            {event.title}
          </h2>
          <FavoriteButton concertId={event.id} className="shrink-0" />
        </div>
        <div className="flex flex-wrap items-center gap-6 text-muted-foreground text-sm font-medium">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4" />
            <span>{event.date}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            <span>{event.time}</span>
          </div>
        </div>
      </div>

      {/* Location */}
      <div className="mb-8 animate-in fade-in slide-in-from-right-8 duration-500 delay-100">
        <LocationCard
          venueName={event.venueName}
          venueAddress={event.venueAddress}
          googleMapUrl={event.googleMapUrl}
        />
      </div>

      {/* Tabs Section */}
      <div className="mb-8 animate-in fade-in slide-in-from-right-8 duration-500 delay-200">
        <Tabs defaultValue="about" className="w-full">
          <TabsList className="w-full justify-start bg-transparent border-b border-border rounded-none p-0 h-auto gap-8 overflow-x-auto">
            <TabsTrigger
              value="about"
              className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-foreground rounded-none px-0 pb-3 text-base whitespace-nowrap"
            >
              About the Event
            </TabsTrigger>
            <TabsTrigger
              value="artist"
              className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-foreground rounded-none px-0 pb-3 text-base whitespace-nowrap"
            >
              Artists
            </TabsTrigger>
          </TabsList>
          <TabsContent
            value="about"
            className="mt-6 text-muted-foreground text-sm leading-relaxed space-y-4"
          >
            <p className="whitespace-pre-wrap">
              {event.description || 'No description available for this event.'}
            </p>
          </TabsContent>
          <TabsContent
            value="artist"
            className="mt-8 text-muted-foreground text-sm leading-relaxed"
          >
            {event.artists.length > 0 ? (
              <div className="flex flex-col gap-8">
                {/* Carousel for Headliners */}
                <div className="flex overflow-x-auto pb-4 gap-6 custom-scrollbar snap-x">
                  {headliners.map((artist, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col items-center gap-3 group cursor-pointer shrink-0 snap-start w-32"
                      onClick={() => setSelectedArtist(artist)}
                    >
                      <div className="relative w-24 h-24 rounded-full overflow-hidden border border-border group-hover:border-primary/50 transition-colors shadow-[0_0_15px_-5px_rgba(255,255,255,0.1)] group-hover:shadow-[0_0_20px_-5px_hsl(var(--primary))]">
                        <Image
                          src={artist.image || '/images/artist_1.png'}
                          alt={artist.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="flex flex-col gap-1 text-center">
                        <span className="text-sm font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                          {artist.name}
                        </span>
                        <span className="text-xs font-medium text-muted-foreground/80 line-clamp-1">
                          {artist.role}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {event.artists.length > 5 && (
                  <Button
                    variant="outline"
                    className="w-full mt-2"
                    onClick={() => setShowAllArtists(true)}
                  >
                    Xem tất cả ({event.artists.length} nghệ sĩ)
                  </Button>
                )}
              </div>
            ) : (
              <p>No artist information available.</p>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Feature Tags */}
      {event.features && event.features.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-12 animate-in fade-in slide-in-from-right-8 duration-500 delay-300">
          {event.features.map((feat, idx) => (
            <Badge
              key={idx}
              variant="secondary"
              className="bg-muted text-muted-foreground hover:bg-muted font-normal text-xs py-1"
            >
              {feat}
            </Badge>
          ))}
        </div>
      )}

      <div className="flex-grow"></div>

      {/* Artist Dialog */}
      <Dialog
        open={!!selectedArtist}
        onOpenChange={(open) => !open && setSelectedArtist(null)}
      >
        <DialogContent className="sm:max-w-[500px] border-border bg-card">
          {selectedArtist && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-4 mb-4">
                  <div className="relative w-20 h-20 rounded-full overflow-hidden border border-border">
                    <Image
                      src={selectedArtist.image || '/images/artist_1.png'}
                      alt={selectedArtist.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-col">
                    <DialogTitle className="text-2xl font-bold">
                      {selectedArtist.name}
                    </DialogTitle>
                    <DialogDescription className="text-primary font-medium">
                      {selectedArtist.role}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>
              <div className="text-sm text-muted-foreground whitespace-pre-wrap max-h-[50vh] overflow-y-auto custom-scrollbar pr-2">
                {selectedArtist.bio || 'Chưa có thông tin tiểu sử.'}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* All Artists Dialog */}
      <Dialog open={showAllArtists} onOpenChange={setShowAllArtists}>
        <DialogContent className="sm:max-w-[600px] border-border bg-card max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">
              Tất cả Nghệ sĩ
            </DialogTitle>
            <DialogDescription>
              Danh sách toàn bộ nghệ sĩ tham gia sự kiện.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto custom-scrollbar pr-4 mt-4 flex flex-col gap-6">
            {event.artists.map((artist, idx) => (
              <div key={idx} className="flex items-start gap-4">
                <div className="relative w-16 h-16 rounded-full overflow-hidden border border-border shrink-0">
                  <Image
                    src={artist.image || '/images/artist_1.png'}
                    alt={artist.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <h4 className="text-lg font-bold text-foreground">
                    {artist.name}
                  </h4>
                  <span className="text-sm font-medium text-primary">
                    {artist.role}
                  </span>
                  <p className="text-sm text-muted-foreground mt-2 whitespace-pre-wrap">
                    {artist.bio || 'Chưa có thông tin tiểu sử.'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Pricing & CTA */}
      <div className="fixed lg:static bottom-0 left-0 right-0 p-6 lg:p-0 bg-background/80 lg:bg-transparent backdrop-blur-xl lg:backdrop-blur-none border-t border-border lg:border-none z-50 animate-in fade-in slide-in-from-bottom-8 lg:slide-in-from-right-8 duration-500 delay-500">
        <div className="flex items-end justify-between mb-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Starting from</p>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-2xl font-bold ${ticketStatus === 'SOLD_OUT' ? 'text-muted-foreground line-through' : 'text-foreground'}`}
              >
                {event.minPrice.toLocaleString()}
              </span>
              <span className="text-sm font-medium text-muted-foreground">
                VND
              </span>
            </div>
          </div>

          {ticketStatus === 'FAST_SELLING' && (
            <Badge
              variant="outline"
              className="text-pink-500 border-pink-500/30 bg-pink-500/10 text-xs py-0.5"
            >
              Fast Selling
            </Badge>
          )}
          {ticketStatus === 'AVAILABLE' && (
            <Badge
              variant="outline"
              className="text-emerald-500 border-emerald-500/30 bg-emerald-500/10 text-xs py-0.5"
            >
              Available
            </Badge>
          )}
          {ticketStatus === 'SOLD_OUT' && (
            <Badge
              variant="outline"
              className="text-muted-foreground border-border bg-muted/50 text-xs py-0.5"
            >
              Sold Out
            </Badge>
          )}
        </div>

        {ticketStatus === 'SOLD_OUT' ? (
          <Button
            disabled
            className="w-full py-6 text-lg font-semibold bg-muted text-muted-foreground hover:bg-muted opacity-100 cursor-not-allowed border-none"
          >
            <span className="flex items-center gap-2">
              Sold Out
              <AlertCircle className="w-5 h-5" />
            </span>
          </Button>
        ) : (
          <Button
            className="w-full py-6 text-lg font-semibold group transition-all duration-300 hover:shadow-[0_0_20px_-5px_hsl(var(--primary))]"
            onClick={(e) => {
              if (!isAuthenticated) {
                e.preventDefault();
                router.push(`/login?returnUrl=/concerts/${event.id}/zones`);
              } else {
                router.push(`/concerts/${event.id}/zones`);
              }
            }}
          >
            <span className="flex items-center gap-2">
              Select Tickets
              <Ticket className="w-5 h-5 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:rotate-12" />
            </span>
          </Button>
        )}
      </div>
    </div>
  );
}
