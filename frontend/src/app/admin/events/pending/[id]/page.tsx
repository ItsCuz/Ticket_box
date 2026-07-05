'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ChevronLeft, Check, X } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { EventApprovalTabs } from '@/components/admin/events/EventApprovalTabs';
import { RejectModal } from '@/components/admin/events/RejectModal';
import { updateAdminEventStatus } from '@/lib/api/admin/events';

export default function ApprovalDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [isRejectModalOpen, setRejectModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleApprove = async () => {
    setIsSubmitting(true);
    try {
      const response = await updateAdminEventStatus(id, 'PUBLISHED');
      if (response.data.status !== 'PUBLISHED') {
        throw new Error('Event status was not updated to PUBLISHED.');
      }

      toast.success(`Sự kiện ${id} đã được duyệt thành công!`);
      router.push('/admin/events/pending');
      router.refresh();
    } catch (error) {
      console.error(error);
      toast.error('Duyệt sự kiện thất bại. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRejectConfirm = async () => {
    setIsSubmitting(true);
    try {
      const response = await updateAdminEventStatus(id, 'DRAFT');
      if (response.data.status !== 'DRAFT') {
        throw new Error('Event status was not updated to DRAFT.');
      }

      toast.error(
        `Đã từ chối sự kiện ${id}! Thông báo đã được gửi cho Organizer.`,
      );
      setRejectModalOpen(false);
      router.push('/admin/events/pending');
      router.refresh();
    } catch (error) {
      console.error(error);
      toast.error('Từ chối sự kiện thất bại. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] -m-6 relative">
      {/* Sticky Top Header / Action Bar */}
      <div className="h-20 border-b border-gray-800 bg-[#0B0F19] px-6 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/events/pending"
            className="p-2 rounded-full hover:bg-gray-800 text-gray-400 transition-colors"
          >
            <ChevronLeft size={20} />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-gray-100">
                Event Approval: {id}
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 shadow-[0_0_8px_rgba(234,179,8,0.2)]">
                PENDING_REVIEW
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-0.5">
              Please review all tabs carefully before making a decision.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setRejectModalOpen(true)}
            disabled={isSubmitting}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium bg-red-500/10 text-red-500 border border-red-500/50 hover:bg-red-500 hover:text-white transition-all shadow-[0_0_10px_rgba(239,68,68,0.2)] hover:shadow-[0_0_15px_rgba(239,68,68,0.6)]"
          >
            <X size={18} />
            Reject Event
          </button>
          <button
            onClick={handleApprove}
            disabled={isSubmitting}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium bg-emerald-600 text-white border border-emerald-500 hover:bg-emerald-500 transition-all shadow-[0_0_10px_rgba(16,185,129,0.4)] hover:shadow-[0_0_15px_rgba(16,185,129,0.8)]"
          >
            <Check size={18} />
            Approve Event
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto px-6 pb-10">
        <div className="max-w-7xl mx-auto">
          <EventApprovalTabs />
        </div>
      </div>

      {/* Reject Modal */}
      <RejectModal
        isOpen={isRejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        onConfirm={handleRejectConfirm}
      />
    </div>
  );
}
