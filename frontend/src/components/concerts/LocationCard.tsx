import { MapPin, ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui/card';

interface LocationCardProps {
  venueName: string;
  venueAddress: string;
  googleMapUrl: string;
}

export function LocationCard({
  venueName,
  venueAddress,
  googleMapUrl,
}: LocationCardProps) {
  return (
    <Card className="relative overflow-hidden group cursor-pointer border-border/50 bg-card hover:border-primary/50 transition-colors duration-300">
      <div className="p-4 flex items-start justify-between z-10 relative bg-gradient-to-b from-card/80 to-transparent">
        <div className="flex gap-3">
          <div className="p-2 rounded-full bg-muted/50 backdrop-blur-sm">
            <MapPin className="w-5 h-5 text-muted-foreground" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground text-sm">
              {venueName}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {venueAddress}
            </p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-muted-foreground transition-transform duration-300 group-hover:translate-x-1 group-hover:text-foreground" />
      </div>

      {/* Google Maps Iframe */}
      {googleMapUrl && (
        <div className="relative h-48 w-full mt-2">
          <iframe
            src={googleMapUrl}
            width="100%"
            height="100%"
            style={{ border: 0, filter: 'invert(90%) hue-rotate(180deg)' }}
            allowFullScreen={false}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="rounded-b-lg pointer-events-none group-hover:pointer-events-auto transition-opacity"
          ></iframe>
        </div>
      )}
    </Card>
  );
}
