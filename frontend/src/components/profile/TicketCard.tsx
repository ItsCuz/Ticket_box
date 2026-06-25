'use client';

import React from 'react';
import { QrCode, Calendar, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

export interface TicketData {
  id: string;
  eventName: string;
  date: string;
  time: string;
  venue: string;
  seat: string;
  qrCodeData: string;
  image: string;
  status: 'upcoming' | 'past';
}

interface TicketCardProps {
  ticket: TicketData;
  onViewQR: (ticket: TicketData) => void;
}

export function TicketCard({ ticket, onViewQR }: TicketCardProps) {
  const isPast = ticket.status === 'past';

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0 },
      }}
      className={cn(
        'group relative flex flex-col sm:flex-row w-full bg-[#1C1836] rounded-2xl overflow-hidden border border-[#2A254D] transition-all duration-300 hover:shadow-xl hover:shadow-[#7C3AED]/10 hover:-translate-y-1',
        isPast &&
          'opacity-60 grayscale-[50%] hover:grayscale-0 hover:opacity-100',
      )}
    >
      {/* Left side: Image */}
      <div className="relative w-full sm:w-48 h-48 sm:h-auto shrink-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={ticket.image}
          alt={ticket.eventName}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C1836] via-transparent to-transparent sm:bg-gradient-to-r" />
      </div>

      {/* Middle: Info */}
      <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between relative">
        {/* Dashed line separator for desktop */}
        <div className="hidden sm:block absolute top-4 bottom-4 right-0 w-px border-r-2 border-dashed border-[#2A254D]" />

        <div>
          <h3 className="text-xl font-bold text-white mb-3 line-clamp-2">
            {ticket.eventName}
          </h3>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-[#A1A1AA]">
              <Calendar className="h-4 w-4 text-[#7C3AED]" />
              <span>
                {ticket.date} • {ticket.time}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-[#A1A1AA]">
              <MapPin className="h-4 w-4 text-[#7C3AED]" />
              <span className="line-clamp-1">{ticket.venue}</span>
            </div>
          </div>
        </div>

        <div className="mt-4 inline-flex items-center rounded-md bg-[#2A254D]/50 px-3 py-1 text-sm font-medium text-[#E4E4E7] w-fit border border-[#2A254D]">
          Ghế: <span className="ml-1 text-white font-bold">{ticket.seat}</span>
        </div>
      </div>

      {/* Right side: Action */}
      <div className="p-5 sm:p-6 flex flex-col items-center justify-center sm:w-40 bg-[#15122E] border-t sm:border-t-0 sm:border-l border-dashed border-[#2A254D] relative">
        {/* Ticket Cutout circles */}
        <div className="hidden sm:block absolute -top-3 -left-3 w-6 h-6 rounded-full bg-background border-b border-r border-[#2A254D] rotate-45" />
        <div className="hidden sm:block absolute -bottom-3 -left-3 w-6 h-6 rounded-full bg-background border-t border-r border-[#2A254D] -rotate-45" />

        <Button
          onClick={() => onViewQR(ticket)}
          className={cn(
            'w-full h-auto py-3 flex flex-col items-center gap-2 transition-all duration-300',
            isPast
              ? 'bg-[#2A254D] hover:bg-[#3A3368] text-white'
              : 'bg-gradient-to-r from-[#7C3AED] to-[#DB2777] hover:opacity-90 shadow-lg shadow-[#7C3AED]/25 text-white',
          )}
        >
          <QrCode className="h-6 w-6" />
          <span className="font-semibold">
            {isPast ? 'Xem lại mã' : 'E-Ticket'}
          </span>
        </Button>
      </div>
    </motion.div>
  );
}
