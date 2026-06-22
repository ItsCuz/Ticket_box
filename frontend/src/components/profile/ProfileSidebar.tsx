'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Ticket, UserCog, Heart, Bell, LogOut } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export function ProfileSidebar() {
  const pathname = usePathname();
  const { user, clearAuth } = useAuthStore();

  const navItems = [
    {
      name: 'Vé của tôi',
      href: '/profile/tickets',
      icon: Ticket,
    },
    {
      name: 'Thông tin tài khoản',
      href: '/profile/account',
      icon: UserCog,
    },
    {
      name: 'Sự kiện yêu thích',
      href: '/profile/favorites',
      icon: Heart,
    },
    {
      name: 'Thông báo',
      href: '/profile/notifications',
      icon: Bell,
    },
  ];

  return (
    <div className="w-full md:w-64 flex-shrink-0 space-y-6">
      {/* User Info Card */}
      <div className="bg-[#1C1836]/60 backdrop-blur-md rounded-2xl p-6 border border-[#2A254D] flex flex-col items-center text-center">
        <div className="h-20 w-20 rounded-full bg-gradient-to-tr from-[#7C3AED] to-[#DB2777] flex items-center justify-center text-white text-2xl font-bold mb-4 shadow-lg shadow-[#7C3AED]/30">
          {user?.email?.charAt(0).toUpperCase() || 'U'}
        </div>
        <h3 className="text-lg font-bold text-white mb-1">
          {user?.email ? user.email.split('@')[0] : 'Người dùng'}
        </h3>
        <p className="text-sm text-[#A1A1AA]">
          {user?.email || 'user@example.com'}
        </p>
      </div>

      {/* Navigation */}
      <nav className="bg-[#1C1836]/60 backdrop-blur-md rounded-2xl p-4 border border-[#2A254D] flex flex-col gap-1">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href || pathname?.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group',
                isActive
                  ? 'bg-[#7C3AED] text-white font-medium shadow-md shadow-[#7C3AED]/20'
                  : 'text-[#A1A1AA] hover:bg-[#2A254D] hover:text-white',
              )}
            >
              <Icon
                className={cn(
                  'h-5 w-5 transition-transform duration-300',
                  isActive ? 'scale-110' : 'group-hover:scale-110',
                )}
              />
              <span>{item.name}</span>
            </Link>
          );
        })}

        <div className="h-px w-full bg-[#2A254D] my-2" />

        <Button
          variant="ghost"
          onClick={() => clearAuth()}
          className="w-full flex justify-start items-center gap-3 px-4 py-3 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors h-auto font-normal"
        >
          <LogOut className="h-5 w-5" />
          <span>Đăng xuất</span>
        </Button>
      </nav>
    </div>
  );
}
