'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { OrderSummary } from '@/components/checkout/OrderSummary';
import { PaymentMethods } from '@/components/checkout/PaymentMethods';
import { useSeatStore } from '@/store/useSeatStore';
import { ShieldCheck, Clock, Loader2, AlertTriangle } from 'lucide-react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { axiosInstance } from '@/lib/axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { generateUUID } from '@/lib/utils';
export default function CheckoutPage() {
  const router = useRouter();
  const params = useParams();
  const concertId = params.id as string;
  const {
    getTotalTickets,
    selectedSeats,
    standingTickets,
    timeLeft,
    isExpired,
    tick,
    resetTimer,
  } = useSeatStore();
  const [orderId, setOrderId] = useState<string | null>(null);
  const [isCreatingOrder, setIsCreatingOrder] = useState(true);
  const [orderError, setOrderError] = useState<string | null>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (getTotalTickets() === 0) {
      router.push(`/events/${concertId}`);
      return;
    }

    const createOrder = async () => {
      if (initialized.current) return;
      initialized.current = true;

      try {
        let allSeatIds = selectedSeats.map((s) => s.id);

        // Fetch available seats for standing tickets
        if (standingTickets.length > 0) {
          for (const ticket of standingTickets) {
            const seatsResponse = await axiosInstance.get(
              `/public/events/${concertId}/zones/${ticket.zoneId}/seats`,
            );
            const seatsData = Array.isArray(seatsResponse.data)
              ? seatsResponse.data
              : seatsResponse.data?.data || [];
            const availableSeats = seatsData.filter(
              (s: { status: string; id: string }) => s.status === 'AVAILABLE',
            );
            if (availableSeats.length < ticket.quantity) {
              throw new Error(
                `Not enough tickets available for ${ticket.zoneName}`,
              );
            }
            const selectedStandingSeats = availableSeats
              .slice(0, ticket.quantity)
              .map((s: { status: string; id: string }) => s.id);
            allSeatIds = [...allSeatIds, ...selectedStandingSeats];
          }
        }

        if (allSeatIds.length === 0)
          throw new Error('No valid tickets selected');

        const idempotencyKey = generateUUID();

        const response = await axiosInstance.post(
          '/orders',
          {
            concertId,
            seatIds: allSeatIds,
          },
          {
            headers: {
              'Idempotency-Key': idempotencyKey,
            },
          },
        );

        if (response.data?.success) {
          setOrderId(response.data.data.id);
          resetTimer();
        } else {
          throw new Error('Failed to create order');
        }
      } catch (error) {
        const err = error as {
          response?: { data?: { message?: string }; status?: number };
          message?: string;
        };
        const backendMsg = err?.response?.data?.message;
        const errorMsg =
          backendMsg || err?.message || 'Could not reserve seats.';
        // Use console.warn to avoid triggering Next.js error overlay
        console.warn(
          '[Checkout] Order creation failed:',
          errorMsg,
          err?.response?.status,
          err?.response?.data,
        );
        setOrderError(errorMsg);
        toast.error(errorMsg);
      } finally {
        setIsCreatingOrder(false);
      }
    };

    createOrder();
  }, [
    getTotalTickets,
    router,
    concertId,
    selectedSeats,
    standingTickets,
    resetTimer,
  ]);

  useEffect(() => {
    if (isCreatingOrder) return;

    const interval = setInterval(() => {
      tick();
    }, 1000);

    return () => clearInterval(interval);
  }, [tick, isCreatingOrder]);

  useEffect(() => {
    if (isExpired) {
      toast.error('Session expired. Seats have been released.');
      router.push(`/events/${concertId}`);
    }
  }, [isExpired, router, concertId]);

  if (getTotalTickets() === 0) return null;

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <ProtectedRoute>
      <main className="min-h-screen bg-[#121212] p-4 lg:p-12">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
            <h1 className="text-3xl font-bold text-foreground text-center md:text-left">
              Secure Checkout
            </h1>

            {!isCreatingOrder && !isExpired && !orderError && (
              <div className="flex items-center gap-2 bg-red-500/10 text-red-500 px-4 py-2 rounded-full font-mono text-lg font-bold mx-auto md:mx-0">
                <Clock className="w-5 h-5" />
                <span>{formatTime(timeLeft)}</span>
              </div>
            )}
          </div>

          {isCreatingOrder ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="w-12 h-12 text-[#7C3AED] animate-spin mb-4" />
              <p className="text-muted-foreground text-lg">
                Reserving your seats...
              </p>
            </div>
          ) : orderError ? (
            <div className="flex flex-col items-center justify-center py-20 gap-6">
              <div className="w-16 h-16 bg-destructive/10 text-destructive rounded-full flex items-center justify-center">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <div className="text-center">
                <h2 className="text-xl font-bold text-foreground mb-2">
                  Reservation Failed
                </h2>
                <p className="text-muted-foreground max-w-md">{orderError}</p>
              </div>
              <Button
                className="px-8 py-6 text-base font-bold"
                onClick={() => router.push(`/events/${concertId}`)}
              >
                Back to Concert
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
              <div className="flex flex-col gap-6">
                <OrderSummary />
                <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium justify-center lg:justify-start">
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    Your transaction is encrypted and secure. Powered by
                    TicketBox Pay.
                  </span>
                </div>
              </div>

              <div className="flex flex-col">
                {orderId && <PaymentMethods orderId={orderId} />}
              </div>
            </div>
          )}
        </div>
      </main>
    </ProtectedRoute>
  );
}
