import { useState, useMemo } from 'react';
import { useSeatStore, Seat, Zone } from '@/store/useSeatStore';
import { ZoomIn, ZoomOut, Maximize } from 'lucide-react';

const ZONE_COLORS: Record<Zone, string> = {
  SVIP: '#f472b6', // pink-400
  VIP: '#a78bfa', // purple-400
  GA: '#60a5fa', // blue-400
  CAT: '#9ca3af', // gray-400
  SOLD_OUT: '#374151', // gray-700
};

const ZONE_CONFIG: Record<string, { zone: Zone; price: number }> = {
  svip: { zone: 'SVIP', price: 460 },
  vip1: { zone: 'VIP', price: 340 },
  vip2: { zone: 'VIP', price: 340 },
  deluxe: { zone: 'CAT', price: 200 },
};

const generateSeats = (zoneId: string = 'vip1'): Seat[] => {
  const seats: Seat[] = [];
  const config = ZONE_CONFIG[zoneId.toLowerCase()] || {
    zone: 'VIP',
    price: 250,
  };
  let idCounter = 1;

  for (let rowIdx = 0; rowIdx < 12; rowIdx++) {
    const rowLetter = String.fromCharCode(65 + rowIdx); // A, B, C...
    for (let colIdx = 0; colIdx < 20; colIdx++) {
      seats.push({
        id: `${zoneId}-${idCounter++}`,
        cx: 115 + colIdx * 30,
        cy: 100 + rowIdx * 30,
        zone: config.zone,
        price: config.price,
        status: (rowIdx * 20 + colIdx) % 7 === 0 ? 'sold_out' : 'available', // Deterministic generation to prevent SSR hydration errors
        row: rowLetter,
        number: `${colIdx + 1}`,
      });
    }
  }
  return seats;
};

export function SeatMap({ zoneId }: { zoneId?: string }) {
  const { selectedSeats, toggleSeat } = useSeatStore();
  const [zoom, setZoom] = useState(1);

  // Memoize so random generation doesn't trigger on every timer tick
  const currentSeats = useMemo(() => generateSeats(zoneId), [zoneId]);

  const handleZoomIn = () => setZoom((z) => Math.min(2.5, z + 0.2));
  const handleZoomOut = () => setZoom((z) => Math.max(0.5, z - 0.2));
  const handleZoomReset = () => setZoom(1);
  const zoomPercentage = ((zoom - 0.5) / 2) * 100;

  return (
    <div className="flex flex-col h-full w-full bg-[#121212] p-4 lg:p-8 rounded-xl border border-border/20 overflow-hidden">
      {/* Header & Controls */}
      <div className="flex justify-between items-start mb-6 shrink-0">
        <div>
          <h2 className="text-2xl font-bold text-foreground">
            {zoneId
              ? `Seat Matrix: ${zoneId.toUpperCase()}`
              : 'Anh Trai Say Hi: The Grand Finale'}
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            My Dinh Stadium • Oct 24, 2024
          </p>
        </div>
        <div className="hidden md:flex items-center gap-4 bg-muted/30 p-2 rounded-lg border border-border/30">
          <ZoomOut
            onClick={handleZoomOut}
            className="w-4 h-4 text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
          />
          <div className="w-24 h-1 bg-border rounded-full relative">
            <div
              className="absolute top-1/2 h-3 w-3 bg-primary rounded-full -translate-y-1/2 -translate-x-1/2 transition-all duration-200 shadow-[0_0_8px_hsl(var(--primary))]"
              style={{ left: `${zoomPercentage}%` }}
            />
          </div>
          <ZoomIn
            onClick={handleZoomIn}
            className="w-4 h-4 text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
          />
          <div className="w-px h-4 bg-border mx-1" />
          <Maximize
            onClick={handleZoomReset}
            className="w-4 h-4 text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
          />
        </div>
      </div>

      {/* SVG Map Container - allows horizontal scroll on small screens */}
      <div className="flex-1 bg-[#1a1a1a] rounded-xl border border-border/10 overflow-auto custom-scrollbar relative min-h-0">
        {/* Zone Label Placeholder */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 px-8 py-2 bg-muted/20 border border-muted/30 rounded-lg flex items-center justify-center text-muted-foreground text-sm font-semibold tracking-widest uppercase z-10 backdrop-blur-sm pointer-events-none">
          FRONT OF ZONE
        </div>

        <div className="min-w-[800px] h-full flex items-center justify-center">
          <svg
            viewBox="0 0 800 650"
            className="w-full h-full max-w-3xl pt-12 transition-transform duration-300 ease-out"
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          >
            {currentSeats.map((seat) => {
              const isSelected = selectedSeats.some((s) => s.id === seat.id);
              const isSoldOut = seat.status === 'sold_out';

              return (
                <circle
                  key={seat.id}
                  cx={seat.cx}
                  cy={seat.cy}
                  r="8"
                  fill={
                    isSoldOut ? ZONE_COLORS['SOLD_OUT'] : ZONE_COLORS[seat.zone]
                  }
                  stroke={isSelected ? '#ffffff' : 'transparent'}
                  strokeWidth={isSelected ? '3' : '0'}
                  className={`transition-all duration-200 ${isSoldOut ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:scale-125'} ${isSelected ? 'scale-110 drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]' : ''}`}
                  style={{ transformOrigin: `${seat.cx}px ${seat.cy}px` }}
                  onClick={() => toggleSeat(seat)}
                />
              );
            })}
          </svg>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-6 bg-[#1a1a1a] p-4 rounded-xl border border-border/10">
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: ZONE_COLORS['SVIP'] }}
          />
          <span className="text-xs font-semibold text-muted-foreground">
            SVIP • $450
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: ZONE_COLORS['VIP'] }}
          />
          <span className="text-xs font-semibold text-muted-foreground">
            VIP • $250
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: ZONE_COLORS['GA'] }}
          />
          <span className="text-xs font-semibold text-muted-foreground">
            GA • $120
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: ZONE_COLORS['SOLD_OUT'] }}
          />
          <span className="text-xs font-semibold text-muted-foreground">
            Sold Out
          </span>
        </div>
      </div>
    </div>
  );
}
