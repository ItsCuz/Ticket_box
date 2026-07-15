'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Filter,
  MoreHorizontal,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getAdminEvents,
  getAdminEventErrorMessage,
  updateAdminEventStatus,
  AdminEventItem,
} from '@/lib/api/admin/events';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default function PendingEventsPage() {
  const [events, setEvents] = useState<AdminEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [isUrgentFilter, setIsUrgentFilter] = useState<boolean | undefined>(
    undefined,
  );

  const fetchPendingEvents = React.useCallback(async () => {
    try {
      const res = await getAdminEvents(
        'PENDING_REVIEW',
        search,
        isUrgentFilter,
      );
      setEvents(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load pending events');
    } finally {
      setLoading(false);
    }
  }, [search, isUrgentFilter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchPendingEvents();
  }, [fetchPendingEvents]);

  const handleAction = async (action: string, id: string) => {
    try {
      if (action === 'approve') {
        const response = await updateAdminEventStatus(id, 'PUBLISHED');
        if (response.data.status !== 'PUBLISHED') {
          throw new Error('Event status was not updated to PUBLISHED.');
        }
        setEvents((current) => current.filter((event) => event.id !== id));
        toast.success(
          `Đã phê duyệt sự kiện và cấp ${response.data.assigned_staff_count} tài khoản Staff.`,
        );
        await fetchPendingEvents();
      } else if (action === 'reject') {
        const reason = prompt('Nhập lý do từ chối:');
        if (reason !== null) {
          // Send reason to API if supported, here just change status back to DRAFT
          const response = await updateAdminEventStatus(id, 'DRAFT');
          if (response.data.status !== 'DRAFT') {
            throw new Error('Event status was not updated to DRAFT.');
          }
          setEvents((current) => current.filter((event) => event.id !== id));
          toast.error(`Đã từ chối sự kiện ${id}.`);
          await fetchPendingEvents();
        }
      }
    } catch (err) {
      console.error(err);
      toast.error(getAdminEventErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Event Approval
          </h1>
          <p className="text-gray-400 mt-1">
            Review and approve new events submitted by organizers.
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
          <button
            onClick={() => setIsUrgentFilter(isUrgentFilter ? undefined : true)}
            className={`flex items-center gap-2 px-3 py-2 border rounded-md text-sm font-medium transition-colors ${
              isUrgentFilter
                ? 'bg-orange-500/10 text-orange-400 border-orange-500/20'
                : 'bg-[#121212] border-gray-800 text-gray-300 hover:text-white hover:border-gray-700'
            }`}
          >
            <Filter size={16} />
            {isUrgentFilter ? 'Urgent Only' : 'Filter Urgent'}
          </button>
        </div>
      </div>

      <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400">
            Loading pending events...
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#121212]/50 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-800">
                <th className="p-4 font-medium">Event Name</th>
                <th className="p-4 font-medium">Organizer</th>
                <th className="p-4 font-medium">Date</th>
                <th className="p-4 font-medium">Category</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/50 text-sm">
              {events.map((event) => (
                <tr
                  key={event.id}
                  className="hover:bg-gray-800/30 transition-colors group"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded bg-gray-800 flex items-center justify-center text-xs font-medium text-gray-400 border border-gray-700 overflow-hidden shrink-0">
                        IMG
                      </div>
                      <div>
                        <Link
                          href={`/admin/events/pending/${event.id}`}
                          className="font-medium text-gray-200 group-hover:text-purple-400 transition-colors"
                        >
                          {event.name}
                        </Link>
                        <p
                          className="text-xs text-gray-500 truncate w-24"
                          title={event.id}
                        >
                          {event.id}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-gray-300">{event.organizer}</td>
                  <td className="p-4 text-gray-400">{event.date}</td>
                  <td className="p-4 text-gray-400">{event.category}</td>
                  <td className="p-4">
                    <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 shadow-[0_0_8px_rgba(234,179,8,0.2)]">
                      {event.status}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger className="p-2 text-gray-500 hover:text-white hover:bg-gray-800 rounded-md transition-colors outline-none focus:ring-0">
                        <MoreHorizontal size={18} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="w-48 bg-[#121212] border-gray-800 text-gray-300"
                      >
                        <DropdownMenuLabel>Review Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator className="bg-gray-800" />
                        <DropdownMenuItem
                          onClick={() => handleAction('approve', event.id)}
                          className="hover:bg-gray-800 cursor-pointer focus:bg-gray-800 focus:text-white text-emerald-500"
                        >
                          <CheckCircle size={14} className="mr-2" />
                          Approve Event
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleAction('reject', event.id)}
                          className="hover:bg-gray-800 cursor-pointer focus:bg-gray-800 focus:text-white text-red-500"
                        >
                          <XCircle size={14} className="mr-2" />
                          Reject Event
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
              {events.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">
                    No pending events to review.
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
