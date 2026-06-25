'use client';

import React, { useState, useEffect } from 'react';
import { Bell, Check, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  NotificationItem,
} from '@/lib/api/notifications';

export function NotificationDropdown() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const fetchSummary = async () => {
    try {
      const count = await getUnreadCount();
      setUnreadCount(count || 0);
    } catch {
      // ignore
    }
  };

  const loadDropdownData = async () => {
    setLoading(true);
    try {
      const data = await getNotifications(1, 5); // top 5
      if (data && data.items) {
        setNotifications(data.items);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchSummary();
    const interval = setInterval(fetchSummary, 60000); // Check every minute
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadDropdownData();
    }
  }, [open]);

  const handleNotificationClick = async (notif: NotificationItem) => {
    if (!notif.is_read) {
      await markAsRead(notif.id);
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
    setOpen(false);
    // Navigate based on type, for now just go to all notifications or specific page
    // Example: router.push('/profile/notifications');
  };

  const handleMarkAllRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await markAllAsRead();
    setUnreadCount(0);
    loadDropdownData();
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger className="relative hover:bg-[#2A254D] hover:text-white rounded-full h-10 w-10 flex items-center justify-center outline-none">
        <Bell className="w-5 h-5 text-[#A1A1AA]" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-pink-600 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        className="w-80 p-0 bg-[#0C0A20] border-[#2A254D] text-white overflow-hidden shadow-2xl"
        align="end"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#2A254D]">
          <h3 className="font-semibold text-sm">Thông báo</h3>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="text-xs text-pink-500 hover:text-pink-400 flex items-center gap-1 transition-colors"
            >
              <Check className="w-3 h-3" />
              Đánh dấu đã đọc
            </button>
          )}
        </div>

        <div className="max-h-[300px] overflow-y-auto">
          {loading ? (
            <div className="flex justify-center p-6">
              <Loader2 className="w-5 h-5 animate-spin text-[#A1A1AA]" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-6 text-center text-sm text-[#A1A1AA]">
              Không có thông báo nào
            </div>
          ) : (
            notifications.map((notif) => (
              <DropdownMenuItem
                key={notif.id}
                onSelect={(e) => {
                  e.preventDefault();
                  handleNotificationClick(notif);
                }}
                className={`flex flex-col items-start px-4 py-3 cursor-pointer transition-colors focus:bg-[#2A254D] ${notif.is_read ? 'opacity-60' : 'bg-[#1A1633]/50'}`}
              >
                <div className="flex items-start justify-between w-full">
                  <span className="font-medium text-sm line-clamp-1 flex-1">
                    {notif.subject}
                  </span>
                  {!notif.is_read && (
                    <span className="w-2 h-2 rounded-full bg-pink-500 mt-1 ml-2 flex-shrink-0" />
                  )}
                </div>
                <span className="text-xs text-[#A1A1AA] mt-1">
                  {new Date(notif.created_at).toLocaleString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  })}
                </span>
              </DropdownMenuItem>
            ))
          )}
        </div>

        <DropdownMenuSeparator className="bg-[#2A254D] m-0" />
        <div
          className="p-2 bg-[#1A1633] text-center cursor-pointer hover:bg-[#2A254D] transition-colors"
          onClick={() => {
            setOpen(false);
            router.push('/profile/notifications');
          }}
        >
          <span className="text-sm font-medium text-pink-500">Xem tất cả</span>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
