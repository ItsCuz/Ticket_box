'use client';

import { useState } from 'react';
import { LoaderCircle, Save, UploadCloud, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toFrontendAssetUrl, uploadFile } from '@/lib/api/upload';
import type {
  ConcertPayload,
  EventCategory,
  OrganizerConcert,
} from '@/lib/organizer-concerts';

interface ConcertFormProps {
  initialConcert?: OrganizerConcert;
  submitLabel: string;
  isSubmitting: boolean;
  serverError?: string;
  onSubmit: (payload: ConcertPayload) => Promise<void>;
}

interface ConcertFormState {
  title: string;
  category: EventCategory;
  artist_name: string;
  description: string;
  seat_map_url: string;
  venue_name: string;
  venue_address: string;
  starts_at: string;
  ends_at: string;
  sales_starts_at: string;
  sales_ends_at: string;
}

const categoryOptions: Array<{ value: EventCategory; label: string }> = [
  { value: 'CONCERT', label: 'Concert' },
  { value: 'FESTIVAL', label: 'Festival' },
  { value: 'THEATER', label: 'Sân khấu - Nghệ thuật' },
  { value: 'SPORTS', label: 'Thể thao' },
];

function toLocalDateTime(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function initialState(concert?: OrganizerConcert): ConcertFormState {
  return {
    title: concert?.title ?? '',
    category: concert?.category ?? 'CONCERT',
    artist_name: concert?.artist_name ?? '',
    description: concert?.description ?? '',
    seat_map_url: concert?.seat_map_url ?? '',
    venue_name: concert?.venue_name ?? '',
    venue_address: concert?.venue_address ?? '',
    starts_at: toLocalDateTime(concert?.starts_at),
    ends_at: toLocalDateTime(concert?.ends_at),
    sales_starts_at: toLocalDateTime(concert?.sales_starts_at),
    sales_ends_at: toLocalDateTime(concert?.sales_ends_at),
  };
}

export function ConcertForm({
  initialConcert,
  submitLabel,
  isSubmitting,
  serverError,
  onSubmit,
}: ConcertFormProps) {
  const [form, setForm] = useState<ConcertFormState>(() =>
    initialState(initialConcert),
  );
  const [validationError, setValidationError] = useState('');
  const [isUploadingMap, setIsUploadingMap] = useState(false);

  const setField = (field: keyof ConcertFormState, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError('');

    const startsAt = new Date(form.starts_at);
    const endsAt = form.ends_at ? new Date(form.ends_at) : null;
    const salesStartsAt = new Date(form.sales_starts_at);
    const salesEndsAt = new Date(form.sales_ends_at);

    if (salesStartsAt >= salesEndsAt) {
      setValidationError('Thời gian mở bán phải trước thời gian đóng bán.');
      return;
    }
    if (salesEndsAt > startsAt) {
      setValidationError(
        'Thời gian đóng bán không được sau thời gian bắt đầu concert.',
      );
      return;
    }
    if (endsAt && startsAt >= endsAt) {
      setValidationError(
        'Thời gian kết thúc phải sau thời gian bắt đầu concert.',
      );
      return;
    }

    await onSubmit({
      title: form.title.trim(),
      category: form.category,
      artist_name: form.artist_name.trim(),
      description: form.description.trim() || undefined,
      seat_map_url: form.seat_map_url.trim() || undefined,
      venue_name: form.venue_name.trim(),
      venue_address: form.venue_address.trim() || undefined,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt?.toISOString(),
      sales_starts_at: salesStartsAt.toISOString(),
      sales_ends_at: salesEndsAt.toISOString(),
    });
  };

  const handleOverviewMapUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const isSvg =
      file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');
    if (!isSvg) {
      setValidationError('Chỉ hỗ trợ upload file SVG cho sơ đồ tổng quan.');
      return;
    }

    setValidationError('');
    setIsUploadingMap(true);
    try {
      const publicUrl = await uploadFile(file, 'layouts');
      setField('seat_map_url', publicUrl);
    } catch {
      setValidationError('Upload SVG thất bại. Vui lòng thử lại.');
    } finally {
      setIsUploadingMap(false);
    }
  };

  const error = validationError || serverError;

  return (
    <form className="space-y-8" onSubmit={handleSubmit}>
      <section className="border-t border-white/10 pt-6">
        <h2 className="text-base font-semibold">Thông tin sự kiện</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="title">Tên sự kiện</Label>
            <Input
              id="title"
              value={form.title}
              onChange={(event) => setField('title', event.target.value)}
              minLength={3}
              maxLength={200}
              placeholder="TicketBox Live Concert 2026"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Loại sự kiện</Label>
            <select
              id="category"
              value={form.category}
              onChange={(event) =>
                setField('category', event.target.value as EventCategory)
              }
              className="h-11 w-full border border-[#2A254D] bg-[#0C0A20] px-4 py-2 text-sm text-white outline-none focus:border-primary focus:ring-3 focus:ring-primary/50"
            >
              {categoryOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="artist_name">Tên nghệ sĩ</Label>
            <Input
              id="artist_name"
              value={form.artist_name}
              onChange={(event) => setField('artist_name', event.target.value)}
              minLength={2}
              maxLength={150}
              placeholder="Tên nghệ sĩ hoặc nhóm nhạc"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="venue_name">Tên địa điểm</Label>
            <Input
              id="venue_name"
              value={form.venue_name}
              onChange={(event) => setField('venue_name', event.target.value)}
              minLength={2}
              maxLength={200}
              placeholder="Sân vận động Mỹ Đình"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="venue_address">Địa chỉ</Label>
            <Input
              id="venue_address"
              value={form.venue_address}
              onChange={(event) =>
                setField('venue_address', event.target.value)
              }
              maxLength={500}
              placeholder="Nam Từ Liêm, Hà Nội"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="description">Mô tả</Label>
            <textarea
              id="description"
              value={form.description}
              onChange={(event) => setField('description', event.target.value)}
              maxLength={5000}
              rows={5}
              className="w-full resize-y border border-[#2A254D] bg-[#0C0A20] px-4 py-3 text-sm text-white outline-none placeholder:text-[#77728F] focus:border-primary focus:ring-3 focus:ring-primary/30"
              placeholder="Giới thiệu ngắn về sự kiện..."
            />
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 pt-6">
        <h2 className="text-base font-semibold">Sơ đồ tổng quan</h2>
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
          <div className="space-y-2">
            <Label htmlFor="seat_map_url">File SVG tổng quan</Label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 border border-[#352F5F] px-3 text-sm font-medium text-white hover:bg-[#352F5F]/40">
                {isUploadingMap ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <UploadCloud className="size-4" />
                )}
                <span>
                  {isUploadingMap ? 'Đang upload...' : 'Chọn file SVG'}
                </span>
                <input
                  type="file"
                  accept=".svg,image/svg+xml"
                  className="hidden"
                  disabled={isUploadingMap}
                  onChange={(event) => void handleOverviewMapUpload(event)}
                />
              </label>
              {form.seat_map_url && (
                <span className="min-w-0 flex-1 truncate text-sm text-emerald-300">
                  Đã upload SVG tổng quan
                </span>
              )}
              {form.seat_map_url && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  title="Xóa sơ đồ"
                  onClick={() => setField('seat_map_url', '')}
                >
                  <X />
                </Button>
              )}
            </div>
          </div>

          <div className="flex min-h-32 items-center justify-center border border-white/10 bg-white/[0.03]">
            {form.seat_map_url ? (
              <object
                data={toFrontendAssetUrl(form.seat_map_url)}
                type="image/svg+xml"
                aria-label="Sơ đồ tổng quan"
                className="max-h-32 max-w-full"
              >
                <span className="px-4 text-center text-sm text-[#8E89A8]">
                  Không thể hiển thị sơ đồ
                </span>
              </object>
            ) : (
              <span className="px-4 text-center text-sm text-[#8E89A8]">
                Chưa có sơ đồ
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 pt-6">
        <h2 className="text-base font-semibold">Thời gian tổ chức</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="starts_at">Bắt đầu sự kiện</Label>
            <Input
              id="starts_at"
              type="datetime-local"
              value={form.starts_at}
              onChange={(event) => setField('starts_at', event.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ends_at">Kết thúc sự kiện</Label>
            <Input
              id="ends_at"
              type="datetime-local"
              value={form.ends_at}
              onChange={(event) => setField('ends_at', event.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 pt-6">
        <h2 className="text-base font-semibold">Thời gian bán vé</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="sales_starts_at">Mở bán</Label>
            <Input
              id="sales_starts_at"
              type="datetime-local"
              value={form.sales_starts_at}
              onChange={(event) =>
                setField('sales_starts_at', event.target.value)
              }
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="sales_ends_at">Đóng bán</Label>
            <Input
              id="sales_ends_at"
              type="datetime-local"
              value={form.sales_ends_at}
              onChange={(event) =>
                setField('sales_ends_at', event.target.value)
              }
              required
            />
          </div>
        </div>
      </section>

      {error && (
        <p
          className="border-l-2 border-red-400 bg-red-400/10 px-4 py-3 text-sm text-red-300"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="flex justify-end border-t border-white/10 pt-6">
        <Button type="submit" disabled={isSubmitting || isUploadingMap}>
          {isSubmitting ? <LoaderCircle className="animate-spin" /> : <Save />}
          {isSubmitting ? 'Đang lưu...' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
