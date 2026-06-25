'use client';

import React, { useEffect, useRef } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import { refreshTokenCall } from '@/lib/axios';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { clearAuth, setInitializing } = useAuthStore();
  const hasInitialized = useRef(false);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    const initializeAuth = async () => {
      try {
        // Attempt to silently refresh token using the centralized call
        await refreshTokenCall();
      } catch {
        // If refresh fails (e.g. no cookie), that's fine, user is just not logged in
        clearAuth();
      } finally {
        setInitializing(false);
      }
    };

    initializeAuth();
  }, [clearAuth, setInitializing]);

  return <>{children}</>;
}
