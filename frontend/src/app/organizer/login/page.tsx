'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircle } from 'lucide-react';
import { API_URL } from '@/lib/axios';
import { useAuthStore } from '@/stores/auth.store';

export default function OrganizerLoginBridgePage() {
  const router = useRouter();
  const clearAuth = useAuthStore((state) => state.clearAuth);

  useEffect(() => {
    async function redirectToSharedLogin() {
      try {
        await fetch(`${API_URL}/auth/logout`, {
          method: 'POST',
          credentials: 'include',
        });
      } catch {
        // Ignore logout failures here; the shared login page will handle auth errors.
      } finally {
        clearAuth();
        router.replace('/login?returnUrl=/organizer/dashboard');
      }
    }

    void redirectToSharedLogin();
  }, [clearAuth, router]);

  return (
    <main className="flex min-h-screen items-center justify-center gap-2 bg-[#090816] text-sm text-[#AAA5C0]">
      <LoaderCircle className="size-4 animate-spin" />
      Đang chuyển đến trang đăng nhập...
    </main>
  );
}
