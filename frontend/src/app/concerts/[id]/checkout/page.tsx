'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { OrderSummary } from '@/components/checkout/OrderSummary';
import { PaymentMethods } from '@/components/checkout/PaymentMethods';
import { useSeatStore } from '@/store/useSeatStore';
import { ShieldCheck } from 'lucide-react';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

export default function CheckoutPage() {
  const router = useRouter();
  const { getTotalTickets } = useSeatStore();

  useEffect(() => {
    // If user lands here with empty cart, redirect back
    if (getTotalTickets() === 0) {
      router.push('/concerts/1');
    }
  }, [getTotalTickets, router]);

  if (getTotalTickets() === 0) return null;

  return (
    <ProtectedRoute>
      <main className="min-h-screen bg-[#121212] p-4 lg:p-12">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold text-foreground mb-8 text-center md:text-left">
            Secure Checkout
          </h1>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            {/* Left Column: Order Summary */}
            <div className="flex flex-col gap-6">
              <OrderSummary />
              <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium justify-center lg:justify-start">
                <ShieldCheck className="w-4 h-4" />
                <span>
                  Your transaction is encrypted and secure. Powered by TicketBox
                  Pay.
                </span>
              </div>
            </div>

            {/* Right Column: Payment Methods */}
            <div className="flex flex-col">
              <PaymentMethods />
            </div>
          </div>
        </div>
      </main>
    </ProtectedRoute>
  );
}
