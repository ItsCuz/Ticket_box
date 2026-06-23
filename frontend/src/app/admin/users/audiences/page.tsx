/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState } from 'react';
import { Search, Filter, ShieldAlert } from 'lucide-react';
import { AudienceSlideOver } from '@/components/admin/users/AudienceSlideOver';
import { toast } from 'sonner';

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

// Mock Data
const initialAudiences: Audience[] = [
  {
    id: 'USR-001',
    name: 'Nguyễn Văn A',
    email: 'nguyenvana@gmail.com',
    tickets: 2,
    spent: 1500000,
    status: 'ACTIVE',
    joinedDate: '2025-10-12',
    avatar: 'https://i.pravatar.cc/150?u=a042581f4e29026024d',
  },
  {
    id: 'USR-002',
    name: 'Trần Thị B',
    email: 'tranthib.99@hotmail.com',
    tickets: 15,
    spent: 32500000,
    status: 'ACTIVE',
    joinedDate: '2024-05-20',
    avatar: 'https://i.pravatar.cc/150?u=a042581f4e29026704d',
  },
  {
    id: 'USR-003',
    name: 'Lê Hoàng C',
    email: 'hoangc.le@yahoo.com',
    tickets: 45,
    spent: 112000000,
    status: 'BANNED',
    joinedDate: '2026-01-05',
    avatar: 'https://i.pravatar.cc/150?u=a04258114e29026702d',
  },
  {
    id: 'USR-004',
    name: 'Phạm Văn D',
    email: 'phamvand123@gmail.com',
    tickets: 0,
    spent: 0,
    status: 'ACTIVE',
    joinedDate: '2026-06-20',
    avatar: 'https://i.pravatar.cc/150?u=a048581f4e29026701d',
  },
  {
    id: 'USR-005',
    name: 'Vũ Tuấn E',
    email: 'vutuane.dev@gmail.com',
    tickets: 8,
    spent: 14000000,
    status: 'ACTIVE',
    joinedDate: '2025-11-11',
    avatar: 'https://i.pravatar.cc/150?u=a042581f4e29026024e',
  },
];

export default function AudiencesPage() {
  const [audiences, setAudiences] = useState<Audience[]>(initialAudiences);
  const [selectedAudience, setSelectedAudience] = useState<Audience | null>(
    null,
  );
  const [isSlideOverOpen, setSlideOverOpen] = useState(false);

  const handleRowClick = (audience: Audience) => {
    setSelectedAudience(audience);
    setSlideOverOpen(true);
  };

  const handleBanUser = (id: string) => {
    const confirm = window.confirm('Bạn có chắc chắn muốn cấm tài khoản này?');
    if (confirm) {
      setAudiences(
        audiences.map((user) =>
          user.id === id ? { ...user, status: 'BANNED' } : user,
        ),
      );
      if (selectedAudience?.id === id) {
        setSelectedAudience({ ...selectedAudience, status: 'BANNED' });
      }
      toast.error(`Tài khoản ${id} đã bị khóa tính năng mua vé!`);
      setSlideOverOpen(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Audiences
          </h1>
          <p className="text-gray-400 mt-1">
            Manage ticket buyers, identify VIPs, and monitor scalpers.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search by name or email..."
              className="pl-9 pr-4 py-2 w-64 bg-[#121212] border border-gray-800 rounded-md text-sm text-gray-300 focus:outline-none focus:border-purple-500"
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
              <th className="p-4 font-medium">User Info</th>
              <th className="p-4 font-medium text-right">Total Tickets</th>
              <th className="p-4 font-medium text-right">Total Spent (VND)</th>
              <th className="p-4 font-medium text-center">Status</th>
              <th className="p-4 font-medium">Joined Date</th>
              <th className="p-4 font-medium text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/50 text-sm">
            {audiences.map((user) => (
              <tr
                key={user.id}
                onClick={() => handleRowClick(user)}
                className="hover:bg-gray-800/30 transition-colors cursor-pointer group"
              >
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center text-xs font-medium border border-gray-700 overflow-hidden shrink-0">
                      <img
                        src={user.avatar}
                        alt={user.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <p className="font-medium text-gray-200 group-hover:text-purple-400 transition-colors text-base">
                        {user.name}
                        {user.spent > 30000000 && (
                          <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-yellow-500/20 text-yellow-500">
                            VIP
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4 text-right align-middle text-gray-300">
                  {user.tickets > 0 ? user.tickets.toLocaleString() : '-'}
                  {user.tickets > 20 && (
                    <ShieldAlert
                      size={14}
                      className="inline text-red-500 ml-2"
                      title="High volume buyer"
                    />
                  )}
                </td>
                <td className="p-4 text-right align-middle font-medium text-gray-200">
                  {user.spent > 0 ? user.spent.toLocaleString() : '-'}
                </td>
                <td className="p-4 text-center align-middle">
                  {user.status === 'ACTIVE' ? (
                    <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                      ACTIVE
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-red-500/10 text-red-500 border border-red-500/20 shadow-[0_0_8px_rgba(239,68,68,0.2)]">
                      BANNED
                    </span>
                  )}
                </td>
                <td className="p-4 text-gray-500 text-xs align-middle">
                  {user.joinedDate}
                </td>
                <td
                  className="p-4 text-center align-middle"
                  onClick={(e) => e.stopPropagation()}
                >
                  {user.status === 'ACTIVE' && (
                    <button
                      onClick={() => handleBanUser(user.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white transition-all shadow-sm"
                    >
                      <ShieldAlert size={14} />
                      Ban
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AudienceSlideOver
        isOpen={isSlideOverOpen}
        onClose={() => setSlideOverOpen(false)}
        audience={selectedAudience}
        onBan={handleBanUser}
      />
    </div>
  );
}
