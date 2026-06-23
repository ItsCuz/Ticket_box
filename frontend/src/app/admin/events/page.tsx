'use client';

import React from 'react';
import Link from 'next/link';
import {
  Search,
  Filter,
  MoreHorizontal,
  PauseCircle,
  Trash2,
  BarChart3,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

// Mock data
const allEvents = [
  {
    id: 'EVT-1045',
    name: 'The Eras Tour - Vietnam',
    organizer: 'Taylor Nation',
    date: '2026-12-15',
    status: 'ON_SALE',
    sold: 19000,
    capacity: 25000,
    revenue: 47400000000,
  },
  {
    id: 'EVT-1044',
    name: 'Rap Viet All-Star',
    organizer: 'Vie Channel',
    date: '2026-11-20',
    status: 'PUBLISHED',
    sold: 0,
    capacity: 5000,
    revenue: 0,
  },
  {
    id: 'EVT-1042',
    name: 'Westlife Wild Dreams',
    organizer: 'AMO',
    date: '2026-10-15',
    status: 'COMPLETED',
    sold: 15000,
    capacity: 15000,
    revenue: 22500000000,
  },
  {
    id: 'EVT-1040',
    name: 'Indie Music Festival',
    organizer: 'Monsoon',
    date: '2026-09-10',
    status: 'CANCELLED',
    sold: 1200,
    capacity: 8000,
    revenue: 0,
  },
];

export default function AllEventsPage() {
  const router = useRouter();

  const handleAction = (action: string, id: string) => {
    switch (action) {
      case 'suspend':
        toast.warning(`Đã tạm ngưng bán vé cho sự kiện ${id}`);
        break;
      case 'cancel':
        toast.error(
          `Đã hủy khẩn cấp sự kiện ${id}. Tiến trình hoàn tiền sẽ được kích hoạt.`,
        );
        break;
      case 'warn':
        toast.info(`Đã gửi cảnh cáo đến Organizer của sự kiện ${id}`);
        break;
    }
  };

  const renderStatus = (status: string) => {
    switch (status) {
      case 'ON_SALE':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-[0_0_8px_rgba(16,185,129,0.2)]">
            ON_SALE
          </span>
        );
      case 'PUBLISHED':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-blue-500/10 text-blue-500 border border-blue-500/20 shadow-[0_0_8px_rgba(59,130,246,0.2)]">
            PUBLISHED
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-gray-500/10 text-gray-400 border border-gray-500/20">
            COMPLETED
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-red-500/10 text-red-500 border border-red-500/20 shadow-[0_0_8px_rgba(239,68,68,0.2)]">
            CANCELLED
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            All Events Management
          </h1>
          <p className="text-gray-400 mt-1">
            Global database of all events across the platform.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search events..."
              className="pl-9 pr-4 py-2 bg-[#121212] border border-gray-800 rounded-md text-sm text-gray-300 focus:outline-none focus:border-purple-500"
            />
          </div>
          <button className="flex items-center gap-2 px-3 py-2 bg-[#121212] border border-gray-800 rounded-md text-sm text-gray-300 hover:text-white hover:border-gray-700">
            <Filter size={16} />
            Filters
          </button>
        </div>
      </div>

      <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#121212]/80 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-800">
              <th className="p-4 font-medium">Event Details</th>
              <th className="p-4 font-medium">Tickets Sold</th>
              <th className="p-4 font-medium text-right">
                Gross Revenue (VND)
              </th>
              <th className="p-4 font-medium text-center">Status</th>
              <th className="p-4 font-medium text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/50 text-sm">
            {allEvents.map((event) => {
              const fillRate = (event.sold / event.capacity) * 100;
              return (
                <tr
                  key={event.id}
                  className="hover:bg-gray-800/30 transition-colors group"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-16 rounded bg-gray-800 flex items-center justify-center text-xs font-medium text-gray-400 border border-gray-700 overflow-hidden shrink-0">
                        POSTER
                      </div>
                      <div>
                        <Link
                          href={`/admin/events/${event.id}`}
                          className="font-medium text-gray-200 group-hover:text-purple-400 transition-colors text-base block mb-0.5"
                        >
                          {event.name}
                        </Link>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <span>{event.id}</span>
                          <span>•</span>
                          <span>{event.organizer}</span>
                          <span>•</span>
                          <span>{event.date}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 align-middle">
                    <div className="w-48">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-gray-300 font-medium">
                          {event.sold.toLocaleString()}
                        </span>
                        <span className="text-gray-500">
                          / {event.capacity.toLocaleString()}
                        </span>
                      </div>
                      <div className="w-full bg-gray-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-purple-500 h-full rounded-full transition-all"
                          style={{ width: `${fillRate}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-right align-middle text-gray-300 font-medium">
                    {event.revenue > 0 ? event.revenue.toLocaleString() : '-'}
                  </td>
                  <td className="p-4 text-center align-middle">
                    {renderStatus(event.status)}
                  </td>
                  <td className="p-4 text-center align-middle">
                    <DropdownMenu>
                      <DropdownMenuTrigger className="p-2 text-gray-500 hover:text-white hover:bg-gray-800 rounded-md transition-colors outline-none focus:ring-0">
                        <MoreHorizontal size={18} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="w-48 bg-[#121212] border-gray-800 text-gray-300"
                      >
                        <DropdownMenuLabel>Quick Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator className="bg-gray-800" />
                        <DropdownMenuItem
                          onClick={() =>
                            router.push(
                              `/admin/events/${event.id}?tab=analytics`,
                            )
                          }
                          className="hover:bg-gray-800 cursor-pointer focus:bg-gray-800 focus:text-white"
                        >
                          <BarChart3 size={14} />
                          View Analytics
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleAction('warn', event.id)}
                          className="hover:bg-gray-800 cursor-pointer focus:bg-gray-800 focus:text-white"
                        >
                          <AlertTriangle
                            size={14}
                            className="text-yellow-500"
                          />
                          Warn Organizer
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="bg-gray-800" />
                        <DropdownMenuItem
                          onClick={() => handleAction('suspend', event.id)}
                          className="hover:bg-gray-800 cursor-pointer focus:bg-gray-800 focus:text-white text-yellow-500"
                        >
                          <PauseCircle size={14} />
                          Suspend Sales
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleAction('cancel', event.id)}
                          className="hover:bg-gray-800 cursor-pointer focus:bg-gray-800 focus:text-white text-red-500"
                        >
                          <Trash2 size={14} />
                          Cancel Event
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
