'use client';

import React, { useEffect, useRef } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';

interface CustomJwtPayload {
  sub?: string;
  id?: string;
  email: string;
  roles?: string[];
  role?: string;
  permissions?: string[];
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setAuth, clearAuth, setInitializing } = useAuthStore();
  const hasInitialized = useRef(false);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    const initializeAuth = async () => {
      try {
        // Attempt to silently refresh token using the HttpOnly cookie
        const response = await axios.post(
          `${API_URL}/auth/refresh`,
          {},
          { withCredentials: true },
        );

        // Ensure data exists before mapping
        if (response.data && response.data.data) {
          const { access_token } = response.data.data;

          let mappedUser = null;
          try {
            const user = jwtDecode<CustomJwtPayload>(access_token);

            mappedUser = {
              sub: user.sub || user.id || '',
              email: user.email,
              roles: user.roles || (user.role ? [user.role] : []),
              permissions: user.permissions || [],
            };
          } catch (e) {
            console.error('Failed to parse JWT payload', e);
          }

          if (mappedUser) {
            setAuth(access_token, mappedUser);
          } else {
            clearAuth();
          }
        } else {
          clearAuth();
        }
      } catch {
        // If refresh fails (e.g. no cookie), that's fine, user is just not logged in
        clearAuth();
      } finally {
        setInitializing(false);
      }
    };

    initializeAuth();
  }, [setAuth, clearAuth, setInitializing]);

  return <>{children}</>;
}
