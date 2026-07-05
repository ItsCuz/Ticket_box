'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { ConcertForm } from '@/components/features/organizer/concert-form';
import {
  createOrganizerConcert,
  getApiErrorMessage,
  type ConcertPayload,
} from '@/lib/organizer-concerts';

export default function NewOrganizerConcertPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (payload: ConcertPayload) => {
    setIsSubmitting(true);
    setError('');
    try {
      const concert = await createOrganizerConcert(payload);
      router.push(`/organizer/concerts/${concert.id}`);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href="/organizer/concerts"
        className="inline-flex items-center gap-2 text-sm text-[#AAA5C0] hover:text-white"
      >
        <ArrowLeft className="size-4" />
        Danh sách sự kiện
      </Link>

      <header className="mt-6">
        <p className="text-sm text-[#8E89A8]">Sự kiện mới</p>
        <h1 className="mt-1 text-2xl font-semibold">Tạo sự kiện</h1>
        <p className="mt-2 text-sm text-[#AAA5C0]">
          Sự kiện mới được lưu ở trạng thái bản nháp.
        </p>
      </header>

      <div className="mt-8">
        <ConcertForm
          submitLabel="Tạo sự kiện"
          isSubmitting={isSubmitting}
          serverError={error}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  );
}
