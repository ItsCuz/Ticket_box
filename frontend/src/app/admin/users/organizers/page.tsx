'use client';

import React from 'react';
import { Search, Filter, Building2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

// Mock data
const organizers = [
  {
    id: 'ORG-001',
    name: 'Taylor Nation VN',
    rep: 'Nguyễn Taylor',
    events: 2,
    revenue: 102600000000,
    status: 'VERIFIED',
  },
  {
    id: 'ORG-002',
    name: 'Vie Channel Ent',
    rep: 'Trấn Thành',
    events: 5,
    revenue: 25000000000,
    status: 'VERIFIED',
  },
  {
    id: 'ORG-003',
    name: 'Indie Monsoon',
    rep: 'Lê Quốc Trung',
    events: 0,
    revenue: 0,
    status: 'PENDING_KYC',
  },
  {
    id: 'ORG-004',
    name: 'AMO Entertainment',
    rep: 'Phạm A',
    events: 1,
    revenue: 22500000000,
    status: 'VERIFIED',
  },
  {
    id: 'ORG-005',
    name: 'Scam Events Inc',
    rep: 'Nguyễn Văn Lừa',
    events: 0,
    revenue: 0,
    status: 'REJECTED',
  },
];

export default function OrganizersPage() {
  const router = useRouter();

  const renderStatus = (status: string) => {
    switch (status) {
      case 'VERIFIED':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            VERIFIED
          </span>
        );
      case 'PENDING_KYC':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 shadow-[0_0_8px_rgba(234,179,8,0.2)]">
            PENDING_KYC
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-red-500/10 text-red-500 border border-red-500/20">
            REJECTED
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
            Organizers (B2B)
          </h1>
          <p className="text-gray-400 mt-1">
            Manage B2B partners, verify business licenses, and monitor revenue.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search organizers..."
              className="pl-9 pr-4 py-2 bg-[#121212] border border-gray-800 rounded-md text-sm text-gray-300 focus:outline-none focus:border-purple-500"
            />
          </div>
          <button className="flex items-center gap-2 px-3 py-2 bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 rounded-md text-sm hover:bg-yellow-500 hover:text-black transition-colors font-medium">
            <Filter size={16} />
            Pending KYC
          </button>
        </div>
      </div>

      <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#121212]/80 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-800">
              <th className="p-4 font-medium">Company Profile</th>
              <th className="p-4 font-medium text-center">Total Events</th>
              <th className="p-4 font-medium text-right">
                Generated Revenue (VND)
              </th>
              <th className="p-4 font-medium text-center">KYC Status</th>
              <th className="p-4 font-medium text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/50 text-sm">
            {organizers.map((org) => (
              <tr
                key={org.id}
                className="hover:bg-gray-800/30 transition-colors group cursor-pointer"
                onClick={() => router.push(`/admin/users/organizers/${org.id}`)}
              >
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-gray-800 flex items-center justify-center text-gray-500 border border-gray-700 shrink-0">
                      <Building2 size={24} />
                    </div>
                    <div>
                      <p className="font-medium text-gray-200 group-hover:text-purple-400 transition-colors text-base block mb-0.5">
                        {org.name}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <span>{org.id}</span>
                        <span>•</span>
                        <span>Rep: {org.rep}</span>
                      </div>
                    </div>
                  </div>
                </td>
                <td className="p-4 text-center align-middle font-medium text-gray-300">
                  {org.events}
                </td>
                <td className="p-4 text-right align-middle text-gray-200 font-medium">
                  {org.revenue > 0 ? org.revenue.toLocaleString() : '-'}
                </td>
                <td className="p-4 text-center align-middle">
                  {renderStatus(org.status)}
                </td>
                <td
                  className="p-4 text-center align-middle"
                  onClick={(e) => e.stopPropagation()}
                >
                  {org.status === 'PENDING_KYC' ? (
                    <button
                      onClick={() =>
                        router.push(`/admin/users/organizers/${org.id}`)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 hover:bg-yellow-500 hover:text-black transition-all shadow-sm"
                    >
                      Review KYC
                    </button>
                  ) : (
                    <button
                      onClick={() =>
                        router.push(`/admin/users/organizers/${org.id}`)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium bg-gray-800 text-gray-300 border border-gray-700 hover:bg-gray-700 hover:text-white transition-all shadow-sm"
                    >
                      Manage
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
