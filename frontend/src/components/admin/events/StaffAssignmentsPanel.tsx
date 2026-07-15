import { KeyRound, ShieldCheck, Users } from 'lucide-react';
import type { AdminEventDetail } from '@/lib/api/admin/events';

export function StaffAssignmentsPanel({
  event,
}: {
  event?: AdminEventDetail | null;
}) {
  const requiredCount = event?.required_staff_count ?? 0;
  const staffAccounts = event?.staff_accounts ?? [];

  return (
    <div className="overflow-hidden border border-gray-800 bg-[#0B0F19]">
      <div className="flex flex-col justify-between gap-4 border-b border-gray-800 p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 size-5 text-purple-400" />
          <div>
            <h3 className="font-semibold text-white">
              Tài khoản nhân viên soát vé
            </h3>
            <p className="mt-1 text-sm text-gray-400">
              Khi concert được duyệt, hệ thống tạo tài khoản đăng nhập riêng để
              Admin bàn giao cho Organizer.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-300">
          <Users className="size-4 text-purple-400" />
          Đã cấp {staffAccounts.length}/{requiredCount}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="border-b border-gray-800 bg-[#121212]/60 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3 font-medium">Tài khoản</th>
              <th className="px-4 py-3 font-medium">Mật khẩu</th>
              <th className="px-4 py-3 font-medium">Thời điểm cấp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/70">
            {staffAccounts.map((staff) => (
              <tr key={staff.id} className="hover:bg-gray-800/20">
                <td className="px-4 py-3 font-mono text-gray-100">
                  {staff.email}
                </td>
                <td className="px-4 py-3 font-mono text-amber-200">
                  <span className="inline-flex items-center gap-2">
                    <KeyRound className="size-4" />
                    {staff.password || 'Không có dữ liệu'}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-400">
                  {new Intl.DateTimeFormat('vi-VN', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  }).format(new Date(staff.assigned_at))}
                </td>
              </tr>
            ))}
            {staffAccounts.length === 0 && (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-10 text-center text-gray-500"
                >
                  {event?.status === 'PENDING_REVIEW'
                    ? 'Tài khoản Staff sẽ được cấp tự động khi Admin phê duyệt concert.'
                    : 'Concert chưa có tài khoản Staff được cấp.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
