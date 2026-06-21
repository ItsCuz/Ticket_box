'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  CalendarDays,
  MapPin,
  Download,
  Home,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSeatStore } from '@/store/useSeatStore';
import Image from 'next/image';

export default function PaymentSuccessPage() {
  const router = useRouter();
  const { clearCart, resetTimer } = useSeatStore();
  const [ticketId, setTicketId] = useState('');

  useEffect(() => {
    // Avoid synchronous setState in effect linter error
    setTimeout(() => {
      setTicketId(
        `TBX-${Math.random().toString(36).substring(2, 11).toUpperCase()}`,
      );
    }, 0);

    // Clear cart since order is complete
    clearCart();
    resetTimer();
  }, [clearCart, resetTimer]);

  // If someone lands here directly without generating an ID, wait a sec
  if (!ticketId) return null;

  return (
    <main className="min-h-screen bg-[#121212] p-4 lg:p-12 flex items-center justify-center">
      <div className="max-w-2xl w-full bg-[#1a1a1a] rounded-3xl overflow-hidden border border-border/10 shadow-2xl relative animate-in zoom-in-95 duration-500 fade-in">
        {/* Success Header */}
        <div className="bg-gradient-to-br from-emerald-500/20 to-emerald-900/20 p-12 flex flex-col items-center text-center border-b border-emerald-500/20">
          <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mb-6 animate-pulse">
            <CheckCircle2 className="w-12 h-12 text-emerald-500" />
          </div>
          <h1 className="text-3xl font-black text-white mb-2">
            Payment Successful!
          </h1>
          <p className="text-emerald-200/80">
            Your order has been confirmed and tickets are ready.
          </p>
        </div>

        {/* E-Ticket Preview */}
        <div className="p-8 md:p-12">
          <div className="flex flex-col md:flex-row items-center gap-8 mb-10 pb-10 border-b border-border/10">
            {/* QR Mock */}
            <div className="w-40 h-40 bg-white p-2 rounded-xl shrink-0 flex items-center justify-center shadow-lg relative">
              <Image
                src="/images/momo.png"
                alt="QR Code placeholder"
                fill
                className="object-cover p-4 opacity-20"
              />
              <div className="absolute inset-0 bg-[url('https://upload.wikimedia.org/wikipedia/commons/d/d0/QR_code_for_mobile_English_Wikipedia.svg')] bg-contain bg-center opacity-80" />
            </div>

            <div className="space-y-4 text-center md:text-left w-full">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                  Ticket ID
                </p>
                <p className="text-xl font-mono font-bold text-primary">
                  {ticketId}
                </p>
              </div>
              <div>
                <h3 className="text-xl font-bold text-foreground">
                  Anh Trai Say Hi: The Grand Finale
                </h3>
              </div>
              <div className="flex flex-col gap-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-2 justify-center md:justify-start">
                  <CalendarDays className="w-4 h-4" /> Dec 24, 2024 • 7:00 PM
                </div>
                <div className="flex items-center gap-2 justify-center md:justify-start">
                  <MapPin className="w-4 h-4" /> My Dinh Stadium, Hanoi
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              className="flex-1 py-6 bg-primary hover:bg-primary/90 text-white font-bold"
              onClick={() => window.print()}
            >
              <Download className="w-5 h-5 mr-2" /> Download E-Ticket
            </Button>
            <Button
              variant="outline"
              className="flex-1 py-6 font-bold"
              onClick={() => router.push('/customer/')}
            >
              <Home className="w-5 h-5 mr-2" /> Back to Home
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
