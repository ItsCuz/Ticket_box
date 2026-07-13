import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSeatStore } from '@/store/useSeatStore';
import { Clock, Armchair, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getUserTicketLimit } from '@/lib/api/orders';

const ZONE_COLORS: Record<string, string> = {
  SVIP: '#f472b6',
  VIP: '#a78bfa',
  GA: '#60a5fa',
  DELUXE: '#f97316',
};

export function SeatCartSidebar() {
  const router = useRouter();
  const params = useParams();
  const concertId = params.id as string;
  const routeZoneId =
    typeof params.zoneId === 'string' ? params.zoneId : undefined;
  const {
    selectedSeats,
    removeSeat,
    standingTickets,
    removeStandingTickets,
    getTotalTickets,
    maxTicketsPerOrder,
    timeLeft,
    isExpired,
    tick,
    clearCart,
    resetTimer,
    setMaxTicketsPerOrder,
  } = useSeatStore();

  // Fetch dynamic user limit
  useEffect(() => {
    if (concertId) {
      const activeTicketTypeIds = Array.from(
        new Set([
          ...(routeZoneId ? [routeZoneId] : []),
          ...selectedSeats.map((seat) => seat.zoneId),
          ...standingTickets.map((ticket) => ticket.zoneId),
        ]),
      );

      const limitRequests =
        activeTicketTypeIds.length > 0
          ? activeTicketTypeIds.map((ticketTypeId) =>
              getUserTicketLimit(concertId, ticketTypeId),
            )
          : [getUserTicketLimit(concertId)];

      Promise.all(limitRequests)
        .then((responses) => {
          const remainingLimits = responses
            .filter((res) => res.success && res.data)
            .map((res) =>
              Math.max(0, res.data.maxAllowed - res.data.purchased),
            );

          if (remainingLimits.length > 0) {
            setMaxTicketsPerOrder(Math.min(...remainingLimits));
          }
        })
        .catch(console.warn);
    }
  }, [
    concertId,
    routeZoneId,
    selectedSeats,
    setMaxTicketsPerOrder,
    standingTickets,
  ]);

  // Timer tick
  useEffect(() => {
    const interval = setInterval(() => {
      tick();
    }, 1000);
    return () => clearInterval(interval);
  }, [tick]);

  const handleExpireConfirm = () => {
    clearCart();
    resetTimer();
    router.push(`/events/${concertId}`);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const seatsSubtotal = selectedSeats.reduce(
    (sum, seat) => sum + seat.price,
    0,
  );
  const standingSubtotal = standingTickets.reduce(
    (sum, t) => sum + t.price * t.quantity,
    0,
  );
  const subtotal = seatsSubtotal + standingSubtotal;

  const serviceFee = subtotal * 0.1;
  const total = subtotal + serviceFee;
  const totalTickets = getTotalTickets();

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(value);
  };

  return (
    <div className="flex flex-col h-full bg-background lg:bg-[#1a1a1a]/50 rounded-xl lg:border border-border/10 overflow-hidden">
      {/* Timer Banner */}
      <div
        className={`p-4 flex items-center justify-between font-medium shrink-0 transition-colors ${timeLeft < 60 ? 'bg-destructive/90 text-white' : 'bg-[#fcd34d] text-yellow-900'}`}
      >
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5" />
          <span className="text-sm">Tickets are reserved for:</span>
        </div>
        <span className="font-bold text-lg">{formatTime(timeLeft)}</span>
      </div>

      <div className="p-6 flex flex-col flex-1 min-h-0">
        <div className="flex justify-between items-end mb-6 shrink-0">
          <h3 className="text-xs font-bold text-muted-foreground tracking-wider uppercase">
            Your Cart
          </h3>
          <span className="text-xs font-medium bg-muted px-2 py-1 rounded-md">
            {totalTickets}/{maxTicketsPerOrder} Limit
          </span>
        </div>

        {/* Selected Items List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 mb-6 pr-2 min-h-0">
          {totalTickets === 0 ? (
            <div className="h-40 flex flex-col items-center justify-center border-2 border-dashed border-border/20 rounded-xl text-muted-foreground">
              <Armchair className="w-8 h-8 mb-2 opacity-50" />
              <p className="text-sm">Select zones or seats</p>
            </div>
          ) : (
            <>
              {/* Standing Tickets */}
              {standingTickets.map((ticket) => (
                <div
                  key={ticket.zoneId}
                  className="flex items-center justify-between p-4 bg-background/50 border border-border/20 rounded-xl group hover:border-border/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center bg-muted/30 shrink-0"
                      style={{ color: ticket.color }}
                    >
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <p
                        className="text-sm font-semibold"
                        style={{ color: ticket.color }}
                      >
                        {ticket.zoneName}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {ticket.quantity} × {formatCurrency(ticket.price)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0 ml-2">
                    <span className="font-bold text-foreground">
                      {formatCurrency(ticket.price * ticket.quantity)}
                    </span>
                    <button
                      onClick={() => removeStandingTickets(ticket.zoneId)}
                      className="text-xs text-muted-foreground hover:text-destructive flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}

              {/* Seated Tickets */}
              {selectedSeats.map((seat) => (
                <div
                  key={seat.id}
                  className="flex items-center justify-between p-4 bg-background/50 border border-border/20 rounded-xl group hover:border-border/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center bg-muted/30 shrink-0"
                      style={{ color: ZONE_COLORS[seat.zone] || '#fff' }}
                    >
                      <Armchair className="w-5 h-5" />
                    </div>
                    <div>
                      <p
                        className="text-sm font-semibold"
                        style={{ color: ZONE_COLORS[seat.zone] || '#fff' }}
                      >
                        {seat.seatCode}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatCurrency(seat.price)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0 ml-2">
                    <span className="font-bold text-foreground">
                      {formatCurrency(seat.price)}
                    </span>
                    <button
                      onClick={() => removeSeat(seat.id)}
                      className="text-xs text-muted-foreground hover:text-destructive flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Price Summary */}
        <div className="pt-6 border-t border-border/20 space-y-3 mb-6 shrink-0">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-medium text-foreground">
              {formatCurrency(subtotal)}
            </span>
          </div>
          <div className="flex justify-between text-sm mt-3">
            <span className="text-muted-foreground">Service Fee (10%)</span>
            <span className="font-medium text-foreground">
              {formatCurrency(serviceFee)}
            </span>
          </div>
          <div className="flex justify-between items-end mt-6 pt-6 border-t border-border/10">
            <span className="font-bold text-foreground">Total Amount</span>
            <span className="text-2xl font-bold text-primary">
              {formatCurrency(total)}
            </span>
          </div>
        </div>

        {/* Checkout CTA */}
        <div className="shrink-0">
          <Button
            className="w-full py-7 text-lg font-bold bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 border-none shadow-[0_0_20px_rgba(236,72,153,0.3)] hover:shadow-[0_0_30px_rgba(236,72,153,0.5)] transition-all duration-300"
            disabled={totalTickets === 0}
            onClick={() => router.push(`/events/${concertId}/checkout`)}
          >
            Proceed to Checkout
          </Button>
          <p className="text-center text-xs text-muted-foreground mt-4 leading-relaxed">
            No hidden costs. Secure payment powered
            <br />
            by TicketBox Pay.
          </p>
        </div>
      </div>

      {/* Expiration Modal */}
      {isExpired && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-[#1a1a1a] border border-border/20 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl p-8 flex flex-col items-center text-center animate-in zoom-in-95 duration-300">
            <div className="w-16 h-16 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mb-6">
              <Clock className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-2">
              Session Expired
            </h3>
            <p className="text-muted-foreground mb-8 text-sm leading-relaxed">
              Your reservation time has ended and your selected tickets have
              been released. Please start a new session to purchase tickets.
            </p>
            <Button
              className="w-full py-6 text-base font-bold bg-foreground text-background hover:bg-muted-foreground"
              onClick={handleExpireConfirm}
            >
              Back to Concert
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
