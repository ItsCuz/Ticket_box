import React from 'react';
import Link from 'next/link';
import { Ticket, Globe, MessageCircle, Share2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function CustomerFooter() {
  return (
    <footer className="w-full bg-[#050314] pt-16 pb-8 border-t border-[#2A254D]/50 text-[#A1A1AA]">
      <div className="container mx-auto px-4 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          {/* Column 1: Brand & Social */}
          <div className="space-y-4">
            <Link href="/customer" className="flex items-center gap-2 mb-6">
              <Ticket className="h-6 w-6 text-primary" />
              <span className="text-2xl font-bold tracking-tight text-white">
                TicketBox
              </span>
            </Link>
            <p className="text-sm leading-relaxed">
              Nền tảng phân phối vé sự kiện hàng đầu Việt Nam. Mang đến cho bạn
              những trải nghiệm âm nhạc và giải trí tuyệt vời nhất.
            </p>
            <div className="flex items-center gap-4 pt-4">
              <a href="#" className="hover:text-primary transition-colors">
                <Globe className="h-5 w-5" />
              </a>
              <a href="#" className="hover:text-primary transition-colors">
                <MessageCircle className="h-5 w-5" />
              </a>
              <a href="#" className="hover:text-primary transition-colors">
                <Share2 className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Column 2: Customer Care */}
          <div>
            <h3 className="text-white font-semibold mb-6">
              Chăm sóc khách hàng
            </h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link href="#" className="hover:text-white transition-colors">
                  Trung tâm trợ giúp (FAQ)
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-white transition-colors">
                  Chính sách đổi trả vé
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-white transition-colors">
                  Chính sách bảo mật
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-white transition-colors">
                  Điều khoản sử dụng
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: For Organizers */}
          <div>
            <h3 className="text-white font-semibold mb-6">
              Dành cho Ban tổ chức
            </h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  href="/organizer"
                  className="hover:text-white transition-colors"
                >
                  Đăng ký mở bán vé
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-white transition-colors">
                  Hệ thống quản lý sự kiện
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-white transition-colors">
                  Quy định dành cho BTC
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Newsletter */}
          <div>
            <h3 className="text-white font-semibold mb-6">Đăng ký nhận tin</h3>
            <p className="text-sm mb-4">
              Nhận thông báo mới nhất về các sự kiện hot và mã giảm giá độc
              quyền.
            </p>
            <div className="flex items-center gap-2">
              <Input
                type="email"
                placeholder="Email của bạn"
                className="bg-[#1C1836]/50 border-[#2A254D] focus-visible:ring-primary"
              />
              <Button
                size="icon"
                className="bg-primary hover:bg-primary/90 shrink-0"
              >
                <Mail className="h-4 w-4 text-white" />
              </Button>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-[#2A254D]/50 flex flex-col md:flex-row items-center justify-between gap-4 text-sm">
          <p>© {new Date().getFullYear()} TicketBox. All rights reserved.</p>
          <div className="flex items-center gap-4">
            {/* Payment methods mock */}
            <div className="h-8 w-12 bg-[#1C1836] rounded border border-[#2A254D] flex items-center justify-center text-xs font-bold text-white/50">
              VISA
            </div>
            <div className="h-8 w-12 bg-[#1C1836] rounded border border-[#2A254D] flex items-center justify-center text-xs font-bold text-white/50">
              MASTER
            </div>
            <div className="h-8 w-12 bg-[#1C1836] rounded border border-[#2A254D] flex items-center justify-center text-xs font-bold text-white/50">
              MOMO
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
