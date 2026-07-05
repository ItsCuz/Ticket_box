import type { ConcertStatus } from '@/lib/organizer-concerts';
import { cn } from '@/lib/utils';

const statusConfig: Record<
  ConcertStatus,
  { label: string; className: string }
> = {
  DRAFT: {
    label: 'Bản nháp',
    className: 'border-amber-300/25 bg-amber-300/10 text-amber-200',
  },
  PENDING_REVIEW: {
    label: 'Chờ duyệt',
    className: 'border-sky-300/25 bg-sky-300/10 text-sky-200',
  },
  PUBLISHED: {
    label: 'Đã công bố',
    className: 'border-emerald-300/25 bg-emerald-300/10 text-emerald-200',
  },
  SUSPENDED: {
    label: 'Tạm khóa',
    className: 'border-orange-300/25 bg-orange-300/10 text-orange-200',
  },
  CANCELLED: {
    label: 'Đã hủy',
    className: 'border-red-300/25 bg-red-300/10 text-red-200',
  },
  FINISHED: {
    label: 'Đã kết thúc',
    className: 'border-white/15 bg-white/5 text-[#AAA5C0]',
  },
};

export function ConcertStatusBadge({ status }: { status: ConcertStatus }) {
  const config = statusConfig[status];

  return (
    <span
      className={cn(
        'inline-flex h-6 items-center border px-2 text-xs font-medium',
        config.className,
      )}
    >
      {config.label}
    </span>
  );
}
