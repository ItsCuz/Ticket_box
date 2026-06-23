/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useState } from 'react';
import {
  Search,
  Filter,
  ShieldAlert,
  Unlock,
  User,
  Building2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { AudienceSlideOver } from '@/components/admin/users/AudienceSlideOver';

// Combined mock data for Banned Users
type BannedUser = {
  id: string;
  name: string;
  email: string;
  role: 'AUDIENCE' | 'ORGANIZER';
  reason: string;
  bannedDate: string;
  avatar: string;
  // Extra fields for SlideOver audience simulation
  tickets?: number;
  spent?: number;
  status: 'ACTIVE' | 'BANNED';
  joinedDate: string;
};

const initialBannedUsers: BannedUser[] = [
  {
    id: 'USR-003',
    name: 'Lê Hoàng C',
    email: 'hoangc.le@yahoo.com',
    role: 'AUDIENCE',
    reason: 'Đầu cơ vé (Mua sỉ > 50 vé qua Bot)',
    bannedDate: '2026-06-20 14:30',
    avatar: 'https://i.pravatar.cc/150?u=a04258114e29026702d',
    tickets: 45,
    spent: 112000000,
    status: 'BANNED',
    joinedDate: '2026-01-05',
  },
  {
    id: 'ORG-005',
    name: 'Scam Events Inc',
    email: 'contact@scamevents.com',
    role: 'ORGANIZER',
    reason: 'Giả mạo hồ sơ KYC, lừa đảo',
    bannedDate: '2026-06-18 09:15',
    avatar: 'https://ui-avatars.com/api/?name=Scam+Events&background=random',
    status: 'BANNED',
    joinedDate: '2026-06-01',
  },
  {
    id: 'USR-089',
    name: 'Trịnh Thảo',
    email: 'thaotrinh.99@gmail.com',
    role: 'AUDIENCE',
    reason: 'Thanh toán gian lận (Chargeback)',
    bannedDate: '2026-06-15 11:00',
    avatar: 'https://i.pravatar.cc/150?u=a04258114e29026709a',
    tickets: 5,
    spent: 8500000,
    status: 'BANNED',
    joinedDate: '2025-11-20',
  },
];

export default function BannedUsersPage() {
  const router = useRouter();
  const [bannedUsers, setBannedUsers] =
    useState<BannedUser[]>(initialBannedUsers);

  // State for Audience Slide-over
  const [selectedAudience, setSelectedAudience] = useState<BannedUser | null>(
    null,
  );
  const [isSlideOverOpen, setSlideOverOpen] = useState(false);

  const handleUnban = (id: string, name: string) => {
    const confirm = window.confirm(
      `Bạn có chắc chắn muốn gỡ lệnh cấm (Unban) cho tài khoản ${name}?`,
    );
    if (confirm) {
      setBannedUsers(bannedUsers.filter((user) => user.id !== id));
      toast.success(`Tài khoản ${name} đã được gỡ phạt thành công!`);
      if (selectedAudience?.id === id) {
        setSlideOverOpen(false);
      }
    }
  };

  const handleViewProfile = (user: BannedUser) => {
    if (user.role === 'AUDIENCE') {
      // Open existing Slide-over
      setSelectedAudience(user);
      setSlideOverOpen(true);
    } else if (user.role === 'ORGANIZER') {
      // Redirect to Organizer Detail page
      router.push(`/admin/users/organizers/${user.id}`);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <ShieldAlert className="text-red-500" size={28} />
            Banned Users
          </h1>
          <p className="text-gray-400 mt-1">
            Lịch sử án phạt và các tài khoản đang bị hạn chế trên hệ thống.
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
            Filter Role
          </button>
        </div>
      </div>

      <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#121212]/80 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-800">
              <th className="p-4 font-medium">User/Organization</th>
              <th className="p-4 font-medium text-center">Role</th>
              <th className="p-4 font-medium">Ban Reason</th>
              <th className="p-4 font-medium">Banned Date</th>
              <th className="p-4 font-medium text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/50 text-sm">
            {bannedUsers.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-gray-500">
                  Không có tài khoản nào đang bị khóa.
                </td>
              </tr>
            ) : (
              bannedUsers.map((user) => (
                <tr
                  key={user.id}
                  className="hover:bg-gray-800/30 transition-colors group cursor-pointer"
                  onClick={() => handleViewProfile(user)}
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
                        <p className="font-medium text-gray-200 text-base group-hover:text-purple-400 transition-colors">
                          {user.name}
                        </p>
                        <p className="text-xs text-gray-500">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-center align-middle">
                    {user.role === 'AUDIENCE' ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        <User size={12} /> AUDIENCE
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium bg-purple-500/10 text-purple-400 border border-purple-500/20">
                        <Building2 size={12} /> ORGANIZER
                      </span>
                    )}
                  </td>
                  <td className="p-4 align-middle">
                    <div className="flex items-center gap-2">
                      <ShieldAlert
                        size={14}
                        className="text-red-500 shrink-0"
                      />
                      <span className="text-gray-300 font-medium">
                        {user.reason}
                      </span>
                    </div>
                  </td>
                  <td className="p-4 text-gray-400 text-xs align-middle">
                    {user.bannedDate}
                  </td>
                  <td
                    className="p-4 text-center align-middle"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => handleUnban(user.id, user.name)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 hover:bg-emerald-500 hover:text-white transition-all shadow-sm"
                    >
                      <Unlock size={14} />
                      Unban
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Tái sử dụng AudienceSlideOver */}
      <AudienceSlideOver
        isOpen={isSlideOverOpen}
        onClose={() => setSlideOverOpen(false)}
        // Force type casting for simulation since BannedUser contains all required fields
        audience={selectedAudience as any}
        onBan={() => {}} // Not needed here since they are already banned
      />
    </div>
  );
}
