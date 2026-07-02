'use client';

import { useState } from 'react';
import { LoaderCircle, Save, UploadCloud, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { uploadFile } from '@/lib/api/upload';
import type {
  OrganizerTicketType,
  TicketTypePayload,
  TicketZoneType,
} from '@/lib/organizer-concerts';

interface TicketTypeFormProps {
  initialTicketType?: OrganizerTicketType;
  isSubmitting: boolean;
  serverError?: string;
  submitLabel: string;
  onCancel?: () => void;
  onSubmit: (payload: TicketTypePayload) => Promise<void>;
}

interface TicketTypeFormState {
  code: string;
  name: string;
  price: string;
  currency: string;
  total_quantity: string;
  max_per_user: string;
  type: TicketZoneType;
  color_code: string;
  svg_ref: string;
  detailed_map_url: string;
  sales_starts_at: string;
  sales_ends_at: string;
}

function toLocalDateTime(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function initialState(ticketType?: OrganizerTicketType): TicketTypeFormState {
  return {
    code: ticketType?.code ?? '',
    name: ticketType?.name ?? '',
    price: ticketType?.price ? String(ticketType.price) : '',
    currency: ticketType?.currency ?? 'VND',
    total_quantity: ticketType?.total_quantity
      ? String(ticketType.total_quantity)
      : '',
    max_per_user: ticketType?.max_per_user
      ? String(ticketType.max_per_user)
      : '2',
    type: ticketType?.type ?? 'SEATING',
    color_code: ticketType?.color_code ?? '#8B5CF6',
    svg_ref: ticketType?.svg_ref ?? '',
    detailed_map_url: ticketType?.detailed_map_url ?? '',
    sales_starts_at: toLocalDateTime(ticketType?.sales_starts_at),
    sales_ends_at: toLocalDateTime(ticketType?.sales_ends_at),
  };
}

export function TicketTypeForm({
  initialTicketType,
  isSubmitting,
  serverError,
  submitLabel,
  onCancel,
  onSubmit,
}: TicketTypeFormProps) {
  const [form, setForm] = useState<TicketTypeFormState>(() =>
    initialState(initialTicketType),
  );
  const [validationError, setValidationError] = useState('');
  const [isUploadingMap, setIsUploadingMap] = useState(false);

  const setField = (field: keyof TicketTypeFormState, value: string) => {
    setForm((current) => ({
      ...current,
      [field]:
        field === 'code' || field === 'currency' ? value.toUpperCase() : value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError('');

    const price = Number(form.price);
    const totalQuantity = Number(form.total_quantity);
    const maxPerUser = Number(form.max_per_user);
    const salesStartsAt = form.sales_starts_at
      ? new Date(form.sales_starts_at)
      : null;
    const salesEndsAt = form.sales_ends_at
      ? new Date(form.sales_ends_at)
      : null;

    if (!/^[A-Z0-9_-]+$/.test(form.code.trim())) {
      setValidationError(
        'Ma hang ve chi duoc gom chu in hoa, so, dau gach ngang hoac gach duoi.',
      );
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setValidationError('Gia ve phai la so khong am.');
      return;
    }
    if (!Number.isInteger(totalQuantity) || totalQuantity < 1) {
      setValidationError('Tong so ve phai la so nguyen lon hon 0.');
      return;
    }
    if (!Number.isInteger(maxPerUser) || maxPerUser < 1 || maxPerUser > 20) {
      setValidationError('Gioi han moi tai khoan phai tu 1 den 20 ve.');
      return;
    }
    if (salesStartsAt && salesEndsAt && salesStartsAt >= salesEndsAt) {
      setValidationError('Thoi gian mo ban phai truoc thoi gian dong ban.');
      return;
    }

    await onSubmit({
      code: form.code.trim(),
      name: form.name.trim(),
      price,
      currency: form.currency.trim() || 'VND',
      total_quantity: totalQuantity,
      max_per_user: maxPerUser,
      type: form.type,
      color_code: form.color_code.trim() || undefined,
      svg_ref: form.svg_ref.trim() || undefined,
      detailed_map_url: form.detailed_map_url.trim() || undefined,
      sales_starts_at: salesStartsAt?.toISOString(),
      sales_ends_at: salesEndsAt?.toISOString(),
    });
  };

  const handleSvgUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setValidationError('');

    const isSvg =
      file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');

    if (!isSvg) {
      setValidationError('Chi ho tro upload file SVG cho so do ghe.');
      return;
    }

    setIsUploadingMap(true);
    try {
      const publicUrl = await uploadFile(file, 'layouts');
      setField('detailed_map_url', publicUrl);
    } catch {
      setValidationError('Upload SVG that bai. Vui long thu lai.');
    } finally {
      setIsUploadingMap(false);
    }
  };

  const error = validationError || serverError;

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="ticket-code">Ma hang ve</Label>
          <Input
            id="ticket-code"
            value={form.code}
            onChange={(event) => setField('code', event.target.value)}
            minLength={2}
            maxLength={30}
            placeholder="SVIP"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ticket-name">Ten hang ve</Label>
          <Input
            id="ticket-name"
            value={form.name}
            onChange={(event) => setField('name', event.target.value)}
            minLength={2}
            maxLength={120}
            placeholder="Super VIP"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ticket-price">Gia ve</Label>
          <Input
            id="ticket-price"
            type="number"
            min={0}
            step={1000}
            value={form.price}
            onChange={(event) => setField('price', event.target.value)}
            placeholder="2500000"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ticket-currency">Tien te</Label>
          <Input
            id="ticket-currency"
            value={form.currency}
            onChange={(event) => setField('currency', event.target.value)}
            minLength={3}
            maxLength={3}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ticket-total">Tong so ve</Label>
          <Input
            id="ticket-total"
            type="number"
            min={1}
            value={form.total_quantity}
            onChange={(event) => setField('total_quantity', event.target.value)}
            placeholder="500"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ticket-max">Gioi han moi tai khoan</Label>
          <Input
            id="ticket-max"
            type="number"
            min={1}
            max={20}
            value={form.max_per_user}
            onChange={(event) => setField('max_per_user', event.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ticket-type">Loai khu</Label>
          <select
            id="ticket-type"
            value={form.type}
            onChange={(event) =>
              setField('type', event.target.value as TicketZoneType)
            }
            className="h-11 w-full border border-[#2A254D] bg-[#0C0A20] px-4 py-2 text-sm text-white outline-none focus:border-primary focus:ring-3 focus:ring-primary/50"
          >
            <option value="SEATING">SEATING - co ghe</option>
            <option value="STANDING">STANDING - ve dung</option>
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="ticket-color">Mau hien thi</Label>
          <Input
            id="ticket-color"
            value={form.color_code}
            onChange={(event) => setField('color_code', event.target.value)}
            maxLength={20}
            placeholder="#8B5CF6"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ticket-svg-ref">SVG ref zone</Label>
          <Input
            id="ticket-svg-ref"
            value={form.svg_ref}
            onChange={(event) => setField('svg_ref', event.target.value)}
            maxLength={100}
            placeholder="zone_vip"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ticket-map-url">SVG chi tiet</Label>
          <div className="flex gap-2">
            <Input
              id="ticket-map-url"
              value={form.detailed_map_url}
              onChange={(event) =>
                setField('detailed_map_url', event.target.value)
              }
              maxLength={1000}
              placeholder="https://.../vip-map.svg"
            />
            <label className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 border border-[#352F5F] px-3 text-sm font-medium text-white hover:bg-[#352F5F]/40">
              {isUploadingMap ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <UploadCloud className="size-4" />
              )}
              <span className="sr-only">Upload SVG</span>
              <input
                type="file"
                accept=".svg,image/svg+xml"
                className="hidden"
                disabled={isUploadingMap}
                onChange={(event) => void handleSvgUpload(event)}
              />
            </label>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="ticket-sales-start">Mo ban rieng</Label>
          <Input
            id="ticket-sales-start"
            type="datetime-local"
            value={form.sales_starts_at}
            onChange={(event) =>
              setField('sales_starts_at', event.target.value)
            }
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ticket-sales-end">Dong ban rieng</Label>
          <Input
            id="ticket-sales-end"
            type="datetime-local"
            value={form.sales_ends_at}
            onChange={(event) => setField('sales_ends_at', event.target.value)}
          />
        </div>
      </div>

      {error && (
        <p
          className="border-l-2 border-red-400 bg-red-400/10 px-4 py-3 text-sm text-red-300"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 pt-5">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            <X />
            Huy
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <LoaderCircle className="animate-spin" /> : <Save />}
          {isSubmitting ? 'Dang luu...' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
