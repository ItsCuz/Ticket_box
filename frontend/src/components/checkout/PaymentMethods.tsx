import { useState } from 'react';
import { Wallet, ShieldCheck, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSeatStore } from '@/store/useSeatStore';
import { axiosInstance } from '@/lib/axios';
import { toast } from 'sonner';
import { generateUUID } from '@/lib/utils';
interface PaymentMethodsProps {
  orderId: string;
}

export function PaymentMethods({ orderId }: PaymentMethodsProps) {
  const [method, setMethod] = useState<'momo' | 'vnpay'>('momo');
  const [isProcessing, setIsProcessing] = useState(false);
  const { getTotalTickets, clearCart } = useSeatStore();

  const handlePay = async () => {
    setIsProcessing(true);

    try {
      const idempotencyKey = generateUUID();
      const response = await axiosInstance.post(
        '/payments/initiate',
        {
          orderId,
          provider: method.toUpperCase(),
          amount: getTotalTickets() * 500000, // In a real app we'd get the actual amount from order
        },
        {
          headers: {
            'idempotency-key': idempotencyKey,
          },
        },
      );

      console.log('Payment initiate response:', response.data);

      if (
        response.data?.success &&
        response.data.data.status === 'REDIRECT' &&
        response.data.data.redirectUrl
      ) {
        clearCart();
        window.location.href = response.data.data.redirectUrl;
      } else if (
        response.data?.success &&
        response.data.data.status === 'RECONCILE_PENDING'
      ) {
        toast.info(
          response.data.data.message ||
            'Payment is pending. Please wait for confirmation.',
        );
        setIsProcessing(false);
      } else if (
        response.data?.success &&
        response.data.data.status === 'FAILED'
      ) {
        throw new Error(
          response.data.data.message || 'Payment gateway rejected the request.',
        );
      } else {
        throw new Error('Failed to initiate payment');
      }
    } catch (error) {
      const err = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      console.error('Payment initiation error:', err?.response?.data || err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Could not connect to payment gateway. Please try again.';
      toast.error(msg);
      setIsProcessing(false);
    }
  };

  return (
    <div className="bg-[#1a1a1a] rounded-2xl p-6 md:p-8 shadow-xl border border-border/10 flex flex-col h-full">
      <div className="flex items-center gap-3 mb-8">
        <Wallet className="w-5 h-5 text-muted-foreground" />
        <h2 className="text-lg font-bold text-foreground">Payment Methods</h2>
      </div>

      <div className="space-y-4 mb-10 flex-grow">
        {/* MoMo Option */}
        <div
          onClick={() => setMethod('momo')}
          className={`flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all ${method === 'momo' ? 'border-[#a50064] bg-[#a50064]/5' : 'border-border/20 hover:border-border/50'}`}
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#a50064] flex items-center justify-center shrink-0">
              <span className="text-white font-bold text-xs tracking-tighter">
                MoMo
              </span>
            </div>
            <div>
              <p className="font-bold text-foreground">MoMo Wallet</p>
              <p className="text-xs text-muted-foreground font-medium">
                Instant payment with MoMo App
              </p>
            </div>
          </div>
          <div
            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${method === 'momo' ? 'border-[#a50064]' : 'border-muted-foreground'}`}
          >
            {method === 'momo' && (
              <div className="w-2.5 h-2.5 bg-[#a50064] rounded-full" />
            )}
          </div>
        </div>

        {/* VNPAY Option */}
        <div
          onClick={() => setMethod('vnpay')}
          className={`flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all ${method === 'vnpay' ? 'border-[#005baa] bg-[#005baa]/5' : 'border-border/20 hover:border-border/50'}`}
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-white flex items-center justify-center shrink-0">
              <span className="text-[#005baa] font-black text-xs">VNPAY</span>
            </div>
            <div>
              <p className="font-bold text-foreground">VNPAY</p>
              <p className="text-xs text-muted-foreground font-medium">
                Credit/Debit card or Bank account
              </p>
            </div>
          </div>
          <div
            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${method === 'vnpay' ? 'border-[#005baa]' : 'border-muted-foreground'}`}
          >
            {method === 'vnpay' && (
              <div className="w-2.5 h-2.5 bg-[#005baa] rounded-full" />
            )}
          </div>
        </div>
      </div>

      <div className="mt-auto">
        <Button
          className="w-full py-7 text-lg font-bold bg-gradient-to-r from-pink-400 to-pink-600 hover:from-pink-500 hover:to-pink-700 text-white border-none shadow-[0_0_20px_rgba(244,114,182,0.4)] transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed"
          onClick={handlePay}
          disabled={isProcessing || getTotalTickets() === 0}
        >
          {isProcessing ? (
            <span className="flex items-center gap-2">Processing...</span>
          ) : (
            <span className="flex items-center gap-2">
              Pay Now <ArrowRight className="w-5 h-5" />
            </span>
          )}
        </Button>

        <div className="flex items-center justify-end gap-1.5 mt-4 opacity-50">
          <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground">
            Protected by reCAPTCHA
          </span>
          <ShieldCheck className="w-3 h-3 text-muted-foreground" />
        </div>
      </div>
    </div>
  );
}
