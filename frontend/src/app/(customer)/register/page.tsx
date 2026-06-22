'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthStore } from '@/stores/auth.store';
import Link from 'next/link';
import { axiosInstance } from '@/lib/axios';
import { GoogleLogin, CredentialResponse } from '@react-oauth/google';

export default function CustomerRegisterPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setIsLoading(true);

    try {
      await axiosInstance.post('/auth/register', {
        full_name: fullName,
        email,
        password,
      });

      // Backend returns a success message, user needs to login
      router.push('/login');
    } catch (err) {
      const error = err as Error & {
        response?: { data?: { message?: string } };
      };
      setError(
        error.response?.data?.message ||
          'Đăng ký thất bại. Vui lòng kiểm tra lại thông tin.',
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

      const { access_token, user } = response.data.data;

      const mappedUser = {
        sub: user.id,
        email: user.email,
        roles: [user.role],
        permissions: [],
      };

      setAuth(access_token, mappedUser);
      router.push('/');
    } catch (err) {
      const error = err as Error & {
        response?: { data?: { message?: string } };
      };
      setError(
        error.response?.data?.message || 'Đăng ký bằng Google thất bại.',
      );
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center py-12 px-4">
      <div className="w-full max-w-md space-y-8 rounded-2xl bg-[#0C0A20]/80 p-8 shadow-2xl ring-1 ring-[#2A254D]">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white">
            Đăng ký
          </h2>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            Tạo tài khoản để trải nghiệm dịch vụ tốt nhất.
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleRegister}>
          <div className="space-y-4">
            <div className="space-y-2 text-left">
              <Label htmlFor="fullName" className="text-[#A1A1AA]">
                Họ và tên
              </Label>
              <Input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Văn A"
              />
            </div>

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
              <Label htmlFor="password" className="text-[#A1A1AA]">
                Mật khẩu
              </Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            <div className="space-y-2 text-left">
              <Label htmlFor="confirmPassword" className="text-[#A1A1AA]">
                Xác nhận mật khẩu
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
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
            {isLoading ? 'Đang xử lý...' : 'Đăng ký'}
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-[#2A254D]" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-[#0C0A20] px-2 text-[#A1A1AA]">
                Hoặc đăng ký với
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
                onError={() => setError('Đăng ký bằng Google thất bại.')}
                theme="filled_black"
                text="signup_with"
              />
            </div>
          )}

          <div className="text-center text-sm">
            <span className="text-[#A1A1AA]">Đã có tài khoản? </span>
            <Link
              href="/login"
              className="text-primary hover:underline font-medium"
            >
              Đăng nhập ngay
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
