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

        if (!concertId || !deviceId) {
          throw new Error('Concert ID or Device ID not found');
        }

        let result;

        if (mode === 'online' && isOnlineMode) {
          // Online check-in
          result = await checkinService.onlineCheckIn(ticketCode);
        } else {
          // Offline check-in
          result = await checkinService.offlineCheckIn({
            ticketCode,
            deviceId,
            scannedAt: timestamp,
            concertId,
          });
        }

        setLastResult(result);
        return result;
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Check-in failed';
        setError(errorMsg);
        throw err;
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

interface PreloadHookResult {
  preload: () => Promise<boolean>;
  isLoading: boolean;
  progress: number;
  error: string | null;
}

export const usePreload = (): PreloadHookResult => {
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
      // Step 1: Calibrate time offset
      setProgress(20);
      await checkinService.calibrateTimeOffset();

      // Step 2: Download and cache tickets
      setProgress(50);
      const success = await checkinService.preloadTickets(currentConcertId);

      if (success) {
        setProgress(100);
        return true;
      } else {
        throw new Error('Failed to preload tickets');
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Preload failed';
      setError(errorMsg);
      return false;
    } finally {
      setIsLoading(false);
      setIsPreloading(false);
    }
  }, [currentConcertId, setIsPreloading]);

  return {
    preload,
    isLoading,
    progress,
    error,
  };
};

interface SyncHookResult {
  sync: () => Promise<any>;
  isSyncing: boolean;
  lastSyncTime: number | null;
  syncStats: { success: number; failed: number; total: number } | null;
  error: string | null;
}

export const useSync = (): SyncHookResult => {
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStats, setSyncStats] = useState<{ success: number; failed: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { setIsSyncing: setStoreIsSyncing, setLastSyncTime } = useCheckinStore();
  const { lastSyncTime } = useCheckinStore();

  const sync = useCallback(async () => {
    if (isSyncing) {
      console.warn('Sync already in progress');
      return null;
    }

    setIsSyncing(true);
    setStoreIsSyncing(true);
    setError(null);

    try {
      const stats = await checkinService.syncCheckInLogs();
      setSyncStats(stats);
      setLastSyncTime(Date.now());
      return stats;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Sync failed';
      setError(errorMsg);
      throw err;
    } finally {
      setIsSyncing(false);
      setStoreIsSyncing(false);
    }
  }, [isSyncing, setStoreIsSyncing, setLastSyncTime]);

  return {
    sync,
    isSyncing,
    lastSyncTime,
    syncStats,
    error,
  };
};

interface StatsHookResult {
  stats: any | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
}

export const useCheckInStats = (): StatsHookResult => {
  const [stats, setStats] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { currentConcertId } = useCheckinStore();

  const refresh = useCallback(async () => {
    if (!currentConcertId) {
      setStats(null);
      return;
    }

    setIsLoading(true);

    try {
      const data = await checkinService.getCheckInStats(currentConcertId);
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
      setStats(null);
    } finally {
      setIsLoading(false);
    }
  }, [currentConcertId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    stats,
    isLoading,
    refresh,
  };
};
