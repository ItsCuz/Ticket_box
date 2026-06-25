'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Search,
  Ticket,
  UserCircle,
  Heart,
  Bell,
  LogOut,
  UserCog,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuthStore } from '@/stores/auth.store';
import { axiosInstance } from '@/lib/axios';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { NotificationDropdown } from './notification-dropdown';

export function CustomerHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const { isAuthenticated, isInitializing, user, clearAuth } = useAuthStore();

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsDropdownOpen(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setIsDropdownOpen(false);
    }, 200);
  };

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const navLinks = [
    { name: 'Concerts', href: '/concerts' },
    { name: 'Festivals', href: '/festivals' },
    { name: 'Sports', href: '/sports' },
    { name: 'Theaters', href: '/theaters' },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#2A254D]/50 bg-[#0C0A20]/70 backdrop-blur-md">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <Ticket className="h-6 w-6 text-primary" />
          <span className="text-xl font-bold tracking-tight text-white">
            TicketBox
          </span>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map((link) => {
            const isActive = pathname?.startsWith(link.href);
            return (
              <Link
                key={link.name}
                href={link.href}
                className={`text-sm transition-colors ${
                  isActive
                    ? 'text-primary font-bold'
                    : 'font-medium text-[#A1A1AA] hover:text-white'
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* Search Bar */}
        <div className="hidden flex-1 items-center justify-center px-6 lg:flex max-w-md">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
            <Input
              type="text"
              placeholder="Tìm kiếm sự kiện, nghệ sĩ, địa điểm..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearch}
              className="h-9 w-full rounded-full bg-[#1C1836]/50 pl-10 pr-4 text-sm focus-visible:ring-1 focus-visible:ring-primary border-none text-white placeholder:text-[#A1A1AA]"
            />
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-4">
          {/* Mobile Search Icon */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden text-[#A1A1AA]"
          >
            <Search className="h-5 w-5" />
          </Button>

          {!isInitializing ? (
            isAuthenticated ? (
              <div className="flex items-center gap-2">
                <NotificationDropdown />
                <DropdownMenu
                  open={isDropdownOpen}
                  onOpenChange={setIsDropdownOpen}
                >
                  <DropdownMenuTrigger
                    className={cn(
                      buttonVariants({ variant: 'ghost', size: 'icon' }),
                      'text-white hover:bg-[#1C1836] relative outline-none',
                    )}
                    onMouseEnter={handleMouseEnter}
                    onMouseLeave={handleMouseLeave}
                  >
                    <UserCircle className="h-6 w-6" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-56 bg-[#1C1836]/95 backdrop-blur-md border-[#2A254D] text-[#E4E4E7] shadow-2xl rounded-xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 p-1.5"
                    onMouseEnter={handleMouseEnter}
                    onMouseLeave={handleMouseLeave}
                  >
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className="font-normal px-2 py-1.5">
                        <div className="flex flex-col space-y-1">
                          <p className="text-sm font-medium leading-none text-white">
                            Tài khoản của bạn
                          </p>
                          <p className="text-xs leading-none text-[#A1A1AA]">
                            {user?.email || 'user@example.com'}
                          </p>
                        </div>
                      </DropdownMenuLabel>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator className="bg-[#2A254D] my-1" />
                    <DropdownMenuItem
                      onClick={() => router.push('/profile/tickets')}
                      className="hover:bg-[#7C3AED] hover:text-white cursor-pointer transition-colors rounded-md focus:bg-[#7C3AED] focus:text-white px-2 py-2 flex items-center"
                    >
                      <Ticket className="mr-2 h-4 w-4" />
                      <span>Vé của tôi</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => router.push('/profile/account')}
                      className="hover:bg-[#7C3AED] hover:text-white cursor-pointer transition-colors rounded-md focus:bg-[#7C3AED] focus:text-white px-2 py-2 flex items-center"
                    >
                      <UserCog className="mr-2 h-4 w-4" />
                      <span>Thông tin tài khoản</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => router.push('/profile/favorites')}
                      className="hover:bg-[#7C3AED] hover:text-white cursor-pointer transition-colors rounded-md focus:bg-[#7C3AED] focus:text-white px-2 py-2 flex items-center"
                    >
                      <Heart className="mr-2 h-4 w-4" />
                      <span>Sự kiện yêu thích</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => router.push('/profile/notifications')}
                      className="hover:bg-[#7C3AED] hover:text-white cursor-pointer transition-colors rounded-md focus:bg-[#7C3AED] focus:text-white px-2 py-2 flex items-center"
                    >
                      <Bell className="mr-2 h-4 w-4" />
                      <span>Thông báo</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="bg-[#2A254D] my-1" />
                    <DropdownMenuItem
                      onClick={async () => {
                        try {
                          await axiosInstance.post('/auth/logout');
                        } catch {
                          // Ignore
                        } finally {
                          clearAuth();
                        }
                      }}
                      className="text-red-400 hover:bg-red-500/10 hover:text-red-300 cursor-pointer transition-colors rounded-md focus:bg-red-500/10 focus:text-red-300 px-2 py-2"
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Đăng xuất</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : (
              <>
                <Link href="/register" className="hidden sm:block">
                  <Button
                    variant="outline"
                    className="border-[#2A254D] text-white hover:bg-[#1C1836] bg-transparent"
                  >
                    Đăng ký
                  </Button>
                </Link>
                <Link href="/login">
                  <Button className="bg-[#7C3AED] text-white hover:bg-[#6D28D9]">
                    Đăng nhập
                  </Button>
                </Link>
              </>
            )
          ) : (
            <div className="w-10 h-10 rounded-full bg-[#1C1836] animate-pulse"></div>
          )}
        </div>
      </div>
    </header>
  );
}
