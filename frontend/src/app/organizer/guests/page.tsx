'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  LoaderCircle,
  Search,
  UploadCloud,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  getApiErrorMessage,
  getOrganizerConcerts,
  type OrganizerConcert,
} from '@/lib/organizer-concerts';
import {
  downloadGuestImportErrorReport,
  getGuestImportBatches,
  getVipGuests,
  importVipGuests,
  type GuestImportBatch,
  type GuestImportResult,
  type GuestListResponse,
  type GuestStatus,
} from '@/lib/organizer-guests';
import { formatOrganizerDate } from '@/lib/organizer-insights';

const statusOptions: Array<{ value: GuestStatus | ''; label: string }> = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'IMPORTED', label: 'Đã import' },
  { value: 'TICKET_ISSUED', label: 'Đã phát vé' },
  { value: 'CHECKED_IN', label: 'Đã check-in' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

const emptyGuests: GuestListResponse = {
  items: [],
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    total_pages: 0,
  },
};

function getGuestStatusClass(status: GuestStatus) {
  switch (status) {
    case 'IMPORTED':
      return 'border-sky-400/25 bg-sky-400/10 text-sky-300';
    case 'TICKET_ISSUED':
      return 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300';
    case 'CHECKED_IN':
      return 'border-primary/30 bg-primary/10 text-primary';
    case 'CANCELLED':
      return 'border-red-400/25 bg-red-400/10 text-red-300';
    default:
      return 'border-white/15 bg-white/5 text-[#AAA5C0]';
  }
}

export default function OrganizerGuestsPage() {
  const [concerts, setConcerts] = useState<OrganizerConcert[]>([]);
  const [selectedConcertId, setSelectedConcertId] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [lastImport, setLastImport] = useState<GuestImportResult | null>(null);
  const [guests, setGuests] = useState<GuestListResponse>(emptyGuests);
  const [batches, setBatches] = useState<GuestImportBatch[]>([]);
  const [batchCount, setBatchCount] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<GuestStatus | ''>('');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState('');

  const fetchGuests = useCallback(
    () =>
      getVipGuests({
        page,
        limit: 10,
        concert_id: selectedConcertId || undefined,
        status: status || undefined,
        search: search || undefined,
      }),
    [page, search, selectedConcertId, status],
  );

  const refreshData = useCallback(async () => {
    const [guestResult, batchResult] = await Promise.all([
      fetchGuests(),
      getGuestImportBatches({
        page: 1,
        limit: 5,
        concert_id: selectedConcertId || undefined,
      }),
    ]);
    setGuests(guestResult);
    setBatches(batchResult.items);
    setBatchCount(batchResult.pagination.total);
  }, [fetchGuests, selectedConcertId]);

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      getOrganizerConcerts({
        page: 1,
        limit: 50,
        sort: 'starts_at',
        order: 'desc',
      }),
      fetchGuests(),
      getGuestImportBatches({
        page: 1,
        limit: 5,
        concert_id: selectedConcertId || undefined,
      }),
    ])
      .then(([concertResult, guestResult, batchResult]) => {
        if (isMounted) {
          setConcerts(concertResult.items);
          setGuests(guestResult);
          setBatches(batchResult.items);
          setBatchCount(batchResult.pagination.total);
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
  }, [fetchGuests, selectedConcertId]);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsLoading(true);
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleImport = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedConcertId) {
      setError('Vui lòng chọn concert trước khi import.');
      return;
    }
    if (!selectedFile) {
      setError('Vui lòng chọn file CSV.');
      return;
    }

    setError('');
    setIsImporting(true);
    setLastImport(null);

    try {
      const result = await importVipGuests(selectedConcertId, selectedFile);
      setLastImport(result);
      setSelectedFile(null);
      await refreshData();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsImporting(false);
      setIsLoading(false);
    }
  };

  const handleDownloadReport = async (batch: GuestImportBatch) => {
    setError('');
    try {
      await downloadGuestImportErrorReport(batch.id, batch.file_name);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <header>
        <p className="text-sm text-[#8E89A8]">Organizer Console</p>
        <h1 className="mt-1 text-2xl font-semibold">Khách mời VIP</h1>
        <p className="mt-2 text-sm text-[#AAA5C0]">
          Import CSV khách mời VIP, bỏ qua dòng lỗi và theo dõi danh sách khách
          đã lưu.
        </p>
      </header>

      {error && (
        <p className="border-l-2 border-red-400 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      <section className="grid gap-6 xl:grid-cols-[420px_1fr]">
        <form
          className="space-y-4 border border-white/10 bg-[#0D0B1D] p-5"
          onSubmit={handleImport}
        >
          <div>
            <h2 className="font-semibold">Import CSV</h2>
            <p className="mt-1 text-sm text-[#8E89A8]">
              Header bắt buộc: full_name, email, phone, guest_code.
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="guest-concert" className="text-sm text-[#AAA5C0]">
              Concert
            </label>
            <select
              id="guest-concert"
              value={selectedConcertId}
              onChange={(event) => {
                setSelectedConcertId(event.target.value);
                setPage(1);
                setError('');
                setIsLoading(true);
              }}
              className="h-11 w-full border border-[#2A254D] bg-[#0C0A20] px-3 text-sm text-white outline-none focus:border-primary"
            >
              <option value="">Tất cả concert</option>
              {concerts.map((concert) => (
                <option key={concert.id} value={concert.id}>
                  {concert.title}
                </option>
              ))}
            </select>
          </div>

          <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center border border-dashed border-white/20 px-4 text-center hover:border-primary/60">
            <FileSpreadsheet className="size-8 text-primary" />
            <span className="mt-3 text-sm font-medium">
              {selectedFile ? selectedFile.name : 'Chọn file CSV'}
            </span>
            <span className="mt-1 text-xs text-[#8E89A8]">
              Tối đa 5MB, định dạng .csv
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(event) => {
                setSelectedFile(event.target.files?.[0] ?? null);
              }}
            />
          </label>

          <Button
            type="submit"
            className="w-full"
            disabled={isImporting || !selectedConcertId || !selectedFile}
          >
            {isImporting ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <UploadCloud />
            )}
            Import khách VIP
          </Button>

          {lastImport && (
            <div className="border border-white/10 bg-white/[0.03] p-4 text-sm">
              <p className="font-medium text-white">Kết quả import</p>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-lg font-semibold">
                    {lastImport.summary.total_rows}
                  </p>
                  <p className="text-xs text-[#8E89A8]">Tổng dòng</p>
                </div>
                <div>
                  <p className="text-lg font-semibold text-emerald-300">
                    {lastImport.summary.success_rows}
                  </p>
                  <p className="text-xs text-[#8E89A8]">Thành công</p>
                </div>
                <div>
                  <p className="text-lg font-semibold text-red-300">
                    {lastImport.summary.failed_rows}
                  </p>
                  <p className="text-xs text-[#8E89A8]">Bỏ qua</p>
                </div>
              </div>

              {lastImport.errors.length > 0 && (
                <div className="mt-3 space-y-1 text-xs text-red-200">
                  {lastImport.errors.slice(0, 5).map((item) => (
                    <p key={`${item.row}-${item.reason}`}>
                      Dòng {item.row}: {item.reason}
                    </p>
                  ))}
                </div>
              )}
              {lastImport.batch.error_log_url && (
                <Button
                  type="button"
                  variant="outline"
                  className="mt-3 w-full"
                  onClick={() => handleDownloadReport(lastImport.batch)}
                >
                  <Download />
                  Tải báo cáo dòng lỗi/trùng
                </Button>
              )}
            </div>
          )}
        </form>

        <section className="space-y-4">
          <div className="grid gap-px overflow-hidden rounded-md border border-white/10 bg-white/10 sm:grid-cols-3">
            <div className="bg-[#0D0B1D] p-4">
              <p className="text-sm text-[#AAA5C0]">Tổng khách</p>
              <p className="mt-2 text-2xl font-semibold">
                {guests.pagination.total}
              </p>
            </div>
            <div className="bg-[#0D0B1D] p-4">
              <p className="text-sm text-[#AAA5C0]">Batch import</p>
              <p className="mt-2 text-2xl font-semibold">{batchCount}</p>
            </div>
            <div className="bg-[#0D0B1D] p-4">
              <p className="text-sm text-[#AAA5C0]">Concert đang lọc</p>
              <p className="mt-2 truncate text-2xl font-semibold">
                {selectedConcertId ? '1' : concerts.length}
              </p>
            </div>
          </div>

          {batches.length > 0 && (
            <div className="overflow-x-auto border border-white/10">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead className="bg-white/[0.03] text-xs uppercase text-[#8E89A8]">
                  <tr>
                    <th className="px-4 py-3 font-medium">File import</th>
                    <th className="px-4 py-3 font-medium">Kết quả</th>
                    <th className="px-4 py-3 font-medium">Thời gian</th>
                    <th className="px-4 py-3 font-medium">Báo cáo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {batches.map((batch) => (
                    <tr key={batch.id}>
                      <td className="px-4 py-3 text-white">
                        {batch.file_name}
                      </td>
                      <td className="px-4 py-3 text-[#AAA5C0]">
                        {batch.success_rows} thành công · {batch.failed_rows} bỏ
                        qua
                      </td>
                      <td className="px-4 py-3 text-[#AAA5C0]">
                        {formatOrganizerDate(batch.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        {batch.error_log_url ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDownloadReport(batch)}
                          >
                            <Download />
                            Tải file
                          </Button>
                        ) : (
                          <span className="text-xs text-emerald-300">
                            Không có lỗi
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-col gap-3 border-y border-white/10 py-4 md:flex-row">
            <form className="flex flex-1 gap-2" onSubmit={handleSearch}>
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#77728F]" />
                <Input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  className="pl-10"
                  placeholder="Tìm tên, email, SĐT hoặc mã khách"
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
                setStatus(event.target.value as GuestStatus | '');
                setPage(1);
              }}
              className="h-11 border border-[#2A254D] bg-[#0C0A20] px-3 text-sm text-white outline-none focus:border-primary"
              aria-label="Lọc trạng thái khách VIP"
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {isLoading ? (
            <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-[#AAA5C0]">
              <LoaderCircle className="size-4 animate-spin" />
              Đang tải danh sách khách VIP...
            </div>
          ) : guests.items.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center border border-dashed border-white/15 px-6 text-center">
              <Users className="size-9 text-primary" />
              <p className="mt-4 font-medium">Chưa có khách VIP</p>
              <p className="mt-1 text-sm text-[#8E89A8]">
                Chọn concert và import CSV để bắt đầu.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-white/10">
              <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                <thead className="bg-white/[0.03] text-xs uppercase text-[#8E89A8]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Khách mời</th>
                    <th className="px-4 py-3 font-medium">Liên hệ</th>
                    <th className="px-4 py-3 font-medium">Mã khách</th>
                    <th className="px-4 py-3 font-medium">Concert</th>
                    <th className="px-4 py-3 font-medium">Trạng thái</th>
                    <th className="px-4 py-3 font-medium">Ngày import</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {guests.items.map((guest) => (
                    <tr key={guest.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-4 font-medium text-white">
                        {guest.full_name}
                      </td>
                      <td className="px-4 py-4 text-[#AAA5C0]">
                        <p>{guest.email}</p>
                        <p className="mt-1 text-xs text-[#8E89A8]">
                          {guest.phone}
                        </p>
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-[#C4C0D2]">
                        {guest.guest_code}
                      </td>
                      <td className="px-4 py-4 text-[#AAA5C0]">
                        {guest.concert.title}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-xs ${getGuestStatusClass(
                            guest.status,
                          )}`}
                        >
                          {guest.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-[#AAA5C0]">
                        {formatOrganizerDate(guest.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <footer className="flex items-center justify-between text-sm text-[#8E89A8]">
            <p>
              Tổng cộng{' '}
              <span className="text-white">{guests.pagination.total}</span>{' '}
              khách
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
                {guests.pagination.page}/
                {Math.max(guests.pagination.total_pages, 1)}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Trang sau"
                title="Trang sau"
                disabled={page >= guests.pagination.total_pages}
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
        </section>
      </section>
    </div>
  );
}
