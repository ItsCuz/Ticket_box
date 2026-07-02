import { useCallback, useEffect, useState } from 'react';
import checkinService from '../services/checkin'; 
import databaseService from '../services/database';
import apiService from '../services/api';
import { useCheckinStore } from '../store/store';

interface CheckInHookResult {
  checkIn: (ticketCode: string, mode: 'online' | 'offline') => Promise<any>;
  isProcessing: boolean;
  lastResult: any | null;
  error: string | null;
}

export const useCheckIn = (): CheckInHookResult => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastResult, setLastResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { isOnlineMode } = useCheckinStore();

  const checkIn = useCallback(
    async (ticketCode: string, mode: 'online' | 'offline' = 'offline') => {
      setIsProcessing(true);
      setError(null);

      try {
        const timestamp = new Date().toISOString();
        const concertId = await apiService.getStoredConcertId();
        const deviceId = await apiService.getStoredDeviceId();

        // 🟢 LOG DEBUG TẦNG CAO: Kiểm tra cấu hình bộ nhớ của thiết bị
        console.log('📡 [HOOK DEBUG] Đang quét chế độ:', mode);
        console.log('📡 [HOOK DEBUG] Concert ID trong SecureStore:', concertId);
        console.log('📡 [HOOK DEBUG] Device ID trong SecureStore:', deviceId);

        if (!concertId || !deviceId) {
          return {
            status: 'ERROR',
            message: `Thiếu cấu hình thiết bị (Concert: ${concertId}, Device: ${deviceId})`
          };
        }

        let result;

        if (mode === 'online') {
          result = await checkinService.onlineCheckIn(ticketCode);
        } else {
          // Chạy chính xác vào hàm Offline khi màn hình yêu cầu
          result = await checkinService.offlineCheckIn({
            ticketCode,
            deviceId,
            scannedAt: timestamp,
            concertId,
          });
        }

        setLastResult(result);
        return result;
      } catch (err: any) {
        console.error('💥 Lỗi crash tại Hook useCheckIn:', err);
        const errorMsg = err?.message || 'Check-in failed';
        setError(errorMsg);
        return { status: 'ERROR', message: errorMsg };
      } finally {
        setIsProcessing(false);
      }
    },
    [isOnlineMode]
  );

  return {
    checkIn,
    isProcessing,
    lastResult,
    error,
  };
};

// --- GIỮ NGUYÊN CÁC HOOK KHÁC DO ĐÃ CHUẨN CẤU TRÚC ---
export const usePreload = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const { currentConcertId, setIsPreloading } = useCheckinStore();

  const preload = useCallback(async () => {
    if (!currentConcertId) {
      setError('No concert selected');
      return false;
    }
    setIsLoading(true);
    setIsPreloading(true);
    setError(null);
    setProgress(0);
    try {
      setProgress(20);
      await checkinService.calibrateTimeOffset();
      setProgress(50);
      const success = await checkinService.preloadTickets(currentConcertId);
      if (success) {
        setProgress(100);
        return true;
      } else {
        throw new Error('Failed to preload tickets');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preload failed');
      return false;
    } finally {
      setIsLoading(false);
      setIsPreloading(false);
    }
  }, [currentConcertId, setIsPreloading]);

  return { preload, isLoading, progress, error };
};

export const useSync = () => {
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStats, setSyncStats] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const { setIsSyncing: setStoreIsSyncing, setLastSyncTime } = useCheckinStore();

  const sync = useCallback(async () => {
    setIsSyncing(true);
    setStoreIsSyncing(true);
    setError(null);
    try {
      const stats = await checkinService.syncCheckInLogs();
      setSyncStats(stats);
      setLastSyncTime(Date.now());
      return stats;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed');
      throw err;
    } finally {
      setIsSyncing(false);
      setStoreIsSyncing(false);
    }
  }, [setStoreIsSyncing, setLastSyncTime]);

  return { sync, isSyncing, syncStats, error };
};

export const useCheckInStats = () => {
  // Thay đổi 'setStats' thành 'setLocalStats' để khớp với phần xử lý API phía dưới
  const [stats, setLocalStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { currentConcertId, setStats: setStoreStats } = useCheckinStore();

  const refresh = useCallback(async () => {
    if (!currentConcertId) {
      setLocalStats(null);
      return;
    }
    setIsLoading(true);
    try {
      const data = await checkinService.getCheckInStats(currentConcertId);
      
      // Tính toán tỷ lệ phần trăm chuẩn dạng số/chuỗi hiển thị
      const checkInRate = data.total > 0 ? parseFloat(((data.checkedIn / data.total) * 100).toFixed(1)) : 0;
      
      const updatedStats = { ...data, checkInRate };
      
      setLocalStats(updatedStats);     // 🔴 Đã tìm thấy tên hàm 'setLocalStats' hợp lệ
      setStoreStats(updatedStats);    // Đồng bộ trạng thái lên Zustand Store
    } catch (error) {
      console.error('Error fetching stats:', error);
      setLocalStats(null);
    } finally {
      setIsLoading(false);
    }
  }, [currentConcertId, setStoreStats]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { stats, isLoading, refresh };
};