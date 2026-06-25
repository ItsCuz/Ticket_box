import { useState, useEffect } from 'react';
import { useSeatStore, Seat } from '@/store/useSeatStore';
import { ZoomIn, ZoomOut, Maximize } from 'lucide-react';
import { getZoneSeats, getEventZones, ZoneData } from '@/lib/api/events';
import { SvgMapRenderer } from '../common/SvgMapRenderer';

const ZONE_COLORS: Record<string, string> = {
  SVIP: '#3b82f6',
  VIP: '#14b8a6',
  GA: '#eab308',
  DELUXE: '#f97316',
  VVIP: '#FF0000',
  SOLD_OUT: '#374151',
  DEFAULT: '#9ca3af',
};

export function SeatMap({
  eventId,
  zoneId,
}: {
  eventId: string;
  zoneId: string;
}) {
  const { selectedSeats, toggleSeat } = useSeatStore();
  const [zoom, setZoom] = useState(1);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [zoneInfo, setZoneInfo] = useState<ZoneData | null>(null);
  const [, setLoading] = useState(true);

  useEffect(() => {
    if (eventId && zoneId) {
      Promise.all([getEventZones(eventId), getZoneSeats(eventId, zoneId)])
        .then(([zones, seatsData]) => {
          const zone = zones.find((z) => z.id === zoneId) || null;
          setZoneInfo(zone);

          const mappedSeats = seatsData.map((dbSeat) => {
            // Parse row and col from seatCode (e.g. A1, B12)
            const rowStr = dbSeat.seatCode.charAt(0);
            const colStr = dbSeat.seatCode.substring(1);
            const rowIdx = rowStr.charCodeAt(0) - 65;
            const colIdx = parseInt(colStr, 10) - 1;

            return {
              id: dbSeat.id,
              zoneId: dbSeat.zoneId,
              cx: 115 + colIdx * 30,
              cy: 100 + rowIdx * 30,
              price: zone ? zone.price : 0,
              status:
                dbSeat.status.toLowerCase() === 'sold'
                  ? 'sold_out'
                  : 'available',
              row: rowStr,
              number: colStr,
              zone: zone ? zone.code : 'DEFAULT',
              seatCode: dbSeat.seatCode,
            } as Seat;
          });

          setSeats(mappedSeats);
          setLoading(false);
        })
        .catch((err) => {
          console.error(err);
          setLoading(false);
        });
    }
  }, [eventId, zoneId]);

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
            {zoneInfo ? `Seat Matrix: ${zoneInfo.name}` : 'Loading Map...'}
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
          <div
            className="w-full h-full max-w-3xl pt-12 transition-transform duration-300 ease-out"
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          >
            {zoneInfo?.detailedMapUrl ? (
              <SvgMapRenderer
                svgUrl={zoneInfo.detailedMapUrl}
                dataRefAttribute="data-seat-ref"
                onItemClick={(seatCode) => {
                  const seat = seats.find((s) => s.seatCode === seatCode);
                  if (seat && seat.status !== 'sold_out') {
                    toggleSeat(seat);
                  }
                }}
                getItemStyle={(seatCode) => {
                  const seat = seats.find((s) => s.seatCode === seatCode);
                  if (!seat) return { opacity: 0.2, pointerEvents: 'none' };

                  const isSelected = selectedSeats.some(
                    (s) => s.id === seat.id,
                  );
                  const isSoldOut = seat.status === 'sold_out';

                  return {
                    fill: isSoldOut
                      ? ZONE_COLORS['SOLD_OUT']
                      : zoneInfo?.colorCode ||
                        ZONE_COLORS[seat.zone] ||
                        ZONE_COLORS['DEFAULT'],
                    opacity: isSoldOut ? 0.5 : 1,
                    pointerEvents: isSoldOut ? 'none' : 'auto',
                    transition: 'all 0.2s ease-in-out',
                    transformOrigin: 'center',
                    transformBox: 'fill-box',
                  };
                }}
                getItemClass={(seatCode) => {
                  const seat = seats.find((s) => s.seatCode === seatCode);
                  if (!seat) return '';

                  const isSelected = selectedSeats.some(
                    (s) => s.id === seat.id,
                  );
                  const isSoldOut = seat.status === 'sold_out';

                  if (isSoldOut) return 'cursor-not-allowed';

                  return `cursor-pointer hover:scale-125 hover:drop-shadow-[0_0_6px_rgba(255,255,255,0.5)] ${
                    isSelected
                      ? 'scale-110 drop-shadow-[0_0_10px_rgba(255,255,255,1)] brightness-125'
                      : ''
                  }`;
                }}
              />
            ) : (
              <svg viewBox="0 0 800 650" className="w-full h-full">
                {seats.map((seat) => {
                  const isSelected = selectedSeats.some(
                    (s) => s.id === seat.id,
                  );
                  const isSoldOut = seat.status === 'sold_out';

                  return (
                    <circle
                      key={seat.id}
                      cx={seat.cx}
                      cy={seat.cy}
                      r="8"
                      fill={
                        isSoldOut
                          ? ZONE_COLORS['SOLD_OUT']
                          : zoneInfo?.colorCode ||
                            ZONE_COLORS[seat.zone] ||
                            ZONE_COLORS['DEFAULT']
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
            )}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-6 bg-[#1a1a1a] p-4 rounded-xl border border-border/10">
        {zoneInfo && (
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{
                backgroundColor: zoneInfo.colorCode || ZONE_COLORS['DEFAULT'],
              }}
            />
            <span className="text-xs font-semibold text-muted-foreground">
              {zoneInfo.name} • {zoneInfo.price.toLocaleString('vi-VN')}đ
            </span>
          </div>
        )}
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
