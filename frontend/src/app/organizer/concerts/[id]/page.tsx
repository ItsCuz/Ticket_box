'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarClock,
  KeyRound,
  LoaderCircle,
  Map,
  MapPin,
  Pencil,
  Send,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConcertStatusBadge } from '@/components/features/organizer/concert-status-badge';
import {
  getApiErrorMessage,
  getOrganizerConcert,
  getOrganizerConcertStaff,
  removeOrganizerConcert,
  submitOrganizerConcertForReview,
  type EventCategory,
  type OrganizerConcert,
  type OrganizerConcertStaffSummary,
} from '@/lib/organizer-concerts';
import { toFrontendAssetUrl } from '@/lib/api/upload';

const categoryLabels: Record<EventCategory, string> = {
  CONCERT: 'Concert',
  FESTIVAL: 'Festival',
  THEATER: 'Sân khấu - Nghệ thuật',
  SPORTS: 'Thể thao',
};

function formatDate(value?: string | null) {
  if (!value) return 'Không thiết lập';
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date(value));
}

export default function OrganizerConcertDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [concert, setConcert] = useState<OrganizerConcert | null>(null);
  const [staffSummary, setStaffSummary] =
    useState<OrganizerConcertStaffSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRemoving, setIsRemoving] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      getOrganizerConcert(params.id),
      getOrganizerConcertStaff(params.id),
    ])
      .then(([concertResult, staffResult]) => {
        if (isMounted) {
          setConcert(concertResult);
          setStaffSummary(staffResult);
        }
      })
      .catch((requestError) => {
        if (isMounted) setError(getApiErrorMessage(requestError));
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [params.id]);

  const handleRemove = async () => {
    if (!concert) return;
    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa hoặc hủy sự kiện "${concert.title}"?`,
    );
    if (!confirmed) return;

    setIsRemoving(true);
    setError('');
    try {
      await removeOrganizerConcert(concert.id);
      router.push('/organizer/concerts');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsRemoving(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!concert) return;
    const confirmed = window.confirm(
      `Gửi sự kiện "${concert.title}" sang Admin để duyệt?`,
    );
    if (!confirmed) return;

    setIsSubmittingReview(true);
    setError('');
    try {
      const updated = await submitOrganizerConcertForReview(concert.id);
      setConcert(updated);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsSubmittingReview(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-72 items-center justify-center gap-2 text-sm text-[#AAA5C0]">
        <LoaderCircle className="size-4 animate-spin" />
        Đang tải sự kiện...
      </div>
    );
  }

  if (!concert) {
    return (
      <div className="mx-auto max-w-4xl">
        <p className="border-l-2 border-red-400 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {error || 'Không tìm thấy sự kiện.'}
        </p>
      </div>
    );
  }

  const canModify =
    concert.status !== 'CANCELLED' && concert.status !== 'FINISHED';
  const canSubmitReview = concert.status === 'DRAFT';

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <Link
        href="/organizer/concerts"
        className="inline-flex items-center gap-2 text-sm text-[#AAA5C0] hover:text-white"
      >
        <ArrowLeft className="size-4" />
        Danh sách sự kiện
      </Link>

      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ConcertStatusBadge status={concert.status} />
            <span className="inline-flex h-6 items-center border border-white/10 px-2 text-xs text-[#C4C0D2]">
              {categoryLabels[concert.category] ?? concert.category}
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-semibold">{concert.title}</h1>
          <p className="mt-2 text-[#AAA5C0]">{concert.artist_name}</p>
        </div>

        {canModify && (
          <div className="flex flex-wrap gap-2">
            {canSubmitReview && (
              <Button
                type="button"
                disabled={isSubmittingReview}
                onClick={() => void handleSubmitReview()}
              >
                {isSubmittingReview ? (
                  <LoaderCircle className="animate-spin" />
                ) : (
                  <Send />
                )}
                Gửi duyệt
              </Button>
            )}
            <Link
              href={`/organizer/concerts/${concert.id}/edit`}
              className="inline-flex h-10 items-center justify-center gap-2 border border-[#352F5F] px-4 text-sm font-medium hover:bg-[#352F5F]/40"
            >
              <Pencil className="size-4" />
              Chỉnh sửa
            </Link>
            <Button
              type="button"
              variant="destructive"
              disabled={isRemoving}
              onClick={() => void handleRemove()}
            >
              {isRemoving ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <Trash2 />
              )}
              Xóa/Hủy
            </Button>
          </div>
        )}
      </header>

      {error && (
        <p className="border-l-2 border-red-400 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      <section className="grid gap-5 border-t border-white/10 pt-7 lg:grid-cols-[minmax(0,2fr)_minmax(220px,1fr)]">
        <div>
          <h2 className="text-base font-semibold">Ảnh bìa</h2>
          <div className="mt-4 flex aspect-[16/9] items-center justify-center overflow-hidden border border-white/10 bg-white/[0.03]">
            {concert.cover_image_url ? (
              <img
                src={toFrontendAssetUrl(concert.cover_image_url)}
                alt={`Ảnh bìa ${concert.title}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <p className="px-4 text-center text-sm text-[#8E89A8]">
                Chưa có ảnh bìa.
              </p>
            )}
          </div>
        </div>

        <div>
          <h2 className="text-base font-semibold">Ảnh đại diện</h2>
          <div className="mt-4 flex aspect-[4/3] items-center justify-center overflow-hidden border border-white/10 bg-white/[0.03]">
            {concert.thumbnail_url ? (
              <img
                src={toFrontendAssetUrl(concert.thumbnail_url)}
                alt={`Ảnh đại diện ${concert.title}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <p className="px-4 text-center text-sm text-[#8E89A8]">
                Chưa có ảnh đại diện.
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-px overflow-hidden border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-5">
        {[
          {
            label: 'Hạng vé',
            value: concert.counts?.ticket_types ?? 0,
            icon: Ticket,
          },
          {
            label: 'Tổng sức chứa',
            value: concert.statistics?.total_capacity ?? 0,
            icon: Users,
          },
          {
            label: 'Đã bán',
            value: concert.statistics?.sold_quantity ?? 0,
            icon: Ticket,
          },
          {
            label: 'Đơn hàng',
            value: concert.counts?.orders ?? 0,
            icon: Users,
          },
          {
            label: 'Nhân viên soát vé',
            value: `${staffSummary?.assigned_staff_count ?? 0}/${concert.required_staff_count}`,
            icon: Users,
          },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="bg-[#0D0B1D] p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-[#AAA5C0]">{metric.label}</p>
                <Icon className="size-4 text-primary" />
              </div>
              <p className="mt-3 text-2xl font-semibold">{metric.value}</p>
            </div>
          );
        })}
      </section>

      <section className="border-t border-white/10 pt-7">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-base font-semibold">
              Tài khoản nhân viên soát vé
            </h2>
            <p className="mt-1 text-sm text-[#8E89A8]">
              Admin cấp tài khoản và mật khẩu để bạn bàn giao cho nhân viên soát
              vé của sự kiện.
            </p>
          </div>
          <p className="text-sm text-[#C4C0D2]">
            Đã cấp {staffSummary?.assigned_staff_count ?? 0}/
            {concert.required_staff_count}
          </p>
        </div>

        <div className="mt-5 overflow-x-auto border border-white/10">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase text-[#8E89A8]">
              <tr>
                <th className="px-4 py-3 font-medium">Tài khoản</th>
                <th className="px-4 py-3 font-medium">Mật khẩu</th>
                <th className="px-4 py-3 font-medium">Ngày cấp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {staffSummary?.staff_accounts.map((staff) => (
                <tr key={staff.id}>
                  <td className="px-4 py-3 font-mono text-white">
                    {staff.email}
                  </td>
                  <td className="px-4 py-3 font-mono text-amber-200">
                    <span className="inline-flex items-center gap-2">
                      <KeyRound className="size-4" />
                      {staff.password || 'Không có dữ liệu'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[#C4C0D2]">
                    {formatDate(staff.assigned_at)}
                  </td>
                </tr>
              ))}
              {!staffSummary?.staff_accounts.length && (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-8 text-center text-[#8E89A8]"
                  >
                    Chưa có tài khoản Staff được cấp. Danh sách sẽ xuất hiện sau
                    khi Admin duyệt sự kiện.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-8 border-t border-white/10 pt-7 lg:grid-cols-2">
        <div>
          <h2 className="text-base font-semibold">Thông tin tổ chức</h2>
          <dl className="mt-5 space-y-5 text-sm">
            <div className="flex gap-3">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
              <div>
                <dt className="text-[#8E89A8]">Địa điểm</dt>
                <dd className="mt-1 text-white">
                  {concert.venue_name}
                  {concert.venue_address ? ` · ${concert.venue_address}` : ''}
                </dd>
              </div>
            </div>
            <div className="flex gap-3">
              <CalendarClock className="mt-0.5 size-4 shrink-0 text-primary" />
              <div>
                <dt className="text-[#8E89A8]">Thời gian sự kiện</dt>
                <dd className="mt-1 text-white">
                  {formatDate(concert.starts_at)}
                </dd>
                <dd className="mt-1 text-[#AAA5C0]">
                  Kết thúc: {formatDate(concert.ends_at)}
                </dd>
              </div>
            </div>
          </dl>
        </div>

        <div>
          <h2 className="text-base font-semibold">Thời gian bán vé</h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div>
              <dt className="text-[#8E89A8]">Mở bán</dt>
              <dd className="mt-1">{formatDate(concert.sales_starts_at)}</dd>
            </div>
            <div>
              <dt className="text-[#8E89A8]">Đóng bán</dt>
              <dd className="mt-1">{formatDate(concert.sales_ends_at)}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="border-t border-white/10 pt-7">
        <div className="mb-4 flex items-center gap-2">
          <Map className="size-4 text-primary" />
          <h2 className="text-base font-semibold">Sơ đồ tổng quan</h2>
        </div>
        <div className="flex min-h-64 items-center justify-center border border-white/10 bg-white/[0.03] p-4">
          {concert.seat_map_url ? (
            <object
              data={toFrontendAssetUrl(concert.seat_map_url)}
              type="image/svg+xml"
              aria-label="Sơ đồ tổng quan"
              className="max-h-[420px] max-w-full"
            >
              <p className="text-sm text-[#8E89A8]">
                Không thể hiển thị sơ đồ tổng quan.
              </p>
            </object>
          ) : (
            <p className="text-sm text-[#8E89A8]">Chưa có sơ đồ tổng quan.</p>
          )}
        </div>
      </section>

      <section className="border-t border-white/10 pt-7">
        <h2 className="text-base font-semibold">Mô tả</h2>
        <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-[#C4C0D2]">
          {concert.description || 'Chưa có mô tả.'}
        </p>
      </section>

      <section className="flex flex-wrap gap-3 border-t border-white/10 pt-7">
        <Link
          href={`/organizer/concerts/${concert.id}/ticket-types`}
          className="inline-flex h-10 items-center border border-[#352F5F] px-4 text-sm font-medium text-white hover:bg-[#352F5F]/40"
        >
          Cấu hình hạng vé
        </Link>
        <span className="inline-flex h-10 items-center border border-white/10 px-4 text-sm text-[#77728F]">
          Layout seating/standing nằm trong từng hạng vé
        </span>
      </section>
    </div>
  );
}
