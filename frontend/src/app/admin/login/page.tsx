'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthStore } from '@/stores/auth.store';

export default function AdminLoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      // TODO: Replace with the actual API endpoint when backend is ready
      // const response = await axiosInstance.post('/auth/admin/login', { email, password });

      // Simulating a successful login for demonstration
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Simulated response
      const mockResponse = {
        accessToken: 'mock_jwt_token',
        user: { sub: '1', email, roles: ['Admin'], permissions: [] },
      };

      // For testing middleware locally without backend: Set a dummy cookie
      document.cookie = 'refresh_token=dummy_refresh_token; path=/';

      setAuth(mockResponse.accessToken, mockResponse.user);
      router.push('/admin/dashboard');
    } catch (err) {
      const error = err as Error & {
        response?: { data?: { message?: string } };
      };
      setError(
        error.response?.data?.message ||
          'Login failed. Please check your credentials.',
      );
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
                placeholder="admin@ticketbox.vn"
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

          <div className="text-center text-sm">
            <a
              href="#"
              className="text-[#A1A1AA] hover:text-primary transition-colors"
            >
              Forgot password?
            </a>
          </div>
        </form>
      </div>
    </div>
  );
}
