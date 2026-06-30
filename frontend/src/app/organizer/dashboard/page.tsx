'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  CircleDollarSign,
  LoaderCircle,
  ScanLine,
  TicketCheck,
} from 'lucide-react';
import { ConcertStatusBadge } from '@/components/features/organizer/concert-status-badge';
import {
  formatMoney,
  formatOrganizerDate,
  getOrganizerDashboardOverview,
  type OrganizerDashboardOverview,
} from '@/lib/organizer-insights';
import { getApiErrorMessage } from '@/lib/organizer-concerts';

const emptyOverview: OrganizerDashboardOverview = {
  metrics: {
    active_concerts: 0,
    tickets_sold: 0,
    revenue: 0,
    checkins: 0,
  },
  recent_concerts: [],
  order_status: [],
};

export default function OrganizerDashboardPage() {
  const [overview, setOverview] =
    useState<OrganizerDashboardOverview>(emptyOverview);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    getOrganizerDashboardOverview()
      .then((result) => {
        if (isMounted) setOverview(result);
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
  }, []);

  const metrics = [
    {
      label: 'Sự kiện đang mở',
      value: overview.metrics.active_concerts.toLocaleString('vi-VN'),
      icon: CalendarDays,
    },
    {
      label: 'Vé đã bán',
      value: overview.metrics.tickets_sold.toLocaleString('vi-VN'),
      icon: TicketCheck,
    },
    {
      label: 'Doanh thu',
      value: formatMoney(overview.metrics.revenue),
      icon: CircleDollarSign,
    },
    {
      label: 'Lượt check-in',
      value: overview.metrics.checkins.toLocaleString('vi-VN'),
      icon: ScanLine,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-[#8E89A8]">Tổng quan vận hành</p>
          <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
            Dashboard Organizer
          </h1>
          <p className="mt-2 text-sm text-[#AAA5C0]">
            Theo dõi nhanh doanh thu, vé bán, check-in và các concert gần nhất.
          </p>
        </div>

        <Link
          href="/organizer/concerts/new"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary/80"
        >
          Tạo concert
          <ArrowRight className="size-4" />
        </Link>
      </section>

      {error && (
        <p className="border-l-2 border-red-400 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {isLoading ? (
        <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-[#AAA5C0]">
          <LoaderCircle className="size-4 animate-spin" />
          Đang tải dashboard...
        </div>
      ) : (
        <>
          <section className="grid gap-px overflow-hidden rounded-md border border-white/10 bg-white/10 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => {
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

          <section className="grid gap-6 xl:grid-cols-[1fr_320px]">
            <div className="border border-white/10">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <div>
                  <h2 className="font-semibold">Concert gần đây</h2>
                  <p className="mt-1 text-xs text-[#8E89A8]">
                    Theo dõi sức bán và sức chứa từng concert.
                  </p>
                </div>
                <Link
                  href="/organizer/concerts"
                  className="text-sm text-primary hover:underline"
                >
                  Xem tất cả
                </Link>
              </div>

              {overview.recent_concerts.length === 0 ? (
                <div className="flex min-h-56 flex-col items-center justify-center px-6 text-center">
                  <CalendarDays className="size-8 text-[#716C87]" />
                  <p className="mt-4 font-medium">Chưa có concert nào</p>
                  <p className="mt-1 max-w-md text-sm text-[#8E89A8]">
                    Tạo concert trước, sau đó cấu hình hạng vé và sơ đồ chỗ
                    ngồi.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/10">
                  {overview.recent_concerts.map((concert) => {
                    const soldRate =
                      concert.capacity > 0
                        ? Math.round((concert.sold / concert.capacity) * 100)
                        : 0;

                    return (
                      <Link
                        key={concert.id}
                        href={`/organizer/concerts/${concert.id}`}
                        className="block px-4 py-4 hover:bg-white/[0.03]"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="font-medium">{concert.title}</p>
                            <p className="mt-1 text-xs text-[#8E89A8]">
                              {concert.artist_name} · {concert.venue_name} ·{' '}
                              {formatOrganizerDate(concert.starts_at)}
                            </p>
                          </div>
                          <ConcertStatusBadge status={concert.status} />
                        </div>
                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full bg-primary"
                            style={{ width: `${Math.min(soldRate, 100)}%` }}
                          />
                        </div>
                        <p className="mt-2 text-xs text-[#AAA5C0]">
                          Đã bán {concert.sold}/{concert.capacity} vé ·{' '}
                          {concert.reserved} đang giữ · {concert.orders} đơn
                          hàng
                        </p>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border border-white/10 p-4">
              <h2 className="font-semibold">Trạng thái đơn hàng</h2>
              <div className="mt-4 space-y-3">
                {overview.order_status.length === 0 ? (
                  <p className="text-sm text-[#8E89A8]">Chưa có đơn hàng.</p>
                ) : (
                  overview.order_status.map((item) => (
                    <div
                      key={item.status}
                      className="flex items-center justify-between border-b border-white/10 pb-2 text-sm"
                    >
                      <span className="text-[#AAA5C0]">{item.status}</span>
                      <span className="font-medium">{item.count}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
