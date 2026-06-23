'use client';

import React, { useEffect, useState } from 'react';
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
import {
  getAdminEvents,
  updateAdminEventStatus,
  AdminEventItem,
} from '@/lib/api/admin/events';

export default function AllEventsPage() {
  const router = useRouter();
  const [events, setEvents] = useState<AdminEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [statusFilter, setStatusFilter] = useState<string | undefined>(
    undefined,
  );

  const fetchEvents = React.useCallback(async () => {
    try {
      const res = await getAdminEvents(statusFilter, search);
      setEvents(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchEvents();
  }, [fetchEvents]);

  const handleAction = async (action: string, id: string) => {
    try {
      switch (action) {
        case 'suspend':
          await updateAdminEventStatus(id, 'SUSPENDED');
          toast.warning(`Đã tạm ngưng bán vé cho sự kiện ${id}`);
          fetchEvents();
          break;
        case 'cancel':
          if (confirm('Are you sure you want to cancel this event?')) {
            await updateAdminEventStatus(id, 'CANCELLED');
            toast.error(
              `Đã hủy khẩn cấp sự kiện ${id}. Tiến trình hoàn tiền sẽ được kích hoạt.`,
            );
            fetchEvents();
          }
          break;
        case 'warn':
          toast.info(`Đã gửi cảnh cáo đến Organizer của sự kiện ${id}`);
          break;
      }
    } catch (err) {
      console.error(err);
      toast.error('Action failed');
    }
  };

  const renderStatus = (status: string, event: AdminEventItem) => {
    // Determine ON_SALE dynamically
    let displayStatus = status;
    if (status === 'PUBLISHED') {
      const now = new Date();
      const starts = new Date(event.sales_starts_at);
      const ends = new Date(event.sales_ends_at);
      if (now >= starts && now <= ends) {
        displayStatus = 'ON_SALE';
      }
    }

    switch (displayStatus) {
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
      case 'FINISHED':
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
      case 'SUSPENDED':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 shadow-[0_0_8px_rgba(234,179,8,0.2)]">
            SUSPENDED
          </span>
        );
      case 'PENDING_REVIEW':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-orange-500/10 text-orange-400 border border-orange-500/20 shadow-[0_0_8px_rgba(249,115,22,0.2)]">
            PENDING_REVIEW
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-gray-500/10 text-gray-400 border border-gray-500/20">
            {displayStatus}
          </span>
        );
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
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 bg-[#121212] border border-gray-800 rounded-md text-sm text-gray-300 focus:outline-none focus:border-purple-500"
            />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger
              className={`flex items-center gap-2 px-3 py-2 border rounded-md text-sm font-medium transition-colors outline-none ${
                statusFilter
                  ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                  : 'bg-[#121212] border-gray-800 text-gray-300 hover:text-white hover:border-gray-700'
              }`}
            >
              <Filter size={16} />
              {statusFilter ? `Status: ${statusFilter}` : 'Filters'}
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-40 bg-[#121212] border-gray-800 text-gray-300"
            >
              <DropdownMenuItem
                onClick={() => setStatusFilter(undefined)}
                className="hover:bg-gray-800 focus:bg-gray-800 cursor-pointer"
              >
                All Statuses
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-gray-800" />
              <DropdownMenuItem
                onClick={() => setStatusFilter('PUBLISHED')}
                className="hover:bg-gray-800 focus:bg-gray-800 cursor-pointer"
              >
                Published
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setStatusFilter('SUSPENDED')}
                className="hover:bg-gray-800 focus:bg-gray-800 cursor-pointer"
              >
                Suspended
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setStatusFilter('CANCELLED')}
                className="hover:bg-gray-800 focus:bg-gray-800 cursor-pointer"
              >
                Cancelled
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setStatusFilter('FINISHED')}
                className="hover:bg-gray-800 focus:bg-gray-800 cursor-pointer"
              >
                Finished
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        {loading ? (
          <div className="p-8 text-center text-gray-400">Loading events...</div>
        ) : (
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
              {events.map((event) => {
                const fillRate =
                  event.capacity > 0 ? (event.sold / event.capacity) * 100 : 0;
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
                            <span
                              className="truncate w-24 block"
                              title={event.id}
                            >
                              {event.id}
                            </span>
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
                      {renderStatus(event.status, event)}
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
                            <BarChart3 size={14} className="mr-2" />
                            View Analytics
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleAction('warn', event.id)}
                            className="hover:bg-gray-800 cursor-pointer focus:bg-gray-800 focus:text-white"
                          >
                            <AlertTriangle
                              size={14}
                              className="text-yellow-500 mr-2"
                            />
                            Warn Organizer
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="bg-gray-800" />
                          <DropdownMenuItem
                            onClick={() => handleAction('suspend', event.id)}
                            className="hover:bg-gray-800 cursor-pointer focus:bg-gray-800 focus:text-white text-yellow-500"
                          >
                            <PauseCircle size={14} className="mr-2" />
                            Suspend Sales
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleAction('cancel', event.id)}
                            className="hover:bg-gray-800 cursor-pointer focus:bg-gray-800 focus:text-white text-red-500"
                          >
                            <Trash2 size={14} className="mr-2" />
                            Cancel Event
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
              {events.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-500">
                    No events found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
