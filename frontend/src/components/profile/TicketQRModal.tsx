'use client';

import React, { useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { TicketData } from './TicketCard';
import {
  Ticket as TicketIcon,
  Calendar,
  MapPin,
  Armchair,
  Download,
  Loader2,
} from 'lucide-react';
import { downloadETicketPng } from '@/lib/e-ticket-generator';

interface TicketQRModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: TicketData | null;
}

export function TicketQRModal({ isOpen, onClose, ticket }: TicketQRModalProps) {
  const [isDownloading, setIsDownloading] = useState(false);

  if (!ticket) return null;

  const handleDownloadModal = async () => {
    setIsDownloading(true);
    try {
      const qrCanvas = document.getElementById(
        `modal-qr-canvas-${ticket.id}`,
      ) as HTMLCanvasElement | null;
      await downloadETicketPng(ticket, qrCanvas);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-[#1C1836] border-[#2A254D] text-white p-0 overflow-hidden rounded-2xl shadow-2xl shadow-[#7C3AED]/20">
        <div className="bg-gradient-to-br from-[#7C3AED]/25 to-[#DB2777]/25 p-6 relative">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold flex items-center gap-2">
              <TicketIcon className="h-6 w-6 text-[#7C3AED]" />
              E-Ticket Check-In Pass
            </DialogTitle>
            <DialogDescription className="text-[#A1A1AA] mt-1.5">
              Vui lòng xuất trình mã QR này tại cổng soát vé để check-in.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-6 flex flex-col items-center">
          <h3 className="text-xl font-bold text-white text-center mb-5">
            {ticket.eventName}
          </h3>

          {/* QR Code Container with Glow */}
          <div className="relative p-4 bg-white rounded-xl mb-6 shadow-[0_0_30px_rgba(124,58,237,0.3)] border border-[#7C3AED]/30">
            {/* Corner Markers */}
            <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#7C3AED] rounded-tl-lg" />
            <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[#7C3AED] rounded-tr-lg" />
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[#7C3AED] rounded-bl-lg" />
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#7C3AED] rounded-br-lg" />

            <QRCodeCanvas
              id={`modal-qr-canvas-${ticket.id}`}
              value={ticket.qrCodeData}
              size={200}
              level={'H'}
              includeMargin={true}
              className="rounded-lg"
            />
          </div>

          {/* Ticket Details */}
          <div className="w-full bg-[#0C0A20]/60 rounded-xl p-4 border border-[#2A254D] space-y-3 mb-6">
            <div className="flex items-center gap-3 text-sm text-[#E4E4E7]">
              <Calendar className="h-4 w-4 text-[#7C3AED] shrink-0" />
              <span>
                {ticket.date} • {ticket.time}
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm text-[#E4E4E7]">
              <MapPin className="h-4 w-4 text-[#7C3AED] shrink-0" />
              <span className="line-clamp-1">{ticket.venue}</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-[#E4E4E7]">
              <Armchair className="h-4 w-4 text-[#7C3AED] shrink-0" />
              <span className="font-semibold text-white">
                Ghế: {ticket.seat}
              </span>
            </div>
          </div>

          {/* Download E-Ticket Button */}
          <Button
            onClick={handleDownloadModal}
            disabled={isDownloading}
            className="w-full h-11 bg-gradient-to-r from-[#7C3AED] to-[#DB2777] hover:opacity-95 text-white font-semibold rounded-xl shadow-lg shadow-[#7C3AED]/25 flex items-center justify-center gap-2 transition-all duration-300"
          >
            {isDownloading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Download className="h-5 w-5" />
            )}
            <span>Tải xuống ảnh E-Ticket (PNG)</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
