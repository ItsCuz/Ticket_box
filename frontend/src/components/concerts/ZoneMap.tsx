import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ZoneDefinition } from '@/store/useSeatStore';
import { StandingTicketModal } from './StandingTicketModal';
import { getEventZones, ZoneData } from '@/lib/api/events';

export function ZoneMap({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [zones, setZones] = useState<ZoneData[]>([]);
  const [selectedStandingZone, setSelectedStandingZone] =
    useState<ZoneDefinition | null>(null);

  useEffect(() => {
    if (eventId) {
      getEventZones(eventId)
        .then((data) => setZones(data))
        .catch(console.error);
    }
  }, [eventId]);

  // Enhanced Mapping: Try to match by svgRef, then try fallback to code/name
  const getZoneBySvgRef = (svgRef: string) => {
    const directMatch = zones.find((z) => z.svgRef === svgRef);
    if (directMatch) return directMatch;

    // Fallback logic
    const keyword = svgRef.replace('zone_', '').toLowerCase();
    return zones.find(
      (z) =>
        z.code.toLowerCase().includes(keyword) ||
        z.name.toLowerCase().includes(keyword),
    );
  };

  const proceedWithZone = (zone: ZoneData) => {
    if (zone.type === 'STANDING') {
      setSelectedStandingZone({
        id: zone.id,
        name: zone.name,
        type: 'STANDING',
        price: zone.price,
        color: zone.colorCode || '#d946ef',
      });
    } else {
      router.push(`/concerts/${eventId}/zones/${zone.id}`);
    }
  };

  const handleZoneClick = (svgRef: string) => {
    const zone = getZoneBySvgRef(svgRef);
    if (!zone) return;

    // Ngăn chặn bấm nếu hết vé
    if (zone.totalQuantity > 0 && zone.soldQuantity >= zone.totalQuantity) {
      return;
    }

    proceedWithZone(zone);
  };

  if (zones.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        Loading Map...
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full bg-[#121212] p-4 lg:p-8 rounded-xl border border-border/20 overflow-y-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-foreground">Sơ đồ phân khu</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Bấm vào phân khu trên bản đồ hoặc chọn từ danh sách bên dưới.
        </p>
      </div>

      {/* SVG Map Section */}
      <div className="w-full bg-[#1a1a1a] rounded-xl border border-border/10 flex items-center justify-center p-8 relative min-h-[400px] lg:min-h-[500px]">
        {/* Simplified Geometric SVG Map */}
        <svg
          viewBox="0 0 800 600"
          className="w-full h-full max-w-3xl drop-shadow-2xl"
        >
          <defs>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Stage */}
          <rect
            x="300"
            y="50"
            width="200"
            height="60"
            rx="8"
            fill="#ffffff"
            opacity="0.9"
          />
          <text
            x="400"
            y="85"
            textAnchor="middle"
            fill="#000"
            fontSize="20"
            fontWeight="bold"
          >
            STAGE
          </text>

          {/* Fan Zones (Center) */}
          <g
            onClick={() => handleZoneClick('zone_standing')}
            className="cursor-pointer hover:opacity-80 transition-opacity"
            style={{ transformOrigin: '345px 180px' }}
          >
            <rect
              x="260"
              y="130"
              width="130"
              height="180"
              rx="12"
              fill={getZoneBySvgRef('zone_standing')?.colorCode || '#d946ef'}
            />
            <text
              x="325"
              y="210"
              textAnchor="middle"
              fill="#fff"
              fontSize="16"
              fontWeight="bold"
            >
              FAN ZONE 1
            </text>
            <text
              x="325"
              y="230"
              textAnchor="middle"
              fill="#fff"
              fontSize="12"
              opacity="0.8"
            >
              (Standing)
            </text>
          </g>

          <g
            onClick={() => handleZoneClick('zone_standing')}
            className="cursor-pointer hover:opacity-80 transition-opacity"
          >
            <rect
              x="410"
              y="130"
              width="130"
              height="180"
              rx="12"
              fill={getZoneBySvgRef('zone_standing')?.colorCode || '#d946ef'}
            />
            <text
              x="475"
              y="210"
              textAnchor="middle"
              fill="#fff"
              fontSize="16"
              fontWeight="bold"
            >
              FAN ZONE 2
            </text>
            <text
              x="475"
              y="230"
              textAnchor="middle"
              fill="#fff"
              fontSize="12"
              opacity="0.8"
            >
              (Standing)
            </text>
          </g>

          {/* GA Zones (Flanking Fan Zones) */}
          <g
            onClick={() => handleZoneClick('zone_ga')}
            className="cursor-pointer hover:opacity-80 transition-opacity"
          >
            <rect
              x="110"
              y="130"
              width="130"
              height="180"
              rx="12"
              fill={getZoneBySvgRef('zone_ga')?.colorCode || '#eab308'}
            />
            <text
              x="175"
              y="210"
              textAnchor="middle"
              fill="#fff"
              fontSize="16"
              fontWeight="bold"
            >
              GA 1
            </text>
            <text
              x="175"
              y="230"
              textAnchor="middle"
              fill="#fff"
              fontSize="12"
              opacity="0.8"
            >
              (Standing)
            </text>
          </g>

          <g
            onClick={() => handleZoneClick('zone_ga')}
            className="cursor-pointer hover:opacity-80 transition-opacity"
          >
            <rect
              x="560"
              y="130"
              width="130"
              height="180"
              rx="12"
              fill={getZoneBySvgRef('zone_ga')?.colorCode || '#eab308'}
            />
            <text
              x="625"
              y="210"
              textAnchor="middle"
              fill="#fff"
              fontSize="16"
              fontWeight="bold"
            >
              GA 2
            </text>
            <text
              x="625"
              y="230"
              textAnchor="middle"
              fill="#fff"
              fontSize="12"
              opacity="0.8"
            >
              (Standing)
            </text>
          </g>

          {/* SVIP (Below Fan Zones) */}
          <g
            onClick={() => handleZoneClick('zone_vvip')}
            className="cursor-pointer hover:opacity-80 transition-opacity"
          >
            <rect
              x="260"
              y="330"
              width="280"
              height="80"
              rx="12"
              fill={getZoneBySvgRef('zone_vvip')?.colorCode || '#3b82f6'}
            />
            <text
              x="400"
              y="370"
              textAnchor="middle"
              fill="#fff"
              fontSize="16"
              fontWeight="bold"
            >
              SVIP
            </text>
            <text
              x="400"
              y="390"
              textAnchor="middle"
              fill="#fff"
              fontSize="12"
              opacity="0.8"
            >
              (Seating)
            </text>
          </g>

          {/* VIP (Outer Arcs/Blocks) */}
          <g
            onClick={() => handleZoneClick('zone_vip')}
            className="cursor-pointer hover:opacity-80 transition-opacity"
          >
            <path
              d="M 90 130 Q 30 250 90 400 L 150 380 Q 100 250 150 130 Z"
              fill={getZoneBySvgRef('zone_vip')?.colorCode || '#14b8a6'}
            />
            <text
              x="100"
              y="260"
              textAnchor="middle"
              fill="#fff"
              fontSize="16"
              fontWeight="bold"
              transform="rotate(-15 100 260)"
            >
              VIP 1
            </text>
          </g>

          <g
            onClick={() => handleZoneClick('zone_vip')}
            className="cursor-pointer hover:opacity-80 transition-opacity"
          >
            <path
              d="M 710 130 Q 770 250 710 400 L 650 380 Q 700 250 650 130 Z"
              fill={getZoneBySvgRef('zone_vip')?.colorCode || '#14b8a6'}
            />
            <text
              x="700"
              y="260"
              textAnchor="middle"
              fill="#fff"
              fontSize="16"
              fontWeight="bold"
              transform="rotate(15 700 260)"
            >
              VIP 2
            </text>
          </g>

          {/* Deluxe (Bottom Outer) */}
          <g
            onClick={() => handleZoneClick('zone_early')}
            className="cursor-pointer hover:opacity-80 transition-opacity"
          >
            <path
              d="M 180 430 Q 400 550 620 430 L 590 380 Q 400 480 210 380 Z"
              fill={getZoneBySvgRef('zone_early')?.colorCode || '#f97316'}
            />
            <text
              x="400"
              y="470"
              textAnchor="middle"
              fill="#fff"
              fontSize="16"
              fontWeight="bold"
            >
              DELUXE
            </text>
            <text
              x="400"
              y="490"
              textAnchor="middle"
              fill="#fff"
              fontSize="12"
              opacity="0.8"
            >
              (Seating)
            </text>
          </g>
        </svg>
      </div>

      {/* Fallback Zone List */}
      <div className="mt-8">
        <h3 className="text-xl font-semibold text-foreground mb-4">
          Danh sách phân khu
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {zones.map((zone) => {
            const isSoldOut =
              zone.totalQuantity > 0 && zone.soldQuantity >= zone.totalQuantity;
            const available = zone.totalQuantity - zone.soldQuantity;

            return (
              <button
                key={zone.id}
                onClick={() => !isSoldOut && proceedWithZone(zone)}
                disabled={isSoldOut}
                className={`p-4 rounded-xl border flex flex-col items-start text-left transition-all ${
                  isSoldOut
                    ? 'opacity-50 border-border/20 cursor-not-allowed bg-[#1a1a1a]'
                    : 'border-border/30 hover:border-primary/50 hover:bg-[#222] cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-3 mb-2 w-full">
                  <div
                    className="w-4 h-4 rounded-full flex-shrink-0"
                    style={{ backgroundColor: zone.colorCode || '#666' }}
                  />
                  <span className="font-semibold text-foreground truncate">
                    {zone.name}
                  </span>
                </div>
                <div className="text-sm text-muted-foreground w-full flex justify-between items-center mt-2">
                  <span className="font-medium text-foreground">
                    {new Intl.NumberFormat('vi-VN', {
                      style: 'currency',
                      currency: 'VND',
                    }).format(zone.price)}
                  </span>
                  <span>
                    {isSoldOut ? (
                      <span className="text-destructive font-medium px-2 py-1 bg-destructive/10 rounded">
                        Hết vé
                      </span>
                    ) : (
                      <span className="text-emerald-500 font-medium px-2 py-1 bg-emerald-500/10 rounded">
                        Còn {available > 0 ? available : 'vé'}
                      </span>
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {selectedStandingZone && (
        <StandingTicketModal
          zone={selectedStandingZone}
          onClose={() => setSelectedStandingZone(null)}
        />
      )}
    </div>
  );
}
