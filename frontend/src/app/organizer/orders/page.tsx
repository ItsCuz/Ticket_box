'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Search,
  Ticket,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getApiErrorMessage } from '@/lib/organizer-concerts';
import {
  formatMoney,
  formatOrganizerDate,
  getOrganizerOrders,
  type OrderStatus,
  type OrganizerOrderListResponse,
} from '@/lib/organizer-insights';

const statusOptions: Array<{ value: OrderStatus | ''; label: string }> = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'PENDING', label: 'Đang chờ' },
  { value: 'PAID', label: 'Đã thanh toán' },
  { value: 'FAILED', label: 'Thất bại' },
  { value: 'EXPIRED', label: 'Hết hạn' },
  { value: 'CANCELLED', label: 'Đã hủy' },
  { value: 'REFUNDED', label: 'Đã hoàn tiền' },
];

const emptyOrders: OrganizerOrderListResponse = {
  items: [],
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    total_pages: 0,
  },
};

function getStatusClass(status: OrderStatus) {
  switch (status) {
    case 'PAID':
      return 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300';
    case 'PENDING':
      return 'border-amber-400/25 bg-amber-400/10 text-amber-300';
    case 'FAILED':
    case 'EXPIRED':
    case 'CANCELLED':
      return 'border-red-400/25 bg-red-400/10 text-red-300';
    case 'REFUNDED':
      return 'border-sky-400/25 bg-sky-400/10 text-sky-300';
    default:
      return 'border-white/15 bg-white/5 text-[#AAA5C0]';
  }
}

export default function OrganizerOrdersPage() {
  const [data, setData] = useState<OrganizerOrderListResponse>(emptyOrders);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOrders = useCallback(
    () =>
      getOrganizerOrders({
        page,
        limit: 10,
        search: search || undefined,
        status: status || undefined,
      }),
    [page, search, status],
  );

  useEffect(() => {
    let isMounted = true;

    fetchOrders()
      .then((result) => {
        if (isMounted) setData(result);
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
  }, [fetchOrders]);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsLoading(true);
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <header>
        <p className="text-sm text-[#8E89A8]">Organizer Console</p>
        <h1 className="mt-1 text-2xl font-semibold">Đơn hàng</h1>
        <p className="mt-2 text-sm text-[#AAA5C0]">
          Theo dõi đơn đặt vé thuộc các concert do tài khoản Organizer của bạn
          quản lý.
        </p>
      </header>

      <section className="flex flex-col gap-3 border-y border-white/10 py-4 md:flex-row">
        <form className="flex flex-1 gap-2" onSubmit={handleSearch}>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#77728F]" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              className="pl-10"
              placeholder="Tìm theo mã đơn, email hoặc tên khách"
            />
          </div>
          <Button type="submit" variant="outline">
            Tìm kiếm
          </Button>
        </form>

        <select
          value={status}
          onChange={(event) => {
            setIsLoading(true);
            setError('');
            setStatus(event.target.value as OrderStatus | '');
            setPage(1);
          }}
          className="h-11 border border-[#2A254D] bg-[#0C0A20] px-3 text-sm text-white outline-none focus:border-primary"
          aria-label="Lọc theo trạng thái đơn hàng"
        >
          {statusOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </section>

      {error && (
        <p className="border-l-2 border-red-400 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {isLoading ? (
        <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-[#AAA5C0]">
          <LoaderCircle className="size-4 animate-spin" />
          Đang tải danh sách đơn hàng...
        </div>
      ) : data.items.length === 0 ? (
        <div className="flex min-h-72 flex-col items-center justify-center border border-dashed border-white/15 px-6 text-center">
          <Ticket className="size-9 text-primary" />
          <p className="mt-4 font-medium">Chưa có đơn hàng</p>
          <p className="mt-1 text-sm text-[#8E89A8]">
            Khi khách mua vé thành công, đơn hàng sẽ xuất hiện tại đây.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-white/10">
          <table className="w-full min-w-[1050px] border-collapse text-left text-sm">
            <thead className="bg-white/[0.03] text-xs uppercase text-[#8E89A8]">
              <tr>
                <th className="px-4 py-3 font-medium">Mã đơn</th>
                <th className="px-4 py-3 font-medium">Khách hàng</th>
                <th className="px-4 py-3 font-medium">Concert</th>
                <th className="px-4 py-3 font-medium">Vé</th>
                <th className="px-4 py-3 font-medium">Tổng tiền</th>
                <th className="px-4 py-3 font-medium">Trạng thái</th>
                <th className="px-4 py-3 font-medium">Ngày tạo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {data.items.map((order) => (
                <tr key={order.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-4 font-mono text-xs text-[#C4C0D2]">
                    {order.id.slice(0, 8)}
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-medium text-white">
                      {order.user.full_name}
                    </p>
                    <p className="mt-1 text-xs text-[#8E89A8]">
                      {order.user.email}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <Link
                      href={`/organizer/concerts/${order.concert.id}`}
                      className="font-medium text-white hover:text-primary"
                    >
                      {order.concert.title}
                    </Link>
                    <p className="mt-1 text-xs text-[#8E89A8]">
                      {formatOrganizerDate(order.concert.starts_at)}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-[#AAA5C0]">
                    {order.items.length} dòng · {order.counts.tickets} vé
                    <p className="mt-1 text-xs text-[#77728F]">
                      {order.items
                        .slice(0, 2)
                        .map(
                          (item) =>
                            `${item.ticket_type.code} ${item.seat.seat_code}`,
                        )
                        .join(', ')}
                    </p>
                  </td>
                  <td className="px-4 py-4 font-medium">
                    {formatMoney(order.total_amount, order.currency)}
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-1 text-xs ${getStatusClass(
                        order.status,
                      )}`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-[#AAA5C0]">
                    {formatOrganizerDate(order.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <footer className="flex items-center justify-between text-sm text-[#8E89A8]">
        <p>
          Tổng cộng <span className="text-white">{data.pagination.total}</span>{' '}
          đơn hàng
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Trang trước"
            title="Trang trước"
            disabled={page <= 1}
            onClick={() => {
              setIsLoading(true);
              setError('');
              setPage((current) => current - 1);
            }}
          >
            <ChevronLeft />
          </Button>
          <span className="min-w-20 text-center">
            {data.pagination.page}/{Math.max(data.pagination.total_pages, 1)}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Trang sau"
            title="Trang sau"
            disabled={page >= data.pagination.total_pages}
            onClick={() => {
              setIsLoading(true);
              setError('');
              setPage((current) => current + 1);
            }}
          >
            <ChevronRight />
          </Button>
        </div>
      </footer>
    </div>
  );
}
