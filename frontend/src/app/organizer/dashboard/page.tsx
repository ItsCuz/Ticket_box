'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  CircleDollarSign,
  LoaderCircle,
  ScanLine,
  TicketCheck,
} from 'lucide-react';
import { axiosInstance } from '@/lib/axios';

interface OrganizerProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: string;
  status: string;
}

const metrics = [
  { label: 'Sự kiện đang mở', value: '0', icon: CalendarDays },
  { label: 'Vé đã bán', value: '0', icon: TicketCheck },
  { label: 'Doanh thu', value: '0 ₫', icon: CircleDollarSign },
  { label: 'Lượt check-in', value: '0', icon: ScanLine },
];

export default function OrganizerDashboardPage() {
  const [profile, setProfile] = useState<OrganizerProfile | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    axiosInstance
      .get('/organizer/me')
      .then((response) => {
        if (isMounted) {
          setProfile(response.data.data);
        }
      })
      .catch((requestError) => {
        if (isMounted) {
          setError(
            requestError.response?.data?.message ||
              'Không thể tải thông tin Ban tổ chức.',
          );
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-[#8E89A8]">Tổng quan vận hành</p>
          <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
            {profile ? `Xin chào, ${profile.full_name}` : 'Dashboard Organizer'}
          </h1>
          <p className="mt-2 text-sm text-[#AAA5C0]">
            Theo dõi nhanh tình trạng sự kiện và chuẩn bị concert tiếp theo.
          </p>
        </div>

        <Link
          href="/organizer/concerts/new"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary/80"
        >
          Tạo concert
          <ArrowRight className="size-4" />
        </Link>
      </section>

      {error && (
        <p className="border-l-2 border-red-400 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {!profile && !error && (
        <div className="flex items-center gap-2 text-sm text-[#AAA5C0]">
          <LoaderCircle className="size-4 animate-spin" />
          Đang xác thực tài khoản Organizer...
        </div>
      )}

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

      <section className="border-t border-white/10 pt-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Concert gần đây</h2>
            <p className="mt-1 text-sm text-[#8E89A8]">
              Chưa có concert nào được tạo.
            </p>
          </div>
          <Link
            href="/organizer/concerts"
            className="text-sm text-primary hover:underline"
          >
            Xem tất cả
          </Link>
        </div>

        <div className="mt-6 flex min-h-48 flex-col items-center justify-center border border-dashed border-white/15 px-6 text-center">
          <CalendarDays className="size-8 text-[#716C87]" />
          <p className="mt-4 font-medium">Bắt đầu với concert đầu tiên</p>
          <p className="mt-1 max-w-md text-sm text-[#8E89A8]">
            Tạo thông tin concert trước, sau đó cấu hình hạng vé và sơ đồ chỗ
            ngồi.
          </p>
        </div>
      </section>
    </div>
  );
}
