'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, LoaderCircle } from 'lucide-react';
import { ConcertForm } from '@/components/features/organizer/concert-form';
import {
  getApiErrorMessage,
  getOrganizerConcert,
  updateOrganizerConcert,
  type ConcertPayload,
  type OrganizerConcert,
} from '@/lib/organizer-concerts';

export default function EditOrganizerConcertPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [concert, setConcert] = useState<OrganizerConcert | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    getOrganizerConcert(params.id)
      .then((result) => {
        if (isMounted) setConcert(result);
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

  const handleSubmit = async (payload: ConcertPayload) => {
    setIsSubmitting(true);
    setError('');
    try {
      await updateOrganizerConcert(params.id, payload);
      router.push(`/organizer/concerts/${params.id}`);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-72 items-center justify-center gap-2 text-sm text-[#AAA5C0]">
        <LoaderCircle className="size-4 animate-spin" />
        Đang tải concert...
      </div>
    );
  }

  if (!concert) {
    return (
      <p className="mx-auto max-w-4xl border-l-2 border-red-400 bg-red-400/10 px-4 py-3 text-sm text-red-300">
        {error || 'Không tìm thấy concert.'}
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href={`/organizer/concerts/${concert.id}`}
        className="inline-flex items-center gap-2 text-sm text-[#AAA5C0] hover:text-white"
      >
        <ArrowLeft className="size-4" />
        Chi tiết concert
      </Link>

      <header className="mt-6">
        <p className="text-sm text-[#8E89A8]">Chỉnh sửa bản nháp</p>
        <h1 className="mt-1 text-2xl font-semibold">{concert.title}</h1>
      </header>

      <div className="mt-8">
        <ConcertForm
          initialConcert={concert}
          submitLabel="Lưu thay đổi"
          isSubmitting={isSubmitting}
          serverError={error}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  );
}
