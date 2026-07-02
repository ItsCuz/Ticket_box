'use client';

import { useState } from 'react';
import { Armchair, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { SeatBatchPayload } from '@/lib/organizer-concerts';

interface SeatBatchFormProps {
  isSubmitting: boolean;
  serverError?: string;
  onSubmit: (payload: SeatBatchPayload) => Promise<void>;
}

export function SeatBatchForm({
  isSubmitting,
  serverError,
  onSubmit,
}: SeatBatchFormProps) {
  const [rowLabel, setRowLabel] = useState('A');
  const [startNumber, setStartNumber] = useState('1');
  const [quantity, setQuantity] = useState('20');
  const [svgPrefix, setSvgPrefix] = useState('');
  const [validationError, setValidationError] = useState('');

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError('');

    const parsedStartNumber = Number(startNumber);
    const parsedQuantity = Number(quantity);

    if (!rowLabel.trim()) {
      setValidationError('Vui long nhap ten hang ghe.');
      return;
    }

    if (!Number.isInteger(parsedStartNumber) || parsedStartNumber < 1) {
      setValidationError('So bat dau phai la so nguyen lon hon 0.');
      return;
    }

    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      setValidationError('So luong ghe phai la so nguyen lon hon 0.');
      return;
    }

    await onSubmit({
      row_label: rowLabel.trim(),
      start_number: parsedStartNumber,
      quantity: parsedQuantity,
      svg_prefix: svgPrefix.trim() || undefined,
    });
  };

  const error = validationError || serverError;

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="seat-row">Hang</Label>
          <Input
            id="seat-row"
            value={rowLabel}
            maxLength={20}
            onChange={(event) => setRowLabel(event.target.value.toUpperCase())}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="seat-start">Bat dau</Label>
          <Input
            id="seat-start"
            type="number"
            min={1}
            value={startNumber}
            onChange={(event) => setStartNumber(event.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="seat-quantity">So luong</Label>
          <Input
            id="seat-quantity"
            type="number"
            min={1}
            max={500}
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="seat-svg-prefix">SVG prefix</Label>
        <Input
          id="seat-svg-prefix"
          value={svgPrefix}
          onChange={(event) => setSvgPrefix(event.target.value)}
          maxLength={100}
          placeholder="vip"
        />
      </div>

      {error && (
        <p className="border-l-2 border-red-400 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? (
          <LoaderCircle className="animate-spin" />
        ) : (
          <Armchair />
        )}
        {isSubmitting ? 'Dang tao ghe...' : 'Tao day ghe'}
      </Button>
    </form>
  );
}
