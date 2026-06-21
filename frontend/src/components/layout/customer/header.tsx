'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Search, Ticket, UserCircle } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function CustomerHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const { isAuthenticated } = useAuthStore();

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
        <Link href="/customer" className="flex items-center gap-2">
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

          {isAuthenticated ? (
            <Link href="/customer/profile">
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-[#1C1836]"
              >
                <UserCircle className="h-6 w-6" />
              </Button>
            </Link>
          ) : (
            <>
              <Link href="/customer/register" className="hidden sm:block">
                <Button
                  variant="outline"
                  className="border-[#2A254D] text-white hover:bg-[#1C1836] bg-transparent"
                >
                  Đăng ký
                </Button>
              </Link>
              <Link href="/customer/login">
                <Button className="bg-[#7C3AED] text-white hover:bg-[#6D28D9]">
                  Đăng nhập
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
