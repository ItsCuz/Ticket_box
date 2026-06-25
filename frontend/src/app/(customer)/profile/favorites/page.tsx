'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Heart, Loader2 } from 'lucide-react';
import { axiosInstance } from '@/lib/axios';
import { EventCard } from '@/components/features/events/event-card';
import { EventData } from '@/components/features/search/event-list-item';

export default function FavoritesPage() {
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState<EventData[]>([]);

  useEffect(() => {
    const fetchFavorites = async () => {
      try {
        const res = await axiosInstance.get('/customer/favorites');
        if (res.data?.success) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const formattedData: EventData[] = res.data.data.map((c: any) => ({
            id: c.id,
            title: c.title,
            date: new Date(c.starts_at).toLocaleDateString('vi-VN'),
            location: c.venue_name || 'Đang cập nhật',
            minPrice: c.min_price || 0,
            imageUrl:
              c.thumbnail_url ||
              'https://images.unsplash.com/photo-1540039155732-6761b336203c?auto=format&fit=crop&q=80',
            status:
              c.status === 'PUBLISHED'
                ? 'Đang mở bán'
                : c.status === 'DRAFT'
                  ? 'Sắp mở bán'
                  : 'Hết vé',
            category: c.category || 'Concert',
          }));
          setFavorites(formattedData);
        }
      } catch (error) {
        console.error('Failed to fetch favorites', error);
      } finally {
        setLoading(false);
      }
    };
    fetchFavorites();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="max-w-7xl mx-auto"
    >
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <Heart className="w-8 h-8 text-[#DB2777]" />
          Sự kiện yêu thích
        </h1>
        <p className="text-[#A1A1AA] mt-2">
          Danh sách các sự kiện mà bạn đã quan tâm và lưu lại.
        </p>
      </div>

      <div className="bg-[#1C1836]/50 border border-[#2A254D] rounded-xl p-6 md:p-8 backdrop-blur-sm min-h-[400px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 text-[#A1A1AA]">
            <Loader2 className="w-8 h-8 animate-spin mb-4 text-[#7C3AED]" />
            <p>Đang tải danh sách yêu thích...</p>
          </div>
        ) : favorites.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {favorites.map((event) => (
              <div key={event.id} className="h-[400px]">
                <EventCard
                  event={event}
                  onFavoriteToggle={(newStatus) => {
                    if (!newStatus) {
                      setFavorites((prev) =>
                        prev.filter((e) => e.id !== event.id),
                      );
                    }
                  }}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-64 text-[#A1A1AA]">
            <Heart className="w-16 h-16 mb-4 text-[#2A254D]" />
            <p className="text-lg">Bạn chưa có sự kiện yêu thích nào</p>
            <p className="text-sm mt-2">
              Hãy khám phá các sự kiện và thả tim để lưu lại nhé!
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
