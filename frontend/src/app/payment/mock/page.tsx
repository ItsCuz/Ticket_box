'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { CreditCard, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { axiosInstance } from '@/lib/axios';

function MockGatewayContent() {
  const searchParams = useSearchParams();
  const provider = searchParams.get('provider') || 'UNKNOWN';
  const orderId = searchParams.get('orderId') || '';
  const amount = searchParams.get('amount') || '0';
  const concertId = searchParams.get('concertId') || '';

  const [isProcessing, setIsProcessing] = useState(false);

  const handleAction = async (status: 'SUCCESS' | 'FAILED') => {
    if (!orderId) {
      toast.error('Missing order ID');
      return;
    }

    setIsProcessing(true);

    try {
      // Send webhook to backend using axiosInstance
      const response = await axiosInstance.post(
        `/payments/webhook/${provider.toLowerCase()}`,
        {
          orderId,
          status,
        },
      );

      if (!response.data?.success) {
        throw new Error('Webhook failed');
      }

      // Redirect back to our app return page
      // Using window.location.href to simulate real external redirect back
      window.location.href = `/payment/return?orderId=${orderId}&status=${status}&concertId=${concertId}`;
    } catch {
      toast.error('Failed to process mock payment');
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f2f5] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-center">
          <div className="bg-white/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
            <CreditCard className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            {provider} Sandbox
          </h1>
          <p className="text-blue-100 mt-2 text-sm">Mock Payment Environment</p>
        </div>

        <div className="p-8">
          <div className="space-y-4 mb-8">
            <div className="flex justify-between items-center py-3 border-b border-gray-100">
              <span className="text-gray-500 font-medium">Order ID</span>
              <span className="font-mono text-gray-900 font-semibold">
                {orderId || 'N/A'}
              </span>
            </div>
            <div className="flex justify-between items-center py-3 border-b border-gray-100">
              <span className="text-gray-500 font-medium">Amount</span>
              <span className="text-xl font-bold text-gray-900">
                {Number(amount).toLocaleString()} VND
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <Button
              className="w-full bg-green-600 hover:bg-green-700 text-white font-bold h-12 text-lg flex items-center gap-2"
              onClick={() => handleAction('SUCCESS')}
              disabled={isProcessing}
            >
              {isProcessing ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
              Simulate Success
            </Button>

            <Button
              variant="outline"
              className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 font-bold h-12 text-lg flex items-center gap-2"
              onClick={() => handleAction('FAILED')}
              disabled={isProcessing}
            >
              {isProcessing ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <XCircle className="w-5 h-5" />
              )}
              Simulate Failure
            </Button>
          </div>
        </div>

        <div className="bg-gray-50 p-4 text-center text-xs text-gray-500">
          This is a mock page. No real money will be charged.
        </div>
      </div>
    </div>
  );
}

export default function MockPaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          Loading...
        </div>
      }
    >
      <MockGatewayContent />
    </Suspense>
  );
}
