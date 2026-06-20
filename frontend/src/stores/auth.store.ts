import { create } from 'zustand';

export interface UserPayload {
  sub: string;
  email: string;
  roles: string[];
  permissions: string[];
}

interface AuthState {
  accessToken: string | null;
  user: UserPayload | null;
  isAuthenticated: boolean;
  setAuth: (token: string, userPayload: UserPayload) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  isAuthenticated: false,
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
}));
