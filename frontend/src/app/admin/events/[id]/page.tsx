'use client';

import React from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, PauseCircle, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { EventManagementTabs } from '@/components/admin/events/EventManagementTabs';

export default function EventManagementDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const handleSuspend = () => {
    toast.warning(`Đã tạm ngưng bán vé cho sự kiện ${id}`);
  };

  const handleCancel = () => {
    const confirm = window.confirm(
      'Bạn có chắc chắn muốn hủy sự kiện này? Hành động này không thể hoàn tác và sẽ kích hoạt quy trình hoàn tiền tự động.',
    );
    if (confirm) {
      toast.error(`Đã hủy khẩn cấp sự kiện ${id}!`);
      router.push('/admin/events');
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] -m-6 relative">
      {/* Sticky Top Header / Action Bar */}
      <div className="h-20 border-b border-gray-800 bg-[#0B0F19] px-6 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/events"
            className="p-2 rounded-full hover:bg-gray-800 text-gray-400 transition-colors"
          >
            <ChevronLeft size={20} />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-gray-100">
                Event Management: {id}
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-[0_0_8px_rgba(16,185,129,0.2)]">
                ON_SALE
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-0.5">
              Active event. Monitor analytics and manage sales.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleSuspend}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium bg-yellow-500/10 text-yellow-500 border border-yellow-500/50 hover:bg-yellow-500 hover:text-black transition-all shadow-[0_0_10px_rgba(234,179,8,0.1)] hover:shadow-[0_0_15px_rgba(234,179,8,0.5)]"
          >
            <PauseCircle size={18} />
            Suspend Sales
          </button>
          <button
            onClick={handleCancel}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium bg-red-600 text-white border border-red-500 hover:bg-red-500 transition-all shadow-[0_0_10px_rgba(220,38,38,0.4)] hover:shadow-[0_0_15px_rgba(220,38,38,0.8)]"
          >
            <Trash2 size={18} />
            Cancel Event
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto px-6 pb-10">
        <div className="max-w-7xl mx-auto">
          <EventManagementTabs />
        </div>
      </div>
    </div>
  );
}
