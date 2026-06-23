'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { ChevronLeft, CheckCircle, XCircle, Ban } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { OrganizerDetailTabs } from '@/components/admin/users/OrganizerDetailTabs';
import { cn } from '@/lib/utils';

export default function OrganizerDetailPage() {
  const params = useParams();
  const id = params.id as string;

  // Simulate state to demonstrate KYC flow
  const [status, setStatus] = useState<'PENDING_KYC' | 'VERIFIED' | 'REJECTED'>(
    id === 'ORG-003' ? 'PENDING_KYC' : 'VERIFIED',
  );

  const handleApproveKYC = () => {
    const confirm = window.confirm(
      'Xác nhận bộ hồ sơ pháp lý của Organizer này là Hợp Lệ?',
    );
    if (confirm) {
      setStatus('VERIFIED');
      toast.success(`Hồ sơ của Organizer ${id} đã được phê duyệt!`);
    }
  };

  const handleRejectKYC = () => {
    const reason = window.prompt(
      'Nhập lý do từ chối KYC (ví dụ: Hình ảnh CMND bị mờ):',
    );
    if (reason) {
      setStatus('REJECTED');
      toast.error(`Đã từ chối hồ sơ của Organizer ${id}. Lý do: ${reason}`);
    }
  };

  const handleHoldPayouts = () => {
    const confirm = window.confirm(
      'Hành động này sẽ đóng băng toàn bộ dòng tiền chưa đối soát của Organizer này. Bạn có chắc chắn?',
    );
    if (confirm) {
      toast.error(`Đã đóng băng dòng tiền của Organizer ${id}!`);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] -m-6 relative">
      {/* Sticky Top Header / Action Bar */}
      <div className="h-24 border-b border-gray-800 bg-[#0B0F19] px-6 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/users/organizers"
            className="p-2 rounded-full hover:bg-gray-800 text-gray-400 transition-colors"
          >
            <ChevronLeft size={20} />
          </Link>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-lg bg-gray-800 border-2 border-gray-700 flex items-center justify-center font-bold text-gray-400 text-xl">
              TN
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-bold text-gray-100">
                  {id === 'ORG-003' ? 'Indie Monsoon' : 'Taylor Nation VN'}
                </h1>
                <span
                  className={cn(
                    'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border',
                    status === 'VERIFIED' &&
                      'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
                    status === 'PENDING_KYC' &&
                      'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
                    status === 'REJECTED' &&
                      'bg-red-500/10 text-red-500 border-red-500/20',
                  )}
                >
                  {status}
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-0.5">
                ID: {id} • Joined: 2026-01-10
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {status === 'PENDING_KYC' ? (
            <>
              <button
                onClick={handleRejectKYC}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium bg-red-500/10 text-red-500 border border-red-500/50 hover:bg-red-500 hover:text-white transition-all shadow-sm"
              >
                <XCircle size={18} />
                Reject KYC
              </button>
              <button
                onClick={handleApproveKYC}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium bg-emerald-600 text-white border border-emerald-500 hover:bg-emerald-500 transition-all shadow-[0_0_10px_rgba(16,185,129,0.4)] hover:shadow-[0_0_15px_rgba(16,185,129,0.8)]"
              >
                <CheckCircle size={18} />
                Approve KYC
              </button>
            </>
          ) : (
            <button
              onClick={handleHoldPayouts}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium bg-[#121212] text-red-500 border border-gray-800 hover:border-red-500/50 transition-all"
            >
              <Ban size={18} />
              Hold Payouts
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto px-6 pb-10">
        <div className="max-w-7xl mx-auto">
          {status === 'PENDING_KYC' && (
            <div className="mt-6 bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4 flex items-start gap-3">
              <div className="mt-0.5">
                <CheckCircle className="text-yellow-500" size={18} />
              </div>
              <div>
                <h4 className="text-yellow-500 font-medium">
                  Hồ sơ chờ phê duyệt
                </h4>
                <p className="text-yellow-500/80 text-sm mt-1">
                  Vui lòng chuyển sang tab <strong>KYC Documents</strong> để
                  kiểm tra Giấy phép kinh doanh và CMND người đại diện. Đảm bảo
                  thông tin trùng khớp trước khi bấm Approve.
                </p>
              </div>
            </div>
          )}
          <OrganizerDetailTabs />
        </div>
      </div>
    </div>
  );
}
