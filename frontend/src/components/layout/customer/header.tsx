import React from 'react';
import Link from 'next/link';
import { Search, Ticket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function CustomerHeader() {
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
          <Link
            href="/customer/concert"
            className="text-sm font-medium text-[#A1A1AA] hover:text-white transition-colors"
          >
            Concert
          </Link>
          <Link
            href="/customer/festival"
            className="text-sm font-medium text-[#A1A1AA] hover:text-white transition-colors"
          >
            Festival
          </Link>
          <Link
            href="/customer/spot"
            className="text-sm font-medium text-[#A1A1AA] hover:text-white transition-colors"
          >
            Spot
          </Link>
          <Link
            href="/customer/theater"
            className="text-sm font-medium text-[#A1A1AA] hover:text-white transition-colors"
          >
            Theater
          </Link>
        </nav>

        {/* Search Bar */}
        <div className="hidden flex-1 items-center justify-center px-6 lg:flex max-w-md">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
            <Input
              type="text"
              placeholder="Tìm kiếm sự kiện, nghệ sĩ, địa điểm..."
              className="h-9 w-full rounded-full bg-[#1C1836]/50 pl-10 pr-4 text-sm focus-visible:ring-1 focus-visible:ring-primary border-none"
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

          <Button
            variant="outline"
            className="hidden sm:flex border-[#2A254D] text-white hover:bg-[#1C1836]"
          >
            Đăng ký
          </Button>
          <Link href="/customer/login">
            <Button className="bg-[#7C3AED] text-white hover:bg-[#6D28D9]">
              Đăng nhập
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
