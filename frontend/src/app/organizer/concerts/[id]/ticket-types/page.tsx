'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Armchair,
  ArrowLeft,
  LoaderCircle,
  Pencil,
  Plus,
  Ticket,
  Trash2,
} from 'lucide-react';
import { SeatBatchForm } from '@/components/features/organizer/seat-batch-form';
import { TicketTypeForm } from '@/components/features/organizer/ticket-type-form';
import { Button } from '@/components/ui/button';
import {
  createOrganizerSeatBatch,
  createOrganizerTicketType,
  getApiErrorMessage,
  getOrganizerConcert,
  getOrganizerSeats,
  getOrganizerTicketTypes,
  removeOrganizerTicketType,
  updateOrganizerTicketType,
  type OrganizerConcert,
  type OrganizerSeat,
  type OrganizerTicketType,
  type SeatBatchPayload,
  type TicketTypePayload,
} from '@/lib/organizer-concerts';

function formatMoney(value: string | number, currency: string) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value));
}

function formatDate(value?: string | null) {
  if (!value) return 'Theo lịch bán của sự kiện';
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

export default function OrganizerTicketTypesPage() {
  const params = useParams<{ id: string }>();
  const [concert, setConcert] = useState<OrganizerConcert | null>(null);
  const [ticketTypes, setTicketTypes] = useState<OrganizerTicketType[]>([]);
  const [editingTicketType, setEditingTicketType] =
    useState<OrganizerTicketType | null>(null);
  const [seatConfigTicketType, setSeatConfigTicketType] =
    useState<OrganizerTicketType | null>(null);
  const [seats, setSeats] = useState<OrganizerSeat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSeatLoading, setIsSeatLoading] = useState(false);
  const [isSeatSubmitting, setIsSeatSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [seatError, setSeatError] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    const [concertResult, ticketTypeResult] = await Promise.all([
      getOrganizerConcert(params.id),
      getOrganizerTicketTypes(params.id),
    ]);
    setConcert(concertResult);
    setTicketTypes(ticketTypeResult);
  }, [params.id]);

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      getOrganizerConcert(params.id),
      getOrganizerTicketTypes(params.id),
    ])
      .then(([concertResult, ticketTypeResult]) => {
        if (!isMounted) return;
        setConcert(concertResult);
        setTicketTypes(ticketTypeResult);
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

  const totals = useMemo(
    () =>
      ticketTypes.reduce(
        (summary, ticketType) => ({
          capacity: summary.capacity + ticketType.total_quantity,
          sold: summary.sold + ticketType.sold_quantity,
          reserved: summary.reserved + ticketType.reserved_quantity,
        }),
        { capacity: 0, sold: 0, reserved: 0 },
      ),
    [ticketTypes],
  );

  const handleSubmit = async (payload: TicketTypePayload) => {
    setIsSubmitting(true);
    setFormError('');

    try {
      if (editingTicketType) {
        await updateOrganizerTicketType(
          params.id,
          editingTicketType.id,
          payload,
        );
      } else {
        await createOrganizerTicketType(params.id, payload);
      }
      await loadData();
      setEditingTicketType(null);
      setSeatConfigTicketType((current) => {
        if (!current) return null;
        return current.id === editingTicketType?.id ? null : current;
      });
    } catch (requestError) {
      setFormError(getApiErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (ticketType: OrganizerTicketType) => {
    const confirmed = window.confirm(
      `Xóa hạng vé "${ticketType.name}"? Chỉ xóa được khi hạng vé chưa có giao dịch.`,
    );
    if (!confirmed) return;

    setDeletingId(ticketType.id);
    setError('');
    try {
      await removeOrganizerTicketType(params.id, ticketType.id);
      await loadData();
      if (editingTicketType?.id === ticketType.id) {
        setEditingTicketType(null);
      }
      if (seatConfigTicketType?.id === ticketType.id) {
        setSeatConfigTicketType(null);
        setSeats([]);
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setDeletingId('');
    }
  };

  const handleOpenSeatConfig = async (ticketType: OrganizerTicketType) => {
    setSeatConfigTicketType(ticketType);
    setSeatError('');
    setSeats([]);
    setIsSeatLoading(true);

    try {
      const result = await getOrganizerSeats(params.id, ticketType.id);
      setSeats(result);
    } catch (requestError) {
      setSeatError(getApiErrorMessage(requestError));
    } finally {
      setIsSeatLoading(false);
    }
  };

  const handleCreateSeats = async (payload: SeatBatchPayload) => {
    if (!seatConfigTicketType) return;

    setSeatError('');
    setIsSeatSubmitting(true);
    try {
      await createOrganizerSeatBatch(
        params.id,
        seatConfigTicketType.id,
        payload,
      );
      const [ticketTypeResult, seatResult] = await Promise.all([
        getOrganizerTicketTypes(params.id),
        getOrganizerSeats(params.id, seatConfigTicketType.id),
      ]);
      setTicketTypes(ticketTypeResult);
      setSeats(seatResult);
    } catch (requestError) {
      setSeatError(getApiErrorMessage(requestError));
    } finally {
      setIsSeatSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-72 items-center justify-center gap-2 text-sm text-[#AAA5C0]">
        <LoaderCircle className="size-4 animate-spin" />
        Đang tải hạng vé...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <Link
        href={`/organizer/concerts/${params.id}`}
        className="inline-flex items-center gap-2 text-sm text-[#AAA5C0] hover:text-white"
      >
        <ArrowLeft className="size-4" />
        Quay lại chi tiết sự kiện
      </Link>

      <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
        <div>
          <p className="text-sm text-[#8E89A8]">Cấu hình hạng vé</p>
          <h1 className="mt-2 text-3xl font-semibold">
            {concert?.title ?? 'Sự kiện'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#AAA5C0]">
            Tạo các hạng vé như SVIP, VIP, GA; cấu hình giá, tổng số lượng, thời
            gian bán riêng và giới hạn mỗi tài khoản.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setEditingTicketType(null);
            setFormError('');
          }}
        >
          <Plus />
          Hạng vé mới
        </Button>
      </header>

      {error && (
        <p className="border-l-2 border-red-400 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      <section className="grid gap-px overflow-hidden border border-white/10 bg-white/10 md:grid-cols-3">
        {[
          { label: 'Tổng sức chứa', value: totals.capacity },
          { label: 'Đã bán', value: totals.sold },
          { label: 'Đang giữ chỗ', value: totals.reserved },
        ].map((metric) => (
          <div key={metric.label} className="bg-[#0D0B1D] p-5">
            <p className="text-sm text-[#AAA5C0]">{metric.label}</p>
            <p className="mt-3 text-2xl font-semibold">{metric.value}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_420px]">
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-base font-semibold">Danh sách hạng vé</h2>
            <span className="text-sm text-[#8E89A8]">
              {ticketTypes.length} hạng vé
            </span>
          </div>

          {ticketTypes.length === 0 ? (
            <div className="flex min-h-56 flex-col items-center justify-center border border-dashed border-white/10 px-6 py-10 text-center">
              <Ticket className="size-8 text-primary" />
              <p className="mt-4 text-sm font-medium">Chưa có hạng vé</p>
              <p className="mt-2 max-w-md text-sm text-[#8E89A8]">
                Tạo hạng vé đầu tiên để bắt đầu cấu hình giá và số lượng bán.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden border border-white/10">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-white/[0.03] text-[#AAA5C0]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Hạng vé</th>
                    <th className="px-4 py-3 font-medium">Giá</th>
                    <th className="px-4 py-3 font-medium">Số lượng</th>
                    <th className="px-4 py-3 font-medium">Loại</th>
                    <th className="px-4 py-3 font-medium">Lịch bán</th>
                    <th className="px-4 py-3 text-right font-medium">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {ticketTypes.map((ticketType) => {
                    const remaining =
                      ticketType.total_quantity -
                      ticketType.sold_quantity -
                      ticketType.reserved_quantity;

                    return (
                      <tr
                        key={ticketType.id}
                        className="bg-[#0D0B1D] align-top hover:bg-white/[0.03]"
                      >
                        <td className="px-4 py-4">
                          <p className="font-semibold">{ticketType.name}</p>
                          <p className="mt-1 text-xs text-[#8E89A8]">
                            {ticketType.code} · Tối đa {ticketType.max_per_user}{' '}
                            vé/tài khoản
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          {formatMoney(ticketType.price, ticketType.currency)}
                        </td>
                        <td className="px-4 py-4 text-[#C4C0D2]">
                          <p>Tổng: {ticketType.total_quantity}</p>
                          <p className="mt-1 text-xs text-[#8E89A8]">
                            Đã bán {ticketType.sold_quantity} · Giữ chỗ{' '}
                            {ticketType.reserved_quantity} · Còn {remaining}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <span className="inline-flex items-center border border-white/10 px-2 py-1 text-xs text-[#C4C0D2]">
                            {ticketType.type === 'SEATING'
                              ? 'Có ghế'
                              : 'Vé đứng'}
                          </span>
                          {ticketType.type === 'SEATING' && (
                            <p className="mt-2 text-xs text-[#8E89A8]">
                              {ticketType._count?.seats ?? 0} ghế
                            </p>
                          )}
                          {ticketType.color_code && (
                            <span className="mt-2 inline-flex items-center gap-2 text-xs text-[#8E89A8]">
                              <span
                                className="size-3 border border-white/20"
                                style={{
                                  backgroundColor: ticketType.color_code,
                                }}
                              />
                              {ticketType.svg_ref || 'chưa map SVG'}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-4 text-xs text-[#C4C0D2]">
                          <p>Mở: {formatDate(ticketType.sales_starts_at)}</p>
                          <p className="mt-1">
                            Đóng: {formatDate(ticketType.sales_ends_at)}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex justify-end gap-2">
                            {ticketType.type === 'SEATING' && (
                              <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                title="Cấu hình ghế"
                                onClick={() =>
                                  void handleOpenSeatConfig(ticketType)
                                }
                              >
                                <Armchair />
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="icon"
                              variant="outline"
                              title="Sửa hạng vé"
                              onClick={() => {
                                setEditingTicketType(ticketType);
                                setFormError('');
                              }}
                            >
                              <Pencil />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="destructive"
                              title="Xóa hạng vé"
                              disabled={deletingId === ticketType.id}
                              onClick={() => void handleDelete(ticketType)}
                            >
                              {deletingId === ticketType.id ? (
                                <LoaderCircle className="animate-spin" />
                              ) : (
                                <Trash2 />
                              )}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="h-fit border border-white/10 bg-[#0D0B1D] p-5">
          <div className="mb-5">
            <h2 className="text-base font-semibold">
              {editingTicketType ? 'Sửa hạng vé' : 'Thêm hạng vé'}
            </h2>
            <p className="mt-2 text-sm text-[#8E89A8]">
              {editingTicketType
                ? 'Cập nhật thông tin hạng vé đã chọn.'
                : 'Hạng vé mới sẽ được gắn vào sự kiện hiện tại.'}
            </p>
          </div>

          <TicketTypeForm
            key={editingTicketType?.id ?? 'new-ticket-type'}
            initialTicketType={editingTicketType ?? undefined}
            isSubmitting={isSubmitting}
            serverError={formError}
            submitLabel={editingTicketType ? 'Lưu thay đổi' : 'Tạo hạng vé'}
            onCancel={
              editingTicketType
                ? () => {
                    setEditingTicketType(null);
                    setFormError('');
                  }
                : undefined
            }
            onSubmit={handleSubmit}
          />
        </aside>

        <aside className="h-fit border border-white/10 bg-[#0D0B1D] p-5 xl:col-start-2">
          <div className="mb-5">
            <h2 className="text-base font-semibold">Cấu hình ghế seating</h2>
            <p className="mt-2 text-sm text-[#8E89A8]">
              Chọn một zone SEATING trong bảng để sinh ghế theo hàng, ví dụ A1
              đến A20.
            </p>
          </div>

          {!seatConfigTicketType ? (
            <p className="border border-dashed border-white/10 px-4 py-8 text-center text-sm text-[#8E89A8]">
              Chưa chọn zone seating.
            </p>
          ) : (
            <div className="space-y-5">
              <div className="border border-white/10 p-4">
                <p className="font-medium">{seatConfigTicketType.name}</p>
                <p className="mt-1 text-sm text-[#8E89A8]">
                  {seatConfigTicketType.code} · Sức chứa{' '}
                  {seatConfigTicketType.total_quantity} · Đã tạo {seats.length}{' '}
                  ghế
                </p>
              </div>

              <SeatBatchForm
                isSubmitting={isSeatSubmitting}
                serverError={seatError}
                onSubmit={handleCreateSeats}
              />

              <div className="border-t border-white/10 pt-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Danh sách ghế</h3>
                  {isSeatLoading && (
                    <LoaderCircle className="size-4 animate-spin text-[#8E89A8]" />
                  )}
                </div>
                {seats.length === 0 ? (
                  <p className="text-sm text-[#8E89A8]">Chưa có ghế.</p>
                ) : (
                  <div className="grid max-h-72 grid-cols-5 gap-2 overflow-y-auto pr-1">
                    {seats.map((seat) => (
                      <span
                        key={seat.id}
                        className="border border-white/10 bg-white/[0.03] px-2 py-1 text-center text-xs text-[#C4C0D2]"
                        title={seat.svg_ref || undefined}
                      >
                        {seat.seat_code}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
