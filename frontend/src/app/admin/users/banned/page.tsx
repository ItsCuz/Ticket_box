/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useState, useEffect } from 'react';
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
import {
  getBannedUsers,
  unbanUser,
  BannedUserItem,
} from '@/lib/api/admin/users';

export default function BannedUsersPage() {
  const router = useRouter();
  const [bannedUsers, setBannedUsers] = useState<BannedUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string | undefined>(undefined);

  // State for Audience Slide-over
  const [selectedAudience, setSelectedAudience] =
    useState<BannedUserItem | null>(null);
  const [isSlideOverOpen, setSlideOverOpen] = useState(false);

  const fetchBannedUsers = React.useCallback(async () => {
    try {
      const res = await getBannedUsers(search, roleFilter);
      setBannedUsers(res.data.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load banned users');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchBannedUsers();
  }, [fetchBannedUsers]);

  const handleUnban = async (id: string, name: string) => {
    const confirm = window.confirm(
      `Bạn có chắc chắn muốn gỡ lệnh cấm (Unban) cho tài khoản ${name}?`,
    );
    if (confirm) {
      try {
        await unbanUser(id);
        toast.success(`Tài khoản ${name} đã được gỡ phạt thành công!`);
        if (selectedAudience?.id === id) {
          setSlideOverOpen(false);
        }
        fetchBannedUsers();
      } catch (err) {
        console.error(err);
        toast.error('Có lỗi xảy ra khi gỡ cấm tài khoản.');
      }
    }
  };

  const handleViewProfile = (user: BannedUserItem) => {
    if (user.role === 'CUSTOMER') {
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
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 w-64 bg-[#121212] border border-gray-800 rounded-md text-sm text-gray-300 focus:outline-none focus:border-purple-500"
            />
          </div>
          <button
            onClick={() =>
              setRoleFilter(
                roleFilter === 'ORGANIZER' ? undefined : 'ORGANIZER',
              )
            }
            className={`flex items-center gap-2 px-3 py-2 border rounded-md text-sm font-medium transition-colors ${
              roleFilter === 'ORGANIZER'
                ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                : 'bg-[#121212] border-gray-800 text-gray-300 hover:text-white hover:border-gray-700'
            }`}
          >
            <Filter size={16} />
            {roleFilter === 'ORGANIZER' ? 'Organizer Only' : 'Filter Organizer'}
          </button>
        </div>
      </div>

      <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        {loading ? (
          <div className="p-8 text-center text-gray-400">
            Loading banned users...
          </div>
        ) : (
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
                      {user.role === 'CUSTOMER' ? (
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
                        <span className="text-gray-300 font-medium truncate w-64 block">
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
        )}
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
