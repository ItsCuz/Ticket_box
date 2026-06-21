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

  // Mapping SVG ids to Database svg_refs
  const getZoneBySvgRef = (svgRef: string) =>
    zones.find((z) => z.svgRef === svgRef);

  const handleZoneClick = (svgRef: string) => {
    const zone = getZoneBySvgRef(svgRef);
    if (!zone) return;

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

  if (zones.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        Loading Map...
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full bg-[#121212] p-4 lg:p-8 rounded-xl border border-border/20">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-foreground">Select a Zone</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Click a colored block to proceed.
        </p>
      </div>

      <div className="flex-grow bg-[#1a1a1a] rounded-xl border border-border/10 flex items-center justify-center p-8 relative min-h-[500px]">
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

      {selectedStandingZone && (
        <StandingTicketModal
          zone={selectedStandingZone}
          onClose={() => setSelectedStandingZone(null)}
        />
      )}
    </div>
  );
}
