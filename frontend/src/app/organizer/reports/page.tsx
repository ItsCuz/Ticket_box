'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  CircleDollarSign,
  LoaderCircle,
  ScanLine,
  TicketCheck,
} from 'lucide-react';
import { ConcertStatusBadge } from '@/components/features/organizer/concert-status-badge';
import {
  getApiErrorMessage,
  getOrganizerConcerts,
  type OrganizerConcert,
} from '@/lib/organizer-concerts';
import { formatMoney, formatOrganizerDate } from '@/lib/organizer-insights';
import {
  formatPercent,
  getOrganizerReports,
  type OrganizerReport,
  type ReportRange,
} from '@/lib/organizer-reports';

const rangeOptions: Array<{ value: ReportRange; label: string }> = [
  { value: '7d', label: '7 ngày' },
  { value: '30d', label: '30 ngày' },
  { value: '90d', label: '90 ngày' },
  { value: 'all', label: 'Tất cả' },
];

const emptyReport: OrganizerReport = {
  range: '30d',
  summary: {
    revenue: 0,
    paid_orders: 0,
    tickets_sold: 0,
    checkins: 0,
    average_order_value: 0,
    checkin_rate: 0,
  },
  revenue_trend: [],
  concerts: [],
  ticket_types: [],
};

export default function OrganizerReportsPage() {
  const [concerts, setConcerts] = useState<OrganizerConcert[]>([]);
  const [selectedConcertId, setSelectedConcertId] = useState('');
  const [range, setRange] = useState<ReportRange>('30d');
  const [report, setReport] = useState<OrganizerReport>(emptyReport);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReport = useCallback(
    () =>
      getOrganizerReports({
        range,
        concert_id: selectedConcertId || undefined,
      }),
    [range, selectedConcertId],
  );

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      getOrganizerConcerts({
        page: 1,
        limit: 50,
        sort: 'starts_at',
        order: 'desc',
      }),
      fetchReport(),
    ])
      .then(([concertResult, reportResult]) => {
        if (!isMounted) return;
        setConcerts(concertResult.items);
        setReport(reportResult);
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
  }, [fetchReport]);

  const maxTrendRevenue = useMemo(
    () => Math.max(...report.revenue_trend.map((item) => item.revenue), 1),
    [report.revenue_trend],
  );

  const metrics = [
    {
      label: 'Doanh thu',
      value: formatMoney(report.summary.revenue),
      icon: CircleDollarSign,
    },
    {
      label: 'Đơn đã thanh toán',
      value: report.summary.paid_orders.toLocaleString('vi-VN'),
      icon: CalendarDays,
    },
    {
      label: 'Vé đã bán',
      value: report.summary.tickets_sold.toLocaleString('vi-VN'),
      icon: TicketCheck,
    },
    {
      label: 'Tỷ lệ check-in',
      value: formatPercent(report.summary.checkin_rate),
      icon: ScanLine,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-[#8E89A8]">Organizer Console</p>
          <h1 className="mt-1 text-2xl font-semibold">Báo cáo</h1>
          <p className="mt-2 text-sm text-[#AAA5C0]">
            Theo dõi doanh thu, tốc độ bán vé, sức chứa và check-in theo từng
            concert.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            value={selectedConcertId}
            onChange={(event) => {
              setSelectedConcertId(event.target.value);
              setError('');
              setIsLoading(true);
            }}
            className="h-11 min-w-60 border border-[#2A254D] bg-[#0C0A20] px-3 text-sm text-white outline-none focus:border-primary"
          >
            <option value="">Tất cả concert</option>
            {concerts.map((concert) => (
              <option key={concert.id} value={concert.id}>
                {concert.title}
              </option>
            ))}
          </select>
          <select
            value={range}
            onChange={(event) => {
              setRange(event.target.value as ReportRange);
              setError('');
              setIsLoading(true);
            }}
            className="h-11 border border-[#2A254D] bg-[#0C0A20] px-3 text-sm text-white outline-none focus:border-primary"
          >
            {rangeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </header>

      {error && (
        <p className="border-l-2 border-red-400 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {isLoading ? (
        <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-[#AAA5C0]">
          <LoaderCircle className="size-4 animate-spin" />
          Đang tải báo cáo...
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

          <section className="grid gap-6 xl:grid-cols-[1fr_340px]">
            <div className="border border-white/10 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">Xu hướng doanh thu</h2>
                  <p className="mt-1 text-sm text-[#8E89A8]">
                    Cột thể hiện doanh thu theo ngày hoặc theo tháng.
                  </p>
                </div>
                <BarChart3 className="size-5 text-primary" />
              </div>

              <div className="mt-6 flex h-64 items-end gap-2 overflow-x-auto">
                {report.revenue_trend.length === 0 ? (
                  <div className="flex h-full flex-1 items-center justify-center text-sm text-[#8E89A8]">
                    Chưa có dữ liệu doanh thu.
                  </div>
                ) : (
                  report.revenue_trend.map((item) => {
                    const height = Math.max(
                      6,
                      Math.round((item.revenue / maxTrendRevenue) * 100),
                    );
                    return (
                      <div
                        key={item.label}
                        className="flex min-w-12 flex-1 flex-col items-center justify-end gap-2"
                      >
                        <div className="text-center text-[11px] text-[#AAA5C0]">
                          {item.tickets} vé
                        </div>
                        <div className="flex h-44 w-full items-end rounded-sm bg-white/5">
                          <div
                            className="w-full rounded-sm bg-primary"
                            style={{ height: `${height}%` }}
                            title={formatMoney(item.revenue)}
                          />
                        </div>
                        <div className="text-[11px] text-[#8E89A8]">
                          {item.label}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="space-y-4 border border-white/10 p-5">
              <h2 className="font-semibold">Chỉ số vận hành</h2>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-[#AAA5C0]">Giá trị đơn trung bình</span>
                  <span className="font-medium">
                    {formatMoney(report.summary.average_order_value)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-[#AAA5C0]">Lượt check-in</span>
                  <span className="font-medium">
                    {report.summary.checkins.toLocaleString('vi-VN')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#AAA5C0]">Khoảng báo cáo</span>
                  <span className="font-medium">
                    {rangeOptions.find((item) => item.value === report.range)
                      ?.label ?? report.range}
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <div>
              <h2 className="font-semibold">Hiệu quả theo concert</h2>
              <p className="mt-1 text-sm text-[#8E89A8]">
                Sắp xếp theo doanh thu cao nhất trong khoảng báo cáo.
              </p>
            </div>

            <div className="overflow-x-auto border border-white/10">
              <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                <thead className="bg-white/[0.03] text-xs uppercase text-[#8E89A8]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Concert</th>
                    <th className="px-4 py-3 font-medium">Doanh thu</th>
                    <th className="px-4 py-3 font-medium">Vé</th>
                    <th className="px-4 py-3 font-medium">Tỷ lệ bán</th>
                    <th className="px-4 py-3 font-medium">Check-in</th>
                    <th className="px-4 py-3 font-medium">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {report.concerts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center text-[#8E89A8]"
                      >
                        Chưa có dữ liệu concert.
                      </td>
                    </tr>
                  ) : (
                    report.concerts.map((concert) => (
                      <tr key={concert.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-4">
                          <p className="font-medium text-white">
                            {concert.title}
                          </p>
                          <p className="mt-1 text-xs text-[#8E89A8]">
                            {formatOrganizerDate(concert.starts_at)}
                          </p>
                        </td>
                        <td className="px-4 py-4 font-medium">
                          {formatMoney(concert.revenue)}
                        </td>
                        <td className="px-4 py-4 text-[#AAA5C0]">
                          {concert.tickets}/{concert.capacity}
                        </td>
                        <td className="px-4 py-4 text-[#AAA5C0]">
                          {formatPercent(concert.sales_rate)}
                        </td>
                        <td className="px-4 py-4 text-[#AAA5C0]">
                          {concert.checkins} ·{' '}
                          {formatPercent(concert.checkin_rate)}
                        </td>
                        <td className="px-4 py-4">
                          <ConcertStatusBadge status={concert.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-4">
            <div>
              <h2 className="font-semibold">Hiệu quả theo hạng vé</h2>
              <p className="mt-1 text-sm text-[#8E89A8]">
                Dùng để so sánh SVIP, VIP, GA hoặc các khu seating/standing.
              </p>
            </div>

            <div className="overflow-x-auto border border-white/10">
              <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                <thead className="bg-white/[0.03] text-xs uppercase text-[#8E89A8]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Hạng vé</th>
                    <th className="px-4 py-3 font-medium">Concert</th>
                    <th className="px-4 py-3 font-medium">Loại</th>
                    <th className="px-4 py-3 font-medium">Giá</th>
                    <th className="px-4 py-3 font-medium">Đã bán</th>
                    <th className="px-4 py-3 font-medium">Doanh thu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {report.ticket_types.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center text-[#8E89A8]"
                      >
                        Chưa có dữ liệu hạng vé.
                      </td>
                    </tr>
                  ) : (
                    report.ticket_types.map((ticketType) => (
                      <tr key={ticketType.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-4">
                          <p className="font-medium text-white">
                            {ticketType.name}
                          </p>
                          <p className="mt-1 font-mono text-xs text-[#8E89A8]">
                            {ticketType.code}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-[#AAA5C0]">
                          {ticketType.concert_title}
                        </td>
                        <td className="px-4 py-4 text-[#AAA5C0]">
                          {ticketType.type}
                        </td>
                        <td className="px-4 py-4 text-[#AAA5C0]">
                          {formatMoney(ticketType.price, ticketType.currency)}
                        </td>
                        <td className="px-4 py-4 text-[#AAA5C0]">
                          {ticketType.sold_quantity}/{ticketType.total_quantity}{' '}
                          · {formatPercent(ticketType.sales_rate)}
                        </td>
                        <td className="px-4 py-4 font-medium">
                          {formatMoney(ticketType.revenue, ticketType.currency)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
