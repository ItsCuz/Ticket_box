import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ZoneDefinition } from '@/store/useSeatStore';
import { StandingTicketModal } from './StandingTicketModal';

const ZONES: ZoneDefinition[] = [
  // Standing Zones
  {
    id: 'fz1',
    name: 'FAN ZONE 1',
    type: 'STANDING',
    price: 280,
    color: '#d946ef',
  }, // Mock price 280 for $280
  {
    id: 'fz2',
    name: 'FAN ZONE 2',
    type: 'STANDING',
    price: 280,
    color: '#d946ef',
  },
  { id: 'ga1', name: 'GA 1', type: 'STANDING', price: 150, color: '#eab308' },
  { id: 'ga2', name: 'GA 2', type: 'STANDING', price: 150, color: '#eab308' },
  // Seating Zones
  { id: 'vip1', name: 'VIP 1', type: 'SEATED', price: 340, color: '#14b8a6' },
  { id: 'vip2', name: 'VIP 2', type: 'SEATED', price: 340, color: '#14b8a6' },
  { id: 'svip', name: 'SVIP', type: 'SEATED', price: 460, color: '#3b82f6' },
  {
    id: 'deluxe',
    name: 'DELUXE',
    type: 'SEATED',
    price: 200,
    color: '#f97316',
  },
];

export function ZoneMap() {
  const router = useRouter();
  const [selectedStandingZone, setSelectedStandingZone] =
    useState<ZoneDefinition | null>(null);

  const handleZoneClick = (zoneId: string) => {
    const zone = ZONES.find((z) => z.id === zoneId);
    if (!zone) return;

    if (zone.type === 'STANDING') {
      setSelectedStandingZone(zone);
    } else {
      router.push(`/concerts/1/zones/${zone.id}`);
    }
  };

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
            onClick={() => handleZoneClick('fz1')}
            className="cursor-pointer hover:opacity-80 transition-opacity"
            style={{ transformOrigin: '345px 180px' }}
          >
            <rect
              x="260"
              y="130"
              width="130"
              height="180"
              rx="12"
              fill="#d946ef"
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
            onClick={() => handleZoneClick('fz2')}
            className="cursor-pointer hover:opacity-80 transition-opacity"
          >
            <rect
              x="410"
              y="130"
              width="130"
              height="180"
              rx="12"
              fill="#d946ef"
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
            onClick={() => handleZoneClick('ga1')}
            className="cursor-pointer hover:opacity-80 transition-opacity"
          >
            <rect
              x="110"
              y="130"
              width="130"
              height="180"
              rx="12"
              fill="#eab308"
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
            onClick={() => handleZoneClick('ga2')}
            className="cursor-pointer hover:opacity-80 transition-opacity"
          >
            <rect
              x="560"
              y="130"
              width="130"
              height="180"
              rx="12"
              fill="#eab308"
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
            onClick={() => handleZoneClick('svip')}
            className="cursor-pointer hover:opacity-80 transition-opacity"
          >
            <rect
              x="260"
              y="330"
              width="280"
              height="80"
              rx="12"
              fill="#3b82f6"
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
            onClick={() => handleZoneClick('vip1')}
            className="cursor-pointer hover:opacity-80 transition-opacity"
          >
            <path
              d="M 90 130 Q 30 250 90 400 L 150 380 Q 100 250 150 130 Z"
              fill="#14b8a6"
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
            onClick={() => handleZoneClick('vip2')}
            className="cursor-pointer hover:opacity-80 transition-opacity"
          >
            <path
              d="M 710 130 Q 770 250 710 400 L 650 380 Q 700 250 650 130 Z"
              fill="#14b8a6"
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
            onClick={() => handleZoneClick('deluxe')}
            className="cursor-pointer hover:opacity-80 transition-opacity"
          >
            <path
              d="M 180 430 Q 400 550 620 430 L 590 380 Q 400 480 210 380 Z"
              fill="#f97316"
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
