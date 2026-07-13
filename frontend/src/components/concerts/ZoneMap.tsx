import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSeatStore, ZoneDefinition } from '@/store/useSeatStore';
import { StandingTicketModal } from './StandingTicketModal';
import {
  getEventZones,
  ZoneData,
  getEventDetails,
  EventDetailsData,
} from '@/lib/api/events';
import { toast } from 'sonner';
import { SvgMapRenderer } from '../common/SvgMapRenderer';
import { toFrontendAssetUrl } from '@/lib/api/upload';

export function ZoneMap({ eventId }: { eventId: string }) {
  const router = useRouter();
  const { setMaxTicketsPerOrder } = useSeatStore();
  const [zones, setZones] = useState<ZoneData[]>([]);
  const [event, setEvent] = useState<EventDetailsData | null>(null);
  const [selectedStandingZone, setSelectedStandingZone] =
    useState<ZoneDefinition | null>(null);

  useEffect(() => {
    if (eventId) {
      getEventZones(eventId)
        .then((data) => setZones(data))
        .catch(console.error);
      getEventDetails(eventId)
        .then((data) => setEvent(data))
        .catch(console.error);
    }
  }, [eventId]);

  const normalizeRef = (value?: string | null) =>
    (value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

  // Enhanced Mapping: Try to match by svgRef, then try fallback to code/name
  const getZoneBySvgRef = (svgRef: string) => {
    const directMatch = zones.find((z) => z.svgRef === svgRef);
    if (directMatch) return directMatch;

    const normalizedSvgRef = normalizeRef(svgRef);
    const normalizedMatch = zones.find(
      (z) =>
        normalizeRef(z.svgRef) === normalizedSvgRef ||
        normalizeRef(z.code) === normalizedSvgRef ||
        normalizeRef(z.name) === normalizedSvgRef,
    );
    if (normalizedMatch) return normalizedMatch;

    // Fallback logic
    const keyword = svgRef.replace('zone_', '').toLowerCase();
    return zones.find(
      (z) =>
        z.code.toLowerCase().includes(keyword) ||
        z.name.toLowerCase().includes(keyword),
    );
  };

  const proceedWithZone = (zone: ZoneData) => {
    setMaxTicketsPerOrder(zone.maxPerUser);

    if (zone.type === 'STANDING') {
      setSelectedStandingZone({
        id: zone.id,
        name: zone.name,
        type: 'STANDING',
        price: zone.price,
        color: zone.colorCode || '#d946ef',
        maxPerUser: zone.maxPerUser,
      });
    } else {
      router.push(`/events/${eventId}/zones/${zone.id}`);
    }
  };

  const handleZoneClick = (svgRef: string) => {
    const zone = getZoneBySvgRef(svgRef);
    if (!zone) {
      toast.error('Khu vực này không mở bán cho sự kiện này!');
      return;
    }

    // Ngăn chặn bấm nếu hết vé
    if (zone.totalQuantity > 0 && zone.soldQuantity >= zone.totalQuantity) {
      toast.error('Khu vực này đã hết vé!');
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
      <div className="w-full bg-[#1a1a1a] rounded-xl border border-border/10 flex items-center justify-center p-4 relative min-h-[400px] lg:min-h-[500px]">
        {event?.seatMapUrl ? (
          <SvgMapRenderer
            svgUrl={toFrontendAssetUrl(event.seatMapUrl)}
            dataRefAttribute="data-zone-ref"
            onItemClick={handleZoneClick}
            getItemStyle={(refId) => {
              const zone = getZoneBySvgRef(refId);
              if (!zone) {
                return {
                  opacity: 0.2,
                  cursor: 'not-allowed',
                  fill: '#333333',
                };
              }
              const isSoldOut =
                zone.totalQuantity > 0 &&
                zone.soldQuantity >= zone.totalQuantity;
              return {
                fill: zone.colorCode || '#666',
                opacity: isSoldOut ? 0.5 : 1,
                cursor: isSoldOut ? 'not-allowed' : 'pointer',
              };
            }}
          />
        ) : (
          <div className="text-muted-foreground text-center p-8 bg-[#222] rounded-lg border border-dashed border-border/50">
            Sự kiện này chưa có sơ đồ tĩnh (seat_map_url). Vui lòng chọn phân
            khu từ danh sách bên dưới.
          </div>
        )}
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
