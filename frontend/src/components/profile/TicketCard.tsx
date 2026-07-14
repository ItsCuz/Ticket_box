'use client';

import React, { useState } from 'react';
import { QrCode, Calendar, MapPin, Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { QRCodeCanvas } from 'qrcode.react';
import { downloadETicketPng } from '@/lib/e-ticket-generator';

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
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDownloading(true);
    try {
      const qrCanvas = document.getElementById(
        `qr-canvas-${ticket.id}`,
      ) as HTMLCanvasElement | null;
      await downloadETicketPng(ticket, qrCanvas);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0 },
      }}
      className={cn(
        'group relative flex flex-col sm:flex-row w-full bg-[#1C1836] rounded-2xl overflow-hidden border border-[#2A254D] transition-all duration-300 hover:shadow-xl hover:shadow-[#7C3AED]/15 hover:-translate-y-0.5 sm:h-44',
        isPast &&
          'opacity-60 grayscale-[50%] hover:grayscale-0 hover:opacity-100',
      )}
    >
      {/* Hidden high-res QR Canvas for instant E-Ticket PNG download */}
      <div className="hidden">
        <QRCodeCanvas
          id={`qr-canvas-${ticket.id}`}
          value={ticket.qrCodeData}
          size={320}
          level={'H'}
          includeMargin={true}
        />
      </div>

      {/* Left side: Image with fixed height/width so it never stretches card vertically */}
      <div className="relative w-full sm:w-52 h-44 shrink-0 overflow-hidden bg-[#120F24]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={ticket.image}
          alt={ticket.eventName}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C1836] via-transparent to-transparent sm:bg-gradient-to-r" />
      </div>

      {/* Middle: Info */}
      <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between relative overflow-hidden">
        {/* Dashed line separator for desktop */}
        <div className="hidden sm:block absolute top-4 bottom-4 right-0 w-px border-r-2 border-dashed border-[#2A254D]" />

        <div>
          <h3 className="text-lg sm:text-xl font-bold text-white mb-2 line-clamp-1 group-hover:text-purple-300 transition-colors">
            {ticket.eventName}
          </h3>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-[#A1A1AA]">
              <Calendar className="h-4 w-4 text-[#7C3AED] shrink-0" />
              <span>
                {ticket.date} • {ticket.time}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs sm:text-sm text-[#A1A1AA]">
              <MapPin className="h-4 w-4 text-[#7C3AED] shrink-0" />
              <span className="line-clamp-1">{ticket.venue}</span>
            </div>
          </div>
        </div>

        <div className="mt-3 inline-flex items-center rounded-lg bg-[#2A254D]/60 px-3 py-1 text-xs sm:text-sm font-medium text-[#E4E4E7] w-fit border border-[#3A3368]">
          Ghế: <span className="ml-1 text-white font-bold">{ticket.seat}</span>
        </div>
      </div>

      {/* Right side: Action Buttons */}
      <div className="p-4 sm:p-5 flex flex-row sm:flex-col items-center justify-center gap-2.5 sm:w-44 bg-[#15122E] border-t sm:border-t-0 sm:border-l border-dashed border-[#2A254D] relative shrink-0">
        {/* Ticket Cutout circles */}
        <div className="hidden sm:block absolute -top-3 -left-3 w-6 h-6 rounded-full bg-background border-b border-r border-[#2A254D] rotate-45" />
        <div className="hidden sm:block absolute -bottom-3 -left-3 w-6 h-6 rounded-full bg-background border-t border-r border-[#2A254D] -rotate-45" />

        <Button
          onClick={() => onViewQR(ticket)}
          className={cn(
            'flex-1 sm:flex-none w-full h-10 flex items-center justify-center gap-2 transition-all duration-300 rounded-xl',
            isPast
              ? 'bg-[#2A254D] hover:bg-[#3A3368] text-white'
              : 'bg-gradient-to-r from-[#7C3AED] to-[#DB2777] hover:opacity-95 shadow-md shadow-[#7C3AED]/20 text-white',
          )}
        >
          <QrCode className="h-4 w-4" />
          <span className="font-semibold text-sm">
            {isPast ? 'Xem lại mã' : 'E-Ticket'}
          </span>
        </Button>

        <Button
          onClick={handleDownload}
          disabled={isDownloading}
          variant="outline"
          className="flex-1 sm:flex-none w-full h-10 flex items-center justify-center gap-2 border-[#3A3368] bg-[#1E193C] hover:bg-[#2E2759] text-purple-200 hover:text-white transition-all duration-300 rounded-xl"
        >
          {isDownloading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4 text-[#7C3AED]" />
          )}
          <span className="font-semibold text-sm">Tải vé PNG</span>
        </Button>
      </div>
    </motion.div>
  );
}
