'use client';

import React, { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';
import { axiosInstance } from '@/lib/axios';
import { useAuthStore } from '@/stores/auth.store';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

interface FavoriteButtonProps {
  concertId: string;
  initialFavorited?: boolean;
  className?: string;
  onToggle?: (newStatus: boolean) => void;
}

export function FavoriteButton({
  concertId,
  initialFavorited,
  className,
  onToggle,
}: FavoriteButtonProps) {
  const [isFavorited, setIsFavorited] = useState(initialFavorited || false);
  const [isLoading, setIsLoading] = useState(false);
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    // If not provided initial state and user is authenticated, check status
    if (isAuthenticated && typeof initialFavorited === 'undefined') {
      const checkStatus = async () => {
        try {
          const res = await axiosInstance.get(
            `/customer/favorites/check/${concertId}`,
          );
          if (res.data?.success) {
            setIsFavorited(res.data.data.favorited);
          }
        } catch {
          // Ignore
        }
      };
      checkStatus();
    } else if (typeof initialFavorited !== 'undefined') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsFavorited(initialFavorited);
    }
  }, [concertId, isAuthenticated, initialFavorited]);

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      toast.error('Vui lòng đăng nhập để thêm vào danh sách yêu thích!');
      setTimeout(() => {
        router.push('/login');
      }, 1000);
      return;
    }

    if (isLoading) return;

    setIsLoading(true);
    // Optimistic UI update
    const previousState = isFavorited;
    setIsFavorited(!previousState);

    try {
      const res = await axiosInstance.post(`/customer/favorites/${concertId}`);
      if (res.data?.success) {
        const newStatus = res.data.data.favorited;
        setIsFavorited(newStatus);

        if (newStatus) {
          toast.success('Đã thêm vào danh sách yêu thích');
        } else {
          toast.info('Đã xóa khỏi danh sách yêu thích');
        }

        if (onToggle) onToggle(newStatus);
      } else {
        // Revert on failure
        setIsFavorited(previousState);
        toast.error('Không thể cập nhật danh sách yêu thích');
      }
    } catch {
      // Revert on failure
      setIsFavorited(previousState);
      toast.error('Có lỗi xảy ra, vui lòng thử lại sau');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.button
      whileTap={{ scale: 0.8 }}
      onClick={handleToggle}
      disabled={isLoading}
      className={cn(
        'p-2 rounded-full backdrop-blur-md bg-black/30 hover:bg-black/50 transition-colors border border-white/10 flex items-center justify-center',
        isFavorited ? 'text-[#DB2777]' : 'text-white',
        className,
      )}
    >
      <Heart
        className={cn(
          'w-5 h-5 transition-all duration-300',
          isFavorited ? 'fill-current scale-110' : '',
        )}
      />
    </motion.button>
  );
}
