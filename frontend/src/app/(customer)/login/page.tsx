'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthStore } from '@/stores/auth.store';
import Link from 'next/link';
import { axiosInstance } from '@/lib/axios';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get('returnUrl') || '/customer';
  const setAuth = useAuthStore((state) => state.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await axiosInstance.post('/auth/login', {
        email,
        password,
      });

      const { access_token, user } = response.data.data;

      const mappedUser = {
        sub: user.id,
        email: user.email,
        roles: [user.role],
        permissions: [],
      };

      setAuth(access_token, mappedUser);
      router.push(returnUrl);
    } catch (err) {
      const error = err as Error & {
        response?: { data?: { message?: string } };
      };
      setError(
        error.response?.data?.message ||
          'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setIsGoogleLoading(true);

    try {
      // TODO: Replace with Google OAuth endpoint
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const mockResponse = {
        accessToken: 'mock_google_jwt_token',
        user: {
          sub: '2',
          email: 'google_user@gmail.com',
          roles: ['Customer'],
          permissions: [],
        },
      };

      document.cookie = 'refresh_token=dummy_refresh_token; path=/';

      setAuth(mockResponse.accessToken, mockResponse.user);
      router.push(returnUrl);
    } catch {
      setError('Đăng nhập Google thất bại.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="flex min-h-[70vh] items-center justify-center py-12 px-4">
      <div className="w-full max-w-md space-y-8 rounded-2xl bg-[#0C0A20]/80 p-8 shadow-2xl ring-1 ring-[#2A254D]">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white">
            Đăng nhập
          </h2>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            Chào mừng bạn quay trở lại! Vui lòng đăng nhập.
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleLogin}>
          <div className="space-y-4">
            <div className="space-y-2 text-left">
              <Label htmlFor="email" className="text-[#A1A1AA]">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@ticketbox.vn"
              />
            </div>

            <div className="space-y-2 text-left">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-[#A1A1AA]">
                  Mật khẩu
                </Label>
                <Link
                  href="/customer/forgot-password"
                  className="text-xs text-[#A1A1AA] hover:text-primary transition-colors"
                >
                  Quên mật khẩu?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <Button
            type="submit"
            className="w-full"
            disabled={isLoading || isGoogleLoading}
          >
            {isLoading ? 'Đang xử lý...' : 'Đăng nhập'}
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-[#2A254D]" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-[#0C0A20] px-2 text-[#A1A1AA]">
                Hoặc tiếp tục với
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full bg-transparent border-[#2A254D] text-white hover:bg-[#2A254D] hover:text-white"
            onClick={handleGoogleLogin}
            disabled={isLoading || isGoogleLoading}
          >
            {isGoogleLoading ? (
              'Đang xử lý...'
            ) : (
              <>
                <svg
                  className="mr-2 h-4 w-4"
                  aria-hidden="true"
                  focusable="false"
                  data-prefix="fab"
                  data-icon="google"
                  role="img"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 488 512"
                >
                  <path
                    fill="currentColor"
                    d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"
                  ></path>
                </svg>
                Đăng nhập bằng Google
              </>
            )}
          </Button>

          <div className="text-center text-sm">
            <span className="text-[#A1A1AA]">Chưa có tài khoản? </span>
            <Link
              href="/customer/register"
              className="text-primary hover:underline font-medium"
            >
              Đăng ký ngay
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CustomerLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-white">
          Đang tải...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
