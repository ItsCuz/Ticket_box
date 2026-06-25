'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Building2, LoaderCircle, Ticket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { axiosInstance } from '@/lib/axios';
import { useAuthStore } from '@/stores/auth.store';

export default function OrganizerLoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await axiosInstance.post('/auth/login', {
        email,
        password,
      });
      const { access_token, user } = response.data.data;

      if (user.role !== 'ORGANIZER') {
        await axiosInstance.post(
          '/auth/logout',
          {},
          { headers: { Authorization: `Bearer ${access_token}` } },
        );
        throw new Error('Tài khoản này không thuộc Ban tổ chức.');
      }

      setAuth(access_token, {
        sub: user.id,
        email: user.email,
        roles: [user.role],
        permissions: [],
      });
      router.replace('/organizer/dashboard');
    } catch (caughtError) {
      const requestError = caughtError as Error & {
        response?: { data?: { message?: string | string[] } };
      };
      const message = requestError.response?.data?.message;
      setError(
        Array.isArray(message)
          ? message.join(', ')
          : message || requestError.message || 'Đăng nhập thất bại.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen bg-[#090816] lg:grid-cols-[minmax(0,1fr)_520px]">
      <section className="hidden border-r border-white/10 p-12 lg:flex lg:flex-col lg:justify-between">
        <Link href="/customer" className="flex items-center gap-3 text-white">
          <Ticket className="size-7 text-primary" />
          <span className="text-xl font-semibold">TicketBox</span>
        </Link>

        <div className="max-w-xl">
          <Building2 className="mb-6 size-10 text-primary" />
          <h1 className="text-4xl font-semibold leading-tight">
            Vận hành sự kiện trong một không gian làm việc thống nhất.
          </h1>
          <p className="mt-4 max-w-lg text-base leading-7 text-[#AAA5C0]">
            Quản lý concert, hạng vé, sơ đồ chỗ ngồi và theo dõi hoạt động bán
            vé của Ban tổ chức.
          </p>
        </div>

        <p className="text-xs text-[#77728F]">TicketBox Organizer Console</p>
      </section>

      <section className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <Ticket className="size-7 text-primary" />
            <span className="text-xl font-semibold text-white">TicketBox</span>
          </div>

          <div className="mb-8">
            <p className="text-sm font-medium text-primary">Organizer Console</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">Đăng nhập</h2>
            <p className="mt-2 text-sm text-[#AAA5C0]">
              Sử dụng tài khoản Ban tổ chức đã được phê duyệt.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleLogin}>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="organizer@ticketbox.vn"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Mật khẩu</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Nhập mật khẩu"
                required
              />
            </div>

            {error && (
              <p
                className="border-l-2 border-red-400 bg-red-400/10 px-3 py-2 text-sm text-red-300"
                role="alert"
              >
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading && <LoaderCircle className="animate-spin" />}
              {isLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </Button>
          </form>
        </div>
      </section>
    </main>
  );
}
