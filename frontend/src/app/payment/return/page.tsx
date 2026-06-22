'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

function PaymentReturnContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const status = searchParams.get('status');
  const orderId = searchParams.get('orderId');
  const concertId = searchParams.get('concertId');

  useEffect(() => {
    const redirectUrl = concertId
      ? `/concerts/${concertId}`
      : '/profile/account';

    if (status === 'SUCCESS') {
      toast.success('Payment completed successfully!');
      router.push(redirectUrl);
    } else {
      toast.error('Payment failed or cancelled.');
      router.push(redirectUrl);
    }
  }, [status, orderId, concertId, router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#121212]">
      <Loader2 className="w-12 h-12 text-[#7C3AED] animate-spin mb-4" />
      <h2 className="text-xl font-bold text-white">
        Processing payment result...
      </h2>
      <p className="text-muted-foreground mt-2">
        Please do not close this window.
      </p>
    </div>
  );
}

export default function PaymentReturnPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          Loading...
        </div>
      }
    >
      <PaymentReturnContent />
    </Suspense>
  );
}
