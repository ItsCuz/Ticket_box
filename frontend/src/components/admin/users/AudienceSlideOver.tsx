'use client';

/* eslint-disable @next/next/no-img-element */
import React, { useEffect, useState } from 'react';
import { X, ShieldAlert, CreditCard, Ticket as TicketIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type Audience = {
  id: string;
  name: string;
  email: string;
  tickets: number;
  spent: number;
  status: 'ACTIVE' | 'BANNED';
  joinedDate: string;
  avatar: string;
};

type AudienceSlideOverProps = {
  isOpen: boolean;
  onClose: () => void;
  audience: Audience | null;
  onBan: (id: string) => void;
};

// Mock recent tickets
const recentTickets = [
  {
    id: 'T-8921',
    event: 'The Eras Tour - Vietnam',
    qty: 4,
    date: '2026-11-20',
  },
  { id: 'T-8442', event: 'Rap Viet All-Star', qty: 2, date: '2026-10-15' },
  { id: 'T-7110', event: 'Westlife Wild Dreams', qty: 6, date: '2026-09-02' },
];

export function AudienceSlideOver({
  isOpen,
  onClose,
  audience,
  onBan,
}: AudienceSlideOverProps) {
  const [renderState, setRenderState] = useState(false);

  // Handle animation mounting/unmounting
  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRenderState(true);
      document.body.style.overflow = 'hidden'; // Prevent scrolling when open
    } else {
      const timer = setTimeout(() => setRenderState(false), 300);
      document.body.style.overflow = 'auto';
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!renderState || !audience) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className={cn(
          'absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300',
          isOpen ? 'opacity-100' : 'opacity-0',
        )}
        onClick={onClose}
      />

      {/* Slide-over Panel */}
      <div
        className={cn(
          'relative w-full max-w-md h-full bg-[#0B0F19] border-l border-gray-800 shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out',
          isOpen ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        {/* Header */}
        <div className="px-6 py-6 border-b border-gray-800 flex justify-between items-start">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-800 border-2 border-gray-700">
              <img
                src={audience.avatar}
                alt={audience.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{audience.name}</h2>
              <p className="text-sm text-gray-400">{audience.email}</p>
              <div className="mt-2">
                <span
                  className={cn(
                    'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border shadow-sm',
                    audience.status === 'ACTIVE'
                      ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                      : 'bg-red-500/10 text-red-500 border-red-500/20',
                  )}
                >
                  {audience.status}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#121212] p-4 rounded-xl border border-gray-800">
              <div className="flex items-center gap-2 text-gray-400 mb-2 text-sm font-medium">
                <CreditCard size={16} className="text-purple-500" />
                Lifetime Value
              </div>
              <p className="text-xl font-bold text-white">
                {audience.spent.toLocaleString()} đ
              </p>
            </div>
            <div className="bg-[#121212] p-4 rounded-xl border border-gray-800">
              <div className="flex items-center gap-2 text-gray-400 mb-2 text-sm font-medium">
                <TicketIcon size={16} className="text-blue-500" />
                Total Tickets
              </div>
              <p className="text-xl font-bold text-white">{audience.tickets}</p>
            </div>
          </div>

          {/* Recent Tickets */}
          <div>
            <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">
              Recent Tickets
            </h3>
            <div className="space-y-3">
              {recentTickets.map((ticket, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-lg bg-gray-800/30 border border-gray-800/50"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-200">
                      {ticket.event}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {ticket.date} • ID: {ticket.id}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold text-purple-400">
                      {ticket.qty} vé
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Action */}
        <div className="p-6 border-t border-gray-800 bg-[#121212]/50">
          <button
            onClick={() => onBan(audience.id)}
            disabled={audience.status === 'BANNED'}
            className={cn(
              'w-full flex items-center justify-center gap-2 py-3 rounded-lg font-medium transition-all shadow-lg',
              audience.status === 'ACTIVE'
                ? 'bg-red-600/10 text-red-500 border border-red-600/50 hover:bg-red-600 hover:text-white'
                : 'bg-gray-800 text-gray-500 cursor-not-allowed',
            )}
          >
            <ShieldAlert size={18} />
            {audience.status === 'ACTIVE'
              ? 'Ban User Account'
              : 'Account Banned'}
          </button>
          <p className="text-xs text-gray-500 text-center mt-3">
            Banned users cannot purchase new tickets, but can still access
            previously purchased tickets.
          </p>
        </div>
      </div>
    </div>
  );
}
