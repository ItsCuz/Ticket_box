import { MapPin, ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui/card';

export function LocationCard() {
  return (
    <Card className="relative overflow-hidden group cursor-pointer border-border/50 bg-card hover:border-primary/50 transition-colors duration-300">
      <div className="p-4 flex items-start justify-between z-10 relative bg-gradient-to-b from-card/80 to-transparent">
        <div className="flex gap-3">
          <div className="p-2 rounded-full bg-muted/50 backdrop-blur-sm">
            <MapPin className="w-5 h-5 text-muted-foreground" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground text-sm">
              My Dinh Stadium
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Le Duc Tho St, Tu Liem, Hanoi
            </p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-muted-foreground transition-transform duration-300 group-hover:translate-x-1 group-hover:text-foreground" />
      </div>

      {/* Google Maps Iframe */}
      <div className="relative h-48 w-full mt-2">
        <iframe
          src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3723.926558452586!2d105.7639281!3d21.0356248!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x313454b991d80fd5%3A0x53cefc99d6b0bf6f!2zU8OibiB24bqtbiDEkeG7mW5nIFF14buRYyBnaWEgTeG7uSDEkMOsbmg!5e0!3m2!1svi!2s!4v1718967520000!5m2!1svi!2s"
          width="100%"
          height="100%"
          style={{ border: 0, filter: 'invert(90%) hue-rotate(180deg)' }}
          allowFullScreen={false}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="rounded-b-lg pointer-events-none group-hover:pointer-events-auto transition-opacity"
        ></iframe>
      </div>
    </Card>
  );
}
