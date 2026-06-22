'use client';

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { TicketData } from './TicketCard';
import { Ticket as TicketIcon, Calendar, MapPin, Armchair } from 'lucide-react';

interface TicketQRModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: TicketData | null;
}

export function TicketQRModal({ isOpen, onClose, ticket }: TicketQRModalProps) {
  if (!ticket) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-[#1C1836] border-[#2A254D] text-white p-0 overflow-hidden rounded-2xl shadow-2xl shadow-[#7C3AED]/20">
        <div className="bg-gradient-to-br from-[#7C3AED]/20 to-[#DB2777]/20 p-6 relative">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold flex items-center gap-2">
              <TicketIcon className="h-6 w-6 text-[#7C3AED]" />
              E-Ticket
            </DialogTitle>
            <DialogDescription className="text-[#A1A1AA] mt-2">
              Vui lòng xuất trình mã QR này tại cổng soát vé để check-in.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-6 flex flex-col items-center">
          <h3 className="text-xl font-bold text-white text-center mb-6">
            {ticket.eventName}
          </h3>

          {/* QR Code Container with Glow */}
          <div className="relative p-4 bg-white rounded-xl mb-8 shadow-[0_0_30px_rgba(124,58,237,0.3)] border border-[#7C3AED]/30">
            {/* Corner Markers */}
            <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#7C3AED] rounded-tl-lg" />
            <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[#7C3AED] rounded-tr-lg" />
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[#7C3AED] rounded-bl-lg" />
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#7C3AED] rounded-br-lg" />

            <QRCodeSVG
              value={ticket.qrCodeData}
              size={200}
              level={'H'}
              includeMargin={true}
              className="rounded-lg"
            />
          </div>

          {/* Ticket Details */}
          <div className="w-full bg-[#0C0A20]/50 rounded-xl p-4 border border-[#2A254D] space-y-3">
            <div className="flex items-center gap-3 text-sm text-[#E4E4E7]">
              <Calendar className="h-4 w-4 text-[#7C3AED]" />
              <span>
                {ticket.date} • {ticket.time}
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm text-[#E4E4E7]">
              <MapPin className="h-4 w-4 text-[#7C3AED]" />
              <span>{ticket.venue}</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-[#E4E4E7]">
              <Armchair className="h-4 w-4 text-[#7C3AED]" />
              <span className="font-semibold text-white">
                Ghế: {ticket.seat}
              </span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
