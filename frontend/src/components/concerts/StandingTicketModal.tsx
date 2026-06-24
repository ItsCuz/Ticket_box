import { useState } from 'react';
import { ZoneDefinition, useSeatStore } from '@/store/useSeatStore';
import { X, Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  zone: ZoneDefinition;
  onClose: () => void;
}

export function StandingTicketModal({ zone, onClose }: Props) {
  const {
    addStandingTickets,
    getTotalTickets,
    maxTicketsPerOrder,
    standingTickets,
  } = useSeatStore();

  // Initialize with existing quantity if already in cart
  const existingSelection = standingTickets.find((t) => t.zoneId === zone.id);
  const initialQty = existingSelection ? existingSelection.quantity : 1;

  const [quantity, setQuantity] = useState(initialQty);

  const currentTotal = getTotalTickets();
  const availableSlots =
    maxTicketsPerOrder -
    (currentTotal - (existingSelection ? existingSelection.quantity : 0));
  const maxAllowed = Math.min(maxTicketsPerOrder, availableSlots);

  const handleAdd = () => {
    addStandingTickets({
      zoneId: zone.id,
      zoneName: zone.name,
      price: zone.price,
      color: zone.color,
      quantity,
    });
    onClose();
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(value);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#1a1a1a] border border-border/20 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
        <div
          className="p-4 border-b border-border/20 flex items-center justify-between"
          style={{ backgroundColor: `${zone.color}20` }}
        >
          <div>
            <h3 className="font-bold text-lg" style={{ color: zone.color }}>
              {zone.name}
            </h3>
            <p className="text-xs text-muted-foreground uppercase tracking-widest">
              Standing Zone
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 bg-black/20 hover:bg-black/40 rounded-full transition-colors text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <span className="text-muted-foreground">Price</span>
            <span className="font-bold text-lg">
              {formatCurrency(zone.price)}
            </span>
          </div>

          <div className="flex flex-col gap-2 mb-8">
            <div className="flex justify-between items-center">
              <span className="text-foreground font-medium">Quantity</span>
              <div className="flex items-center gap-4 bg-background border border-border/20 rounded-lg p-1">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  className="p-2 hover:bg-muted rounded-md disabled:opacity-50 transition-colors text-foreground"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-4 text-center font-bold text-foreground">
                  {quantity}
                </span>
                <button
                  onClick={() =>
                    setQuantity((q) => Math.min(maxAllowed, q + 1))
                  }
                  disabled={quantity >= maxAllowed}
                  className="p-2 hover:bg-muted rounded-md disabled:opacity-50 transition-colors text-foreground"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
            {maxAllowed === 0 && (
              <p className="text-xs text-destructive text-right mt-1">
                You have reached the limit of {maxTicketsPerOrder} tickets per
                order.
              </p>
            )}
          </div>

          <Button
            className="w-full py-6 text-base font-bold"
            style={{ backgroundColor: zone.color, color: '#fff' }}
            onClick={handleAdd}
            disabled={maxAllowed === 0 && !existingSelection}
          >
            Add to Cart - {formatCurrency(zone.price * quantity)}
          </Button>
        </div>
      </div>
    </div>
  );
}
