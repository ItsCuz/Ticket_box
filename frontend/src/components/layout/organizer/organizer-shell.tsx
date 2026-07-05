'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  CalendarDays,
  ChartNoAxesCombined,
  FileText,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { axiosInstance, refreshTokenCall } from '@/lib/axios';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';

const navigation = [
  {
    label: 'Tổng quan',
    href: '/organizer/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Sự kiện',
    href: '/organizer/concerts',
    icon: CalendarDays,
  },
  {
    label: 'Đơn hàng',
    href: '/organizer/orders',
    icon: Ticket,
  },
  {
    label: 'Khách mời VIP',
    href: '/organizer/guests',
    icon: Users,
  },
  {
    label: 'Tài liệu nghệ sĩ',
    href: '/organizer/artist-documents',
    icon: FileText,
  },
  {
    label: 'Báo cáo',
    href: '/organizer/reports',
    icon: ChartNoAxesCombined,
  },
];

export function OrganizerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const accessToken = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const isInitializing = useAuthStore((state) => state.isInitializing);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isOrganizerVerified, setIsOrganizerVerified] = useState(false);
  const isLoginPage = pathname === '/organizer/login';

  useEffect(() => {
    if (isLoginPage) return;

    if (isInitializing) return;

    const verifyOrganizer = async () => {
      let token = accessToken;
      let currentUser = user;

      if (!token) {
        try {
          token = await refreshTokenCall();
          currentUser = useAuthStore.getState().user;
        } catch {
          clearAuth();
          router.replace('/organizer/login');
          return;
        }
      }

      const roles =
        currentUser?.roles || (currentUser?.role ? [currentUser.role] : []);
      const isOrganizer = roles.some(
        (role) => role.toUpperCase() === 'ORGANIZER',
      );

      if (!isOrganizer) {
        router.replace('/');
        return;
      }

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 8000);
      const apiUrl =
        process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';

      try {
        const response = await fetch(`${apiUrl}/organizer/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          credentials: 'include',
          signal: controller.signal,
        });

        if (!response.ok) {
          if (response.status === 401) {
            clearAuth();
            router.replace('/organizer/login');
            return;
          }

          if (response.status === 403) {
            router.replace('/');
            return;
          }

          throw new Error('Organizer verification failed');
        }

        setIsOrganizerVerified(true);
      } catch {
        clearAuth();
        router.replace('/organizer/login');
      } finally {
        window.clearTimeout(timeoutId);
      }

      return () => {
        window.clearTimeout(timeoutId);
        controller.abort();
      };
    };

    void verifyOrganizer();
  }, [accessToken, clearAuth, isInitializing, isLoginPage, router, user]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (!isOrganizerVerified) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 bg-[#090816] text-sm text-[#AAA5C0]">
        <LoaderCircle className="size-4 animate-spin" />
        Đang xác thực quyền Organizer...
      </div>
    );
  }

  const handleLogout = async () => {
    try {
      await axiosInstance.post('/auth/logout');
    } finally {
      clearAuth();
      router.replace('/organizer/login');
    }
  };

  return (
    <div className="min-h-screen bg-[#090816] text-white">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-white/10 bg-[#0D0B1D] lg:flex lg:flex-col">
        <Link
          href="/organizer/dashboard"
          className="flex h-16 items-center gap-3 border-b border-white/10 px-6"
        >
          <Ticket className="size-6 text-primary" />
          <div>
            <p className="font-semibold">TicketBox</p>
            <p className="text-xs text-[#9B96B4]">Organizer Console</p>
          </div>
        </Link>

        <nav className="flex-1 space-y-1 px-3 py-5">
          {navigation.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors',
                  isActive
                    ? 'bg-primary/15 font-medium text-white'
                    : 'text-[#AAA5C0] hover:bg-white/5 hover:text-white',
                )}
              >
                <Icon className={cn('size-4', isActive && 'text-primary')} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <Button
            type="button"
            variant="ghost"
            className="w-full justify-start text-[#AAA5C0] hover:text-white"
            onClick={handleLogout}
          >
            <LogOut />
            Đăng xuất
          </Button>
        </div>
      </aside>

      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/65"
            aria-label="Đóng menu"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <aside className="relative flex h-full w-72 flex-col border-r border-white/10 bg-[#0D0B1D]">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <Link
                href="/organizer/dashboard"
                className="flex items-center gap-3"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <Ticket className="size-6 text-primary" />
                <span className="font-semibold">TicketBox Organizer</span>
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Đóng menu"
                title="Đóng menu"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <X />
              </Button>
            </div>

            <nav className="flex-1 space-y-1 px-3 py-5">
              {navigation.map((item) => {
                const isActive =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={cn(
                      'flex h-10 items-center gap-3 rounded-md px-3 text-sm',
                      isActive
                        ? 'bg-primary/15 font-medium text-white'
                        : 'text-[#AAA5C0]',
                    )}
                  >
                    <Icon
                      className={cn('size-4', isActive && 'text-primary')}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-white/10 p-3">
              <Button
                type="button"
                variant="ghost"
                className="w-full justify-start text-[#AAA5C0]"
                onClick={handleLogout}
              >
                <LogOut />
                Đăng xuất
              </Button>
            </div>
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-white/10 bg-[#090816]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Mở menu"
              title="Mở menu"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu />
            </Button>
            <div>
              <p className="text-sm font-medium">Khu vực Ban tổ chức</p>
              <p className="hidden text-xs text-[#8E89A8] sm:block">
                Quản lý sự kiện và vận hành bán vé
              </p>
            </div>
          </div>

          <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">
            Organizer
          </span>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
