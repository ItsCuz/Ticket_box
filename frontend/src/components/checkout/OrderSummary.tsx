import Image from 'next/image';
import { useSeatStore } from '@/store/useSeatStore';
import { Ticket } from 'lucide-react';

export function OrderSummary() {
  const { selectedSeats, standingTickets } = useSeatStore();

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

  return (
    <div className="bg-[#1a1a1a] rounded-2xl overflow-hidden shadow-xl border border-border/10">
      {/* Hero Image */}
      <div className="relative h-64 w-full">
        <Image
          src="/images/concert_hero.png"
          alt="Anh Trai Say Hi"
          fill
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1a1a1a] via-[#1a1a1a]/40 to-transparent" />
        <div className="absolute bottom-6 left-6 right-6">
          <h2 className="text-2xl font-bold text-white mb-1">
            Anh Trai Say Hi
          </h2>
          <p className="text-xs font-bold tracking-widest text-primary uppercase">
            Live in Ho Chi Minh City
          </p>
        </div>
      </div>

      <div className="p-6 md:p-8">
        {/* Ticket List */}
        <div className="flex justify-between items-start mb-8 border-b border-border/10 pb-8">
          <div className="flex gap-4">
            <div className="mt-1 w-6 h-6 shrink-0 text-muted-foreground">
              <Ticket className="w-6 h-6" />
            </div>
            <div className="space-y-4">
              <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">
                Selected Tickets
              </p>

              {standingTickets.map((t) => (
                <div key={t.zoneId}>
                  <p
                    className="font-bold text-foreground"
                    style={{ color: t.color }}
                  >
                    {t.zoneName}
                  </p>
                  <p className="text-sm text-muted-foreground font-medium">
                    {t.quantity} Ticket(s)
                  </p>
                </div>
              ))}

              {selectedSeats.map((s) => (
                <div key={s.id}>
                  <p className="font-bold text-foreground">
                    Zone {s.zone}, Row {s.row}, Seat {s.number}
                  </p>
                  <p className="text-sm text-muted-foreground font-medium">
                    Standard Seated Ticket
                  </p>
                </div>
              ))}

              {standingTickets.length === 0 && selectedSeats.length === 0 && (
                <p className="text-sm text-muted-foreground italic">
                  No tickets selected.
                </p>
              )}
            </div>
          </div>
          <div className="text-right shrink-0 ml-4">
            <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">
              Date
            </p>
            <p className="font-bold text-foreground text-sm">Dec 24, 2024</p>
          </div>
        </div>

        {/* Price Breakdown */}
        <div className="space-y-4 mb-8">
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground font-medium">
              Ticket Price
            </span>
            <span className="font-bold text-foreground">
              ${subtotal.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground font-medium">
              Service Fee
            </span>
            <span className="font-bold text-foreground">
              ${serviceFee.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Total Box */}
        <div className="bg-[#2a2a2a] p-6 rounded-xl flex justify-between items-center shadow-inner">
          <span className="font-bold text-muted-foreground">
            Total Amount Due
          </span>
          <span className="text-2xl font-black text-foreground">
            ${total.toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
}
