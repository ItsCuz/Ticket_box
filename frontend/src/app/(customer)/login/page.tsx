'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthStore } from '@/stores/auth.store';
import Link from 'next/link';
import { axiosInstance } from '@/lib/axios';
import { GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { jwtDecode } from 'jwt-decode';

interface CustomJwtPayload {
  sub?: string;
  id?: string;
  email: string;
  roles?: string[];
  role?: string;
  permissions?: string[];
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get('returnUrl') || '/';
  const setAuth = useAuthStore((state) => state.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const resolvePostLoginUrl = (roles: string[]) => {
    const normalizedRoles = roles.map((role) => role.toUpperCase());

    if (normalizedRoles.includes('ORGANIZER')) {
      return returnUrl.startsWith('/organizer')
        ? returnUrl
        : '/organizer/dashboard';
    }

    if (normalizedRoles.includes('ADMIN')) {
      return returnUrl.startsWith('/admin') ? returnUrl : '/admin/dashboard';
    }

    if (normalizedRoles.includes('STAFF')) {
      return returnUrl.startsWith('/staff') ? returnUrl : '/staff';
    }

    if (
      returnUrl.startsWith('/admin') ||
      returnUrl.startsWith('/organizer') ||
      returnUrl.startsWith('/staff')
    ) {
      return '/';
    }

    return returnUrl;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await axiosInstance.post('/auth/login', {
        email,
        password,
      });

      const { access_token } = response.data.data;
      const decodedUser = jwtDecode<CustomJwtPayload>(access_token);

      const mappedUser = {
        sub: decodedUser.sub || decodedUser.id || '',
        email: decodedUser.email,
        roles:
          decodedUser.roles || (decodedUser.role ? [decodedUser.role] : []),
        permissions: decodedUser.permissions || [],
      };

      setAuth(access_token, mappedUser);
      router.push(resolvePostLoginUrl(mappedUser.roles));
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

  const handleGoogleSuccess = async (
    credentialResponse: CredentialResponse,
  ) => {
    setError('');
    setIsGoogleLoading(true);

    try {
      const response = await axiosInstance.post('/auth/google', {
        id_token: credentialResponse.credential,
      });

      const { access_token } = response.data.data;
      const decodedUser = jwtDecode<CustomJwtPayload>(access_token);

      const mappedUser = {
        sub: decodedUser.sub || decodedUser.id || '',
        email: decodedUser.email,
        roles:
          decodedUser.roles || (decodedUser.role ? [decodedUser.role] : []),
        permissions: decodedUser.permissions || [],
      };

      setAuth(access_token, mappedUser);
      router.push(resolvePostLoginUrl(mappedUser.roles));
    } catch (err) {
      const error = err as Error & {
        response?: { data?: { message?: string } };
      };
      setError(error.response?.data?.message || 'Đăng nhập Google thất bại.');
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
                  href="/forgot-password"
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

          {isGoogleLoading ? (
            <Button
              disabled
              className="w-full bg-transparent border-[#2A254D] text-[#A1A1AA]"
              variant="outline"
            >
              Đang xử lý...
            </Button>
          ) : (
            <div className="flex justify-center w-full overflow-hidden rounded-md">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError('Đăng nhập Google thất bại.')}
                theme="filled_black"
                text="signin_with"
              />
            </div>
          )}

          <div className="text-center text-sm">
            <span className="text-[#A1A1AA]">Chưa có tài khoản? </span>
            <Link
              href="/register"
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
