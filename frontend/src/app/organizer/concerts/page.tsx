'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConcertStatusBadge } from '@/components/features/organizer/concert-status-badge';
import {
  getApiErrorMessage,
  getOrganizerConcerts,
  removeOrganizerConcert,
  type ConcertListResponse,
  type ConcertStatus,
} from '@/lib/organizer-concerts';

const statusOptions: Array<{ value: ConcertStatus | ''; label: string }> = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'DRAFT', label: 'Bản nháp' },
  { value: 'PENDING_REVIEW', label: 'Chờ duyệt' },
  { value: 'PUBLISHED', label: 'Đã công bố' },
  { value: 'SUSPENDED', label: 'Tạm khóa' },
  { value: 'CANCELLED', label: 'Đã hủy' },
  { value: 'FINISHED', label: 'Đã kết thúc' },
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export default function OrganizerConcertsPage() {
  const [data, setData] = useState<ConcertListResponse>({
    items: [],
    pagination: { page: 1, limit: 10, total: 0, total_pages: 0 },
  });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ConcertStatus | ''>('');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState('');
  const [error, setError] = useState('');

  const fetchConcerts = useCallback(
    () =>
      getOrganizerConcerts({
        page,
        limit: 10,
        search: search || undefined,
        status: status || undefined,
        sort: 'created_at',
        order: 'desc',
      }),
    [page, search, status],
  );

  useEffect(() => {
    let isMounted = true;
    fetchConcerts()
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
  }, [fetchConcerts]);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextSearch = searchInput.trim();
    setIsLoading(true);
    setError('');
    if (page === 1 && search === nextSearch) {
      void fetchConcerts()
        .then(setData)
        .catch((requestError) => setError(getApiErrorMessage(requestError)))
        .finally(() => setIsLoading(false));
      return;
    }
    setPage(1);
    setSearch(nextSearch);
  };

  const handleRemove = async (id: string, title: string) => {
    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa hoặc hủy sự kiện "${title}"?`,
    );
    if (!confirmed) return;

    setDeletingId(id);
    setIsLoading(true);
    setError('');
    try {
      await removeOrganizerConcert(id);
      const result = await fetchConcerts();
      setData(result);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setDeletingId('');
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-[#8E89A8]">Organizer Console</p>
          <h1 className="mt-1 text-2xl font-semibold">Quản lý sự kiện</h1>
          <p className="mt-2 text-sm text-[#AAA5C0]">
            Tạo và quản lý thông tin các sự kiện thuộc Ban tổ chức của bạn.
          </p>
        </div>
        <Link
          href="/organizer/concerts/new"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-white hover:bg-primary/80"
        >
          <Plus className="size-4" />
          Tạo sự kiện
        </Link>
      </header>

      <section className="flex flex-col gap-3 border-y border-white/10 py-4 md:flex-row">
        <form className="flex flex-1 gap-2" onSubmit={handleSearch}>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#77728F]" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              className="pl-10"
              placeholder="Tìm theo tên sự kiện hoặc nghệ sĩ"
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
            setStatus(event.target.value as ConcertStatus | '');
            setPage(1);
          }}
          className="h-11 border border-[#2A254D] bg-[#0C0A20] px-3 text-sm text-white outline-none focus:border-primary"
          aria-label="Lọc theo trạng thái"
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
          Đang tải danh sách sự kiện...
        </div>
      ) : data.items.length === 0 ? (
        <div className="flex min-h-72 flex-col items-center justify-center border border-dashed border-white/15 px-6 text-center">
          <CalendarDays className="size-9 text-primary" />
          <p className="mt-4 font-medium">Chưa tìm thấy sự kiện</p>
          <p className="mt-1 text-sm text-[#8E89A8]">
            Tạo sự kiện mới hoặc thay đổi điều kiện tìm kiếm.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-white/10">
          <table className="w-full min-w-[900px] border-collapse text-left text-sm">
            <thead className="bg-white/[0.03] text-xs uppercase text-[#8E89A8]">
              <tr>
                <th className="px-4 py-3 font-medium">Sự kiện</th>
                <th className="px-4 py-3 font-medium">Thời gian</th>
                <th className="px-4 py-3 font-medium">Trạng thái</th>
                <th className="px-4 py-3 font-medium">Dữ liệu</th>
                <th className="px-4 py-3 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {data.items.map((concert) => (
                <tr key={concert.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-4">
                    <p className="font-medium text-white">{concert.title}</p>
                    <p className="mt-1 text-xs text-[#8E89A8]">
                      {concert.artist_name} · {concert.venue_name}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-[#C4C0D2]">
                    {formatDate(concert.starts_at)}
                  </td>
                  <td className="px-4 py-4">
                    <ConcertStatusBadge status={concert.status} />
                  </td>
                  <td className="px-4 py-4 text-xs text-[#AAA5C0]">
                    {concert.counts?.ticket_types ?? 0} hạng vé ·{' '}
                    {concert.counts?.orders ?? 0} đơn
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex justify-end gap-1">
                      <Link
                        href={`/organizer/concerts/${concert.id}`}
                        className="inline-flex size-8 items-center justify-center text-[#AAA5C0] hover:bg-white/5 hover:text-white"
                        title="Xem chi tiết"
                      >
                        <Eye className="size-4" />
                      </Link>
                      {concert.status !== 'CANCELLED' &&
                        concert.status !== 'FINISHED' && (
                          <Link
                            href={`/organizer/concerts/${concert.id}/edit`}
                            className="inline-flex size-8 items-center justify-center text-[#AAA5C0] hover:bg-white/5 hover:text-white"
                            title="Chỉnh sửa"
                          >
                            <Pencil className="size-4" />
                          </Link>
                        )}
                      {concert.status !== 'CANCELLED' &&
                        concert.status !== 'FINISHED' && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title="Xóa hoặc hủy"
                            disabled={deletingId === concert.id}
                            onClick={() =>
                              void handleRemove(concert.id, concert.title)
                            }
                            className="text-red-300 hover:bg-red-400/10 hover:text-red-200"
                          >
                            {deletingId === concert.id ? (
                              <LoaderCircle className="animate-spin" />
                            ) : (
                              <Trash2 />
                            )}
                          </Button>
                        )}
                    </div>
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
          sự kiện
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
