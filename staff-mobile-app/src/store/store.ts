import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import * as SecureStore from 'expo-secure-store';

// --- Interfaces ---
interface User {
  id: string;
  email: string;
  name: string;
  concert_id: string;
  role: string;
}

interface CheckinStats {
  total: number;
  checkedIn: number;
  pending: number;
  checkInRate: string | number;
}

interface AuthStore {
  // State
  user: User | null;
  isAuthenticated: boolean;
  accessToken: string | null;
  deviceId: string | null;
  timeOffset: number;
  isLoading: boolean;
  error: string | null;

  // Actions
  setUser: (user: User) => void;
  setAuth: (token: string, deviceId: string) => void;
  setAccessToken: (token: string) => void;
  setDeviceId: (id: string) => void;
  setTimeOffset: (offset: number) => void;
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  logout: () => void;
  reset: () => void;
}

interface CheckinStore {
  currentConcertId: string | null;
  isOnlineMode: boolean;
  stats: CheckinStats | null;
  isPreloading: boolean;
  isSyncing: boolean;
  lastSyncTime: number | null;
  pendingCheckIns: number;

  setCurrentConcert: (concertId: string) => void;
  setOnlineMode: (online: boolean) => void;
  setStats: (stats: CheckinStats) => void;
  setIsPreloading: (loading: boolean) => void;
  setIsSyncing: (syncing: boolean) => void;
  setLastSyncTime: (time: number) => void;
  setPendingCheckIns: (count: number) => void;
  reset: () => void;
}

// --- Custom Storage Engine using Expo SecureStore ---
const secureCustomStorage = {
  getItem: async (name: string): Promise<string | null> => {
    return await SecureStore.getItemAsync(name);
  },
  setItem: async (name: string, value: string): Promise<void> => {
    await SecureStore.setItemAsync(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    await SecureStore.deleteItemAsync(name);
  },
};

// --- Stores Implementation ---

// 🟢 Auth Store (Gộp phiên bản bảo mật và đầy đủ tính năng)
export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      accessToken: null,
      deviceId: null,
      timeOffset: 0,
      isLoading: false,
      error: null,

      setUser: (user) =>
        set({
          user,
          isAuthenticated: true,
        }),

      setAuth: (token, deviceId) =>
        set({
          isAuthenticated: true,
          accessToken: token,
          deviceId,
        }),

      setAccessToken: (token) =>
        set({
          accessToken: token,
        }),

      setDeviceId: (id) =>
        set({
          deviceId: id,
        }),

      setTimeOffset: (offset) =>
        set({
          timeOffset: offset,
        }),

      setIsLoading: (loading) =>
        set({
          isLoading: loading,
        }),

      setError: (error) =>
        set({
          error,
        }),

      logout: () =>
        set({
          user: null,
          isAuthenticated: false,
          accessToken: null,
          deviceId: null,
          error: null,
        }),

      reset: () =>
        set({
          user: null,
          isAuthenticated: false,
          accessToken: null,
          deviceId: null,
          timeOffset: 0,
          isLoading: false,
          error: null,
        }),
    }),
    {
      name: 'auth-store',
      storage: createJSONStorage(() => secureCustomStorage), // 🟢 Ép sử dụng SecureStore Engine mới bảo mật hơn
      // 🟢 Chỉ lưu các trường quan trọng để tránh vượt quá giới hạn 2KB của SecureStore trên iOS
      partialize: (state) => ({
        accessToken: state.accessToken,
        deviceId: state.deviceId,
        isAuthenticated: state.isAuthenticated,
        user: state.user, // Nếu object user quá lớn, hãy cân nhắc bỏ trường này khỏi partialize
        timeOffset: state.timeOffset,
      }),
    }
  )
);

// 🟢 Checkin Store
export const useCheckinStore = create<CheckinStore>()((set) => ({
  currentConcertId: null,
  isOnlineMode: true,
  stats: null,
  isPreloading: false,
  isSyncing: false,
  lastSyncTime: null,
  pendingCheckIns: 0,

  setCurrentConcert: (concertId) =>
    set({
      currentConcertId: concertId,
    }),

  setOnlineMode: (online) =>
    set({
      isOnlineMode: online,
    }),

  setStats: (stats) =>
    set({
      stats,
    }),

  setIsPreloading: (loading) =>
    set({
      isPreloading: loading,
    }),

  setIsSyncing: (syncing) =>
    set({
      isSyncing: syncing,
    }),

  setLastSyncTime: (time) =>
    set({
      lastSyncTime: time,
    }),

  setPendingCheckIns: (count) =>
    set({
      pendingCheckIns: count,
    }),

  reset: () =>
    set({
      currentConcertId: null,
      isOnlineMode: true,
      stats: null,
      isPreloading: false,
      isSyncing: false,
      lastSyncTime: null,
      pendingCheckIns: 0,
    }),
}));