import { useMemo, useState, useEffect } from 'react';
import { useSeatStore, Seat } from '@/store/useSeatStore';
import { ZoomIn, ZoomOut, Maximize } from 'lucide-react';
import { getZoneSeats, getEventZones, ZoneData } from '@/lib/api/events';

const ZONE_COLORS: Record<string, string> = {
  SVIP: '#3b82f6',
  VIP: '#14b8a6',
  GA: '#eab308',
  DELUXE: '#f97316',
  VVIP: '#FF0000',
  SOLD_OUT: '#374151',
  DEFAULT: '#9ca3af',
};

function parseSeatCode(seatCode: string) {
  const trimmed = seatCode.trim();
  const match = trimmed.match(/^(.+?)[\s_-]*(\d+)$/);

  if (!match) {
    return {
      row: trimmed || 'ROW',
      number: '',
      numericNumber: Number.MAX_SAFE_INTEGER,
    };
  }

  return {
    row: match[1].toUpperCase(),
    number: match[2],
    numericNumber: Number(match[2]),
  };
}

function naturalCompare(a: string, b: string) {
  return a.localeCompare(b, undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

export function SeatMap({
  eventId,
  zoneId,
}: {
  eventId: string;
  zoneId: string;
}) {
  const { selectedSeats, toggleSeat, setMaxTicketsPerOrder } = useSeatStore();
  const [zoom, setZoom] = useState(1);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [zoneInfo, setZoneInfo] = useState<ZoneData | null>(null);
  const [, setLoading] = useState(true);

  const seatRows = useMemo(() => {
    const rows = new Map<string, Seat[]>();

    seats.forEach((seat) => {
      const rowSeats = rows.get(seat.row) ?? [];
      rowSeats.push(seat);
      rows.set(seat.row, rowSeats);
    });

    return Array.from(rows.entries())
      .sort(([rowA], [rowB]) => naturalCompare(rowA, rowB))
      .map(([row, rowSeats]) => ({
        row,
        seats: rowSeats.sort((a, b) => {
          const numberA = Number(a.number);
          const numberB = Number(b.number);

          if (Number.isFinite(numberA) && Number.isFinite(numberB)) {
            return numberA - numberB;
          }

          return naturalCompare(a.seatCode, b.seatCode);
        }),
      }));
  }, [seats]);

  const maxSeatsInRow = Math.max(1, ...seatRows.map((row) => row.seats.length));
  const seatGapX = 48;
  const seatGapY = 52;
  const rowLabelWidth = 82;
  const chartPaddingX = 48;
  const chartPaddingTop = 96;
  const seatRadius = 15;
  const chartWidth = Math.max(
    760,
    chartPaddingX * 2 + rowLabelWidth + maxSeatsInRow * seatGapX,
  );
  const chartHeight = Math.max(
    520,
    chartPaddingTop + seatRows.length * seatGapY + 96,
  );

  useEffect(() => {
    if (eventId && zoneId) {
      Promise.all([getEventZones(eventId), getZoneSeats(eventId, zoneId)])
        .then(([zones, seatsData]) => {
          const zone = zones.find((z) => z.id === zoneId) || null;
          setZoneInfo(zone);
          if (zone) setMaxTicketsPerOrder(zone.maxPerUser);

          const mappedSeats = seatsData.map((dbSeat) => {
            const parsedSeat = parseSeatCode(dbSeat.seatCode);

            return {
              id: dbSeat.id,
              zoneId: dbSeat.zoneId,
              cx: 0,
              cy: 0,
              price: zone ? zone.price : 0,
              status: dbSeat.status === 'AVAILABLE' ? 'available' : 'sold_out',
              row: parsedSeat.row,
              number: parsedSeat.number,
              zone: zone ? zone.code : 'DEFAULT',
              seatCode: dbSeat.seatCode,
              svgRef: dbSeat.svgRef,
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
  }, [eventId, zoneId, setMaxTicketsPerOrder]);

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

        <div
          className="h-full flex items-center justify-center"
          style={{ minWidth: chartWidth }}
        >
          <div
            className="transition-transform duration-300 ease-out"
            style={{
              width: chartWidth,
              height: chartHeight,
              transform: `scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          >
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="h-full w-full"
              role="img"
              aria-label={`Sơ đồ ghế ${zoneInfo?.name ?? ''}`}
            >
              <rect width={chartWidth} height={chartHeight} fill="#121212" />
              <rect
                x={chartWidth * 0.25}
                y="28"
                width={chartWidth * 0.5}
                height="46"
                rx="12"
                fill="#111827"
                stroke="#94a3b8"
                strokeWidth="2"
              />
              <text
                x={chartWidth / 2}
                y="58"
                textAnchor="middle"
                className="fill-slate-100 text-sm font-bold"
              >
                STAGE
              </text>

              {seatRows.map((row, rowIndex) => {
                const y = chartPaddingTop + rowIndex * seatGapY;
                const rowOffset =
                  ((maxSeatsInRow - row.seats.length) * seatGapX) / 2;

                return (
                  <g key={row.row}>
                    <text
                      x={chartPaddingX + rowLabelWidth - 24}
                      y={y + 5}
                      textAnchor="end"
                      className="fill-slate-300 text-sm font-bold"
                    >
                      {row.row}
                    </text>

                    {row.seats.map((seat, seatIndex) => {
                      const x =
                        chartPaddingX +
                        rowLabelWidth +
                        rowOffset +
                        seatIndex * seatGapX;
                      const isSelected = selectedSeats.some(
                        (s) => s.id === seat.id,
                      );
                      const isSoldOut = seat.status === 'sold_out';
                      const fill = isSoldOut
                        ? ZONE_COLORS['SOLD_OUT']
                        : zoneInfo?.colorCode ||
                          ZONE_COLORS[seat.zone] ||
                          ZONE_COLORS['DEFAULT'];

                      return (
                        <g
                          key={seat.id}
                          role="button"
                          aria-label={`Ghế ${seat.seatCode}`}
                          className={
                            isSoldOut
                              ? 'cursor-not-allowed opacity-50'
                              : 'cursor-pointer transition-transform duration-200 hover:scale-125'
                          }
                          style={{ transformOrigin: `${x}px ${y}px` }}
                          onClick={() => {
                            if (!isSoldOut) toggleSeat(seat);
                          }}
                        >
                          <circle
                            cx={x}
                            cy={y}
                            r={seatRadius}
                            fill={fill}
                            stroke={isSelected ? '#ffffff' : '#0f172a'}
                            strokeWidth={isSelected ? 4 : 2}
                            className={
                              isSelected
                                ? 'drop-shadow-[0_0_10px_rgba(255,255,255,0.9)]'
                                : ''
                            }
                          />
                          <text
                            x={x}
                            y={y + 4}
                            textAnchor="middle"
                            className="pointer-events-none select-none fill-white text-[10px] font-bold"
                          >
                            {seat.number || seat.seatCode}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                );
              })}

              {seatRows.length === 0 && (
                <text
                  x={chartWidth / 2}
                  y={chartHeight / 2}
                  textAnchor="middle"
                  className="fill-slate-400 text-sm"
                >
                  Chưa có ghế được cấu hình cho hạng vé này
                </text>
              )}
            </svg>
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
