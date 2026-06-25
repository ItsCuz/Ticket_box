'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthStore } from '@/stores/auth.store';
import { axiosInstance } from '@/lib/axios';
import { QRCodeSVG } from 'qrcode.react';

type LoginStep = 'LOGIN' | 'MFA_SETUP' | 'MFA_VERIFY';

export default function AdminLoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [step, setStep] = useState<LoginStep>('LOGIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [mfaTicket, setMfaTicket] = useState('');
  const [otpauthUrl, setOtpauthUrl] = useState('');

  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await axiosInstance.post('/auth/login', {
        email,
        password,
      });
      const { data } = response.data;

      if (data.status === 'MFA_SETUP_REQUIRED') {
        setMfaTicket(data.mfa_ticket);
        setOtpauthUrl(data.mfa_setup.otpauth_url);
        setStep('MFA_SETUP');
      } else if (data.status === 'MFA_REQUIRED') {
        setMfaTicket(data.mfa_ticket);
        setStep('MFA_VERIFY');
      } else if (data.access_token) {
        setAuth(data.access_token, data.user);
        window.location.href = '/admin/dashboard';
      }
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(
        error.response?.data?.message ||
          'Login failed. Please check your credentials.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const endpoint = step === 'MFA_SETUP' ? '/auth/mfa/setup' : '/auth/mfa';

    try {
      const response = await axiosInstance.post(endpoint, {
        mfa_ticket: mfaTicket,
        otp_code: otpCode,
      });

      const { data } = response.data;

      // Fetch user profile since MFA endpoint might only return token
      const meResponse = await axiosInstance.get('/auth/me', {
        headers: { Authorization: `Bearer ${data.access_token}` },
      });

      setAuth(data.access_token, meResponse.data.data);
      window.location.href = '/admin/dashboard';
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Invalid OTP code.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8 rounded-2xl bg-[#0C0A20]/80 p-8 shadow-2xl ring-1 ring-[#2A254D]">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white">
            Admin Login
          </h2>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            Khu vực admin yêu cầu bảo mật cao.
          </p>
        </div>

        {step === 'LOGIN' && (
          <form className="mt-8 space-y-6" onSubmit={handleLoginSubmit}>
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
                  placeholder="admin@ticketbox.com"
                />
              </div>

              <div className="space-y-2 text-left">
                <Label htmlFor="password" className="text-[#A1A1AA]">
                  Password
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
            </div>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Đang đăng nhập...' : 'Login'}
            </Button>
          </form>
        )}

        {step === 'MFA_SETUP' && (
          <form className="mt-8 space-y-6" onSubmit={handleMfaSubmit}>
            <div className="space-y-4 text-center">
              <p className="text-sm text-white mb-4">
                Vui lòng quét mã QR dưới đây bằng Google Authenticator hoặc ứng
                dụng tương tự, sau đó nhập mã gồm 6 chữ số để hoàn tất thiết lập
                MFA.
              </p>
              <div className="flex justify-center bg-white p-4 rounded-xl mx-auto w-fit">
                <QRCodeSVG value={otpauthUrl} size={200} />
              </div>
              <div className="space-y-2 text-left pt-4">
                <Label htmlFor="otpSetup" className="text-[#A1A1AA]">
                  Mã OTP
                </Label>
                <Input
                  id="otpSetup"
                  type="text"
                  required
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  className="text-center tracking-widest text-lg"
                />
              </div>
            </div>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Đang xác thực...' : 'Xác nhận Setup'}
            </Button>
          </form>
        )}

        {step === 'MFA_VERIFY' && (
          <form className="mt-8 space-y-6" onSubmit={handleMfaSubmit}>
            <div className="space-y-4">
              <div className="space-y-2 text-left">
                <Label htmlFor="otpVerify" className="text-[#A1A1AA]">
                  Mã OTP (MFA)
                </Label>
                <Input
                  id="otpVerify"
                  type="text"
                  required
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  className="text-center tracking-widest text-lg"
                />
              </div>
            </div>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Đang xác thực...' : 'Xác thực'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
