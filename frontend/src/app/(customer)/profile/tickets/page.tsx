'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TicketCard, TicketData } from '@/components/profile/TicketCard';
import { TicketQRModal } from '@/components/profile/TicketQRModal';
import { Ticket, Loader2 } from 'lucide-react';
import { axiosInstance } from '@/lib/axios';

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
  const [tickets, setTickets] = useState<TicketData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const response = await axiosInstance.get('/customer/tickets');
        const data = response.data?.data || [];

        const formattedTickets: TicketData[] = data.map(
          (t: {
            id: string;
            concert: {
              starts_at: string;
              title: string;
              venue_name: string;
              cover_image_url: string;
            };
            ticket_type: { name: string };
            seat: { seat_code: string };
            qr_token_hash: string;
          }) => {
            const startDate = new Date(t.concert.starts_at);
            const isPast = startDate < new Date();

            return {
              id: t.id,
              eventName: t.concert.title,
              date: startDate.toLocaleDateString('vi-VN', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              }),
              time: startDate.toLocaleTimeString('vi-VN', {
                hour: '2-digit',
                minute: '2-digit',
              }),
              venue: t.concert.venue_name,
              seat: `${t.ticket_type.name} - Ghế ${t.seat.seat_code}`,
              qrCodeData: t.qr_token_hash,
              image:
                t.concert.cover_image_url ||
                'https://images.unsplash.com/photo-1540039155732-68473638c530?q=80&w=600&auto=format&fit=crop',
              status: isPast ? 'past' : 'upcoming',
            };
          },
        );

        setTickets(formattedTickets);
      } catch (error) {
        console.error('Failed to fetch tickets', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTickets();
  }, []);

  const upcomingTickets = tickets.filter((t) => t.status === 'upcoming');
  const pastTickets = tickets.filter((t) => t.status === 'past');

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
          {isLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-8 w-8 text-[#7C3AED] animate-spin" />
            </div>
          ) : upcomingTickets.length > 0 ? (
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
          {isLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-8 w-8 text-[#7C3AED] animate-spin" />
            </div>
          ) : pastTickets.length > 0 ? (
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
