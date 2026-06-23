import React from 'react';
import Link from 'next/link';
import { Search, Filter, MoreHorizontal } from 'lucide-react';

// Mock data
const pendingEvents = [
  {
    id: 'EVT-1045',
    name: 'The Eras Tour - Vietnam',
    organizer: 'Taylor Nation LLC',
    date: '2026-12-15',
    category: 'Music',
    status: 'PENDING_REVIEW',
  },
  {
    id: 'EVT-1046',
    name: 'LPL Spring Finals 2027',
    organizer: 'Riot Games',
    date: '2027-04-10',
    category: 'eSports',
    status: 'PENDING_REVIEW',
  },
  {
    id: 'EVT-1047',
    name: 'Tech Summit Asia',
    organizer: 'Tech in Asia',
    date: '2026-11-20',
    category: 'Conference',
    status: 'PENDING_REVIEW',
  },
];

export default function PendingEventsPage() {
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
              className="pl-9 pr-4 py-2 bg-[#121212] border border-gray-800 rounded-md text-sm text-gray-300 focus:outline-none focus:border-purple-500"
            />
          </div>
          <button className="flex items-center gap-2 px-3 py-2 bg-[#121212] border border-gray-800 rounded-md text-sm text-gray-300 hover:text-white hover:border-gray-700">
            <Filter size={16} />
            Filter
          </button>
        </div>
      </div>

      <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#121212]/50 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-800">
              <th className="p-4 font-medium">Event Name</th>
              <th className="p-4 font-medium">Organizer</th>
              <th className="p-4 font-medium">Date</th>
              <th className="p-4 font-medium">Category</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 font-medium"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/50 text-sm">
            {pendingEvents.map((event) => (
              <tr
                key={event.id}
                className="hover:bg-gray-800/30 transition-colors group cursor-pointer"
              >
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded bg-gray-800 flex items-center justify-center text-xs font-medium text-gray-400 border border-gray-700 overflow-hidden">
                      IMG
                    </div>
                    <div>
                      <Link
                        href={`/admin/events/pending/${event.id}`}
                        className="font-medium text-gray-200 group-hover:text-purple-400 transition-colors"
                      >
                        {event.name}
                      </Link>
                      <p className="text-xs text-gray-500">{event.id}</p>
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
                  <button className="text-gray-500 hover:text-white transition-colors">
                    <MoreHorizontal size={18} />
                  </button>
                </td>
              </tr>
            ))}
            {pendingEvents.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-gray-500">
                  No pending events to review.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
