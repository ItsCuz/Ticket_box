import { create } from 'zustand';

export interface UserPayload {
  sub: string;
  email: string;
  full_name?: string;
  avatar_url?: string | null;
  role?: string;
  roles: string[];
  permissions: string[];
}

interface AuthState {
  accessToken: string | null;
  user: UserPayload | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  setAuth: (token: string, userPayload: UserPayload) => void;
  clearAuth: () => void;
  setInitializing: (isInit: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  isAuthenticated: false,
  isInitializing: true,
  setAuth: (token, userPayload) =>
    set({
      accessToken: token,
      user: userPayload,
      isAuthenticated: true,
    }),
  clearAuth: () =>
    set({
      accessToken: null,
      user: null,
      isAuthenticated: false,
    }),
  setInitializing: (isInit) =>
    set({
      isInitializing: isInit,
    }),
}));
