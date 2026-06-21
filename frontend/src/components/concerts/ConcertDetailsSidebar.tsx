'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { CalendarDays, Clock, Ticket, AlertCircle } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { LocationCard } from './LocationCard';

export function ConcertDetailsSidebar() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  // Simulating ticket status data
  const ticketStatus: 'AVAILABLE' | 'FAST_SELLING' | 'SOLD_OUT' = 'AVAILABLE';

  const artists = [
    {
      name: 'HIEUTHUHAI',
      role: 'Rapper / Producer',
      image: '/images/artist_1.png',
    },
    {
      name: 'Isaac',
      role: 'Vocalist / Performer',
      image: '/images/artist_2.png',
    },
    {
      name: 'NEGAV',
      role: 'Rapper / Songwriter',
      image: '/images/artist_3.png',
    },
  ];

  return (
    <div className="flex flex-col h-full lg:max-h-screen overflow-y-auto custom-scrollbar p-6 md:p-12 pb-32 lg:pb-12 bg-background">
      {/* Header Info */}
      <div className="mb-8 animate-in fade-in slide-in-from-right-8 duration-500">
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4 text-foreground">
          Anh Trai Say Hi: The Grand Finale
        </h2>
        <div className="flex flex-wrap items-center gap-6 text-muted-foreground text-sm font-medium">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4" />
            <span>Oct 24, 2024</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            <span>7:00 PM</span>
          </div>
        </div>
      </div>

      {/* Location */}
      <div className="mb-8 animate-in fade-in slide-in-from-right-8 duration-500 delay-100">
        <LocationCard />
      </div>

      {/* Tabs Section */}
      <div className="mb-8 animate-in fade-in slide-in-from-right-8 duration-500 delay-200">
        <Tabs defaultValue="about" className="w-full">
          <TabsList className="w-full justify-start bg-transparent border-b border-border rounded-none p-0 h-auto gap-8">
            <TabsTrigger
              value="about"
              className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-foreground rounded-none px-0 pb-3 text-base"
            >
              About the Event
            </TabsTrigger>
            <TabsTrigger
              value="artist"
              className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-foreground rounded-none px-0 pb-3 text-base"
            >
              Artist Bio
            </TabsTrigger>
          </TabsList>
          <TabsContent
            value="about"
            className="mt-6 text-muted-foreground text-sm leading-relaxed space-y-4"
          >
            <p>
              Witness the spectacular culmination of the most viral music
              competition of the year. The Grand Finale of{' '}
              <strong className="text-foreground">Anh Trai Say Hi</strong>{' '}
              brings together the top 30 performers for a one-night-only stadium
              experience.
            </p>
            <p>
              Expect state-of-the-art pyrotechnics, immersive 3D stage mapping,
              and exclusive collaborative stages that have never been seen
              before. This is more than a concert; it&apos;s a historic moment
              for the music industry.
            </p>
          </TabsContent>
          <TabsContent
            value="artist"
            className="mt-8 text-muted-foreground text-sm leading-relaxed"
          >
            <div className="flex flex-col gap-8">
              {artists.map((artist, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-5 group cursor-pointer"
                >
                  <div className="relative w-16 h-16 rounded-full overflow-hidden border border-border group-hover:border-primary/50 transition-colors shadow-[0_0_15px_-5px_rgba(255,255,255,0.1)] group-hover:shadow-[0_0_20px_-5px_hsl(var(--primary))]">
                    <Image
                      src={artist.image}
                      alt={artist.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                      {artist.name}
                    </span>
                    <span className="text-sm font-medium text-muted-foreground/80">
                      {artist.role}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Feature Tags */}
      <div className="flex flex-wrap gap-2 mb-12 animate-in fade-in slide-in-from-right-8 duration-500 delay-300">
        <Badge
          variant="secondary"
          className="bg-muted text-muted-foreground hover:bg-muted font-normal text-xs py-1"
        >
          Live TV Recording
        </Badge>
        <Badge
          variant="secondary"
          className="bg-muted text-muted-foreground hover:bg-muted font-normal text-xs py-1"
        >
          4K Immersive Sound
        </Badge>
        <Badge
          variant="secondary"
          className="bg-muted text-muted-foreground hover:bg-muted font-normal text-xs py-1"
        >
          Merch Available
        </Badge>
      </div>

      <div className="flex-grow"></div>

      {/* Pricing & CTA */}
      <div className="fixed lg:static bottom-0 left-0 right-0 p-6 lg:p-0 bg-background/80 lg:bg-transparent backdrop-blur-xl lg:backdrop-blur-none border-t border-border lg:border-none z-50 animate-in fade-in slide-in-from-bottom-8 lg:slide-in-from-right-8 duration-500 delay-500">
        <div className="flex items-end justify-between mb-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Starting from</p>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-2xl font-bold ${ticketStatus === 'SOLD_OUT' ? 'text-muted-foreground line-through' : 'text-foreground'}`}
              >
                1.200.000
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
                router.push('/customer/login?returnUrl=/concerts/1/zones');
              } else {
                router.push('/concerts/1/zones');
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
