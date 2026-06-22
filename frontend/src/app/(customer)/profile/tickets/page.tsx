'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TicketCard, TicketData } from '@/components/profile/TicketCard';
import { TicketQRModal } from '@/components/profile/TicketQRModal';
import { Ticket } from 'lucide-react';

const MOCK_TICKETS: TicketData[] = [
  {
    id: 'T-1001',
    eventName: 'HÀ ANH TUẤN - SKETCH A ROSE (Singapore)',
    date: '12 Tháng 6, 2026',
    time: '20:00',
    venue: 'Esplanade - Theatres on the Bay, Singapore',
    seat: 'VIP A - Hàng 2 - Ghế 15',
    qrCodeData: 'T-1001-VIP-A-2-15-VALID',
    image:
      'https://images.unsplash.com/photo-1540039155732-68473638c530?q=80&w=600&auto=format&fit=crop',
    status: 'upcoming',
  },
  {
    id: 'T-1003',
    eventName: 'SƠN TÙNG M-TP - SKY TOUR',
    date: '15 Tháng 8, 2026',
    time: '19:00',
    venue: 'Sân vận động Phú Thọ, TP.HCM',
    seat: 'VVIP - Hàng 1 - Ghế 01',
    qrCodeData: 'T-1003-VVIP-1-01-VALID',
    image:
      'https://images.unsplash.com/photo-1470229722913-7c090be5f524?q=80&w=600&auto=format&fit=crop',
    status: 'upcoming',
  },
  {
    id: 'T-1002',
    eventName: 'BLACKPINK WORLD TOUR [BORN PINK]',
    date: '29 Tháng 7, 2025',
    time: '19:30',
    venue: 'Sân vận động Quốc gia Mỹ Đình, Hà Nội',
    seat: 'CAT 1 - Hàng 10 - Ghế 22',
    qrCodeData: 'T-1002-CAT1-10-22-EXPIRED',
    image:
      'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=600&auto=format&fit=crop',
    status: 'past',
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

export default function MyTicketsPage() {
  const [selectedTicket, setSelectedTicket] = useState<TicketData | null>(null);

  const upcomingTickets = MOCK_TICKETS.filter((t) => t.status === 'upcoming');
  const pastTickets = MOCK_TICKETS.filter((t) => t.status === 'past');

  return (
    <div className="w-full">
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-purple-200 to-[#7C3AED] flex items-center gap-3">
          <Ticket className="h-8 w-8 text-[#7C3AED]" />
          Vé của tôi
        </h1>
        <p className="text-[#A1A1AA] mt-2">
          Quản lý tất cả vé sự kiện bạn đã mua tại đây.
        </p>
      </div>

      <Tabs defaultValue="upcoming" className="w-full">
        <TabsList className="bg-[#1C1836] border border-[#2A254D] p-1 mb-8">
          <TabsTrigger
            value="upcoming"
            className="data-[state=active]:bg-[#7C3AED] data-[state=active]:text-white text-[#A1A1AA] rounded-md px-6"
          >
            Sắp diễn ra ({upcomingTickets.length})
          </TabsTrigger>
          <TabsTrigger
            value="past"
            className="data-[state=active]:bg-[#2A254D] data-[state=active]:text-white text-[#A1A1AA] rounded-md px-6"
          >
            Đã diễn ra ({pastTickets.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="mt-0 outline-none">
          {upcomingTickets.length > 0 ? (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="flex flex-col gap-4"
            >
              {upcomingTickets.map((ticket) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  onViewQR={setSelectedTicket}
                />
              ))}
            </motion.div>
          ) : (
            <div className="text-center py-20 bg-[#1C1836]/40 rounded-2xl border border-[#2A254D] border-dashed">
              <Ticket className="h-12 w-12 text-[#A1A1AA]/50 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-white mb-2">
                Chưa có sự kiện nào sắp tới
              </h3>
              <p className="text-[#A1A1AA]">
                Bạn chưa mua vé cho bất kỳ sự kiện nào sắp diễn ra.
              </p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="past" className="mt-0 outline-none">
          {pastTickets.length > 0 ? (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="flex flex-col gap-4"
            >
              {pastTickets.map((ticket) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  onViewQR={setSelectedTicket}
                />
              ))}
            </motion.div>
          ) : (
            <div className="text-center py-20 bg-[#1C1836]/40 rounded-2xl border border-[#2A254D] border-dashed">
              <Ticket className="h-12 w-12 text-[#A1A1AA]/50 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-white mb-2">
                Không có sự kiện cũ
              </h3>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <TicketQRModal
        isOpen={!!selectedTicket}
        onClose={() => setSelectedTicket(null)}
        ticket={selectedTicket}
      />
    </div>
  );
}
