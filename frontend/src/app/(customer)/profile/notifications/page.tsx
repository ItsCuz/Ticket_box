'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bell, Loader2, Check } from 'lucide-react';
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  NotificationItem,
} from '@/lib/api/notifications';

export default function NotificationsPage() {
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchNotifications = async (p: number) => {
    setLoading(true);
    try {
      const data = await getNotifications(p, 20);
      if (data) {
        setNotifications(data.items || []);
        setTotalPages(data.meta?.totalPages || 1);
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchNotifications(page);
  }, [page]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
      );
    } catch {
      // Ignore
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // Ignore
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl min-h-[60vh]">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <Bell className="w-8 h-8 text-pink-500" />
          Thông báo của bạn
        </h1>
        <button
          onClick={handleMarkAllAsRead}
          className="flex items-center gap-2 px-4 py-2 bg-[#2A254D] hover:bg-[#3B3566] text-white rounded-lg transition-colors text-sm font-medium"
        >
          <Check className="w-4 h-4" />
          Đánh dấu tất cả đã đọc
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-pink-500 animate-spin" />
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-[#1A1633] rounded-2xl p-12 text-center border border-[#2A254D]">
          <Bell className="w-16 h-16 text-[#A1A1AA] mx-auto mb-4 opacity-50" />
          <h3 className="text-xl font-bold text-white mb-2">
            Chưa có thông báo nào
          </h3>
          <p className="text-[#A1A1AA]">
            Khi có cập nhật về vé hoặc tài khoản, chúng tôi sẽ thông báo cho bạn
            tại đây.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((notif, index) => (
            <motion.div
              key={notif.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => {
                if (!notif.is_read) handleMarkAsRead(notif.id);
              }}
              className={`p-6 rounded-2xl border transition-all cursor-pointer group ${
                notif.is_read
                  ? 'bg-[#1A1633]/50 border-[#2A254D]/50 text-[#A1A1AA]'
                  : 'bg-[#1A1633] border-pink-500/30 text-white shadow-[0_0_15px_rgba(236,72,153,0.1)]'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <h3
                    className={`text-lg font-semibold mb-2 flex items-center gap-2 ${notif.is_read ? 'text-[#A1A1AA]' : 'text-white'}`}
                  >
                    {notif.subject}
                    {!notif.is_read && (
                      <span className="w-2.5 h-2.5 rounded-full bg-pink-500 flex-shrink-0" />
                    )}
                  </h3>
                  <div
                    className={`text-sm leading-relaxed ${notif.is_read ? 'text-[#807D94]' : 'text-[#E4E4E7]'}`}
                  >
                    {String(
                      (notif.payload as Record<string, unknown>)?.message ||
                        'Không có nội dung',
                    )}
                  </div>
                  <div className="mt-4 text-xs text-[#6B7280] font-medium">
                    {new Date(notif.created_at).toLocaleString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 rounded-lg bg-[#1A1633] text-white disabled:opacity-50"
              >
                Trước
              </button>
              <span className="px-4 py-2 text-[#A1A1AA]">
                Trang {page} / {totalPages}
              </span>
              <button
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-2 rounded-lg bg-[#1A1633] text-white disabled:opacity-50"
              >
                Sau
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
