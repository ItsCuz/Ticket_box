import axios from 'axios';
import { useAuthStore } from '@/stores/auth.store';
import { jwtDecode } from 'jwt-decode';

// Assuming the API base URL is provided via environment variables
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';

// Giải pháp tối ưu: Import trực tiếp adapter qua require tĩnh để không bị lỗi module mapping của Axios v1
/* eslint-disable @typescript-eslint/no-require-imports */
const httpAdapter =
  typeof window === 'undefined'
    ? require('axios/unsafe/adapters/http.js').default
    : null;
const xhrAdapter =
  typeof window !== 'undefined'
    ? require('axios/unsafe/adapters/xhr.js').default
    : null;
/* eslint-enable @typescript-eslint/no-require-imports */

const axiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  // Chọn chính xác adapter cho từng môi trường, không bọc hàm, không lo vòng lặp vô hạn
  adapter: typeof window === 'undefined' ? httpAdapter : xhrAdapter,
});

export { axiosInstance };

interface CustomJwtPayload {
  sub?: string;
  id?: string;
  email: string;
  roles?: string[];
  role?: string;
  permissions?: string[];
}

let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

function onRefreshed(token: string) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

function addRefreshSubscriber(cb: (token: string) => void) {
  refreshSubscribers.push(cb);
}

export const refreshTokenCall = async () => {
  if (isRefreshing) {
    return new Promise<string>((resolve) => {
      addRefreshSubscriber((token) => {
        resolve(token);
      });
    });
  }

  isRefreshing = true;

  try {
    const response = await axios.post(
      `${API_URL}/auth/refresh`,
      {},
      { withCredentials: true },
    );

    if (response.data && response.data.data) {
      const { access_token } = response.data.data;

      let mappedUser = null;
      try {
        // Fetch full user profile to ensure we have avatar_url, full_name, etc.
        const meResponse = await axios.get(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${access_token}` },
          withCredentials: true,
        });

        if (meResponse.data && meResponse.data.data) {
          const data = meResponse.data.data;
          mappedUser = {
            sub: data.id || data.sub || '',
            email: data.email,
            full_name: data.full_name,
            avatar_url: data.avatar_url,
            roles: data.roles || (data.role ? [data.role] : []),
            permissions: data.permissions || [],
          };
        }
      } catch (e) {
        console.error('Failed to fetch profile', e);
      }

      if (!mappedUser) {
        try {
          // Fallback to decode if /auth/me fails somehow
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
      }

      if (mappedUser) {
        useAuthStore.getState().setAuth(access_token, mappedUser);
        onRefreshed(access_token);
        isRefreshing = false;
        return access_token;
      }
    }

    throw new Error('Invalid refresh response');
  } catch (error: unknown) {
    const err = error as { response?: { data?: unknown } };
    console.log('refreshTokenCall error data:', err.response?.data);
    useAuthStore.getState().clearAuth();
    refreshSubscribers = []; // Clear subscribers on failure
    isRefreshing = false;
    throw error;
  }
};

// Add access token to headers
axiosInstance.interceptors.request.use(
  (config) => {
    const accessToken = useAuthStore.getState().accessToken;
    if (accessToken && config.headers) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor for silent refresh
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Do not retry if the original request was to login or refresh endpoints
    if (
      !originalRequest ||
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/refresh')
    ) {
      return Promise.reject(error);
    }

    // If error is 401 and we haven't retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Use the centralized refresh token call
        const access_token = await refreshTokenCall();

        // Update the original request with the new token
        originalRequest.headers.Authorization = `Bearer ${access_token}`;

        // Retry the original request
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        if (typeof window !== 'undefined') {
          const path = window.location.pathname;
          if (path.startsWith('/admin') && path !== '/admin/login') {
            window.location.href = '/admin/login';
          } else if (
            path.startsWith('/organizer') &&
            path !== '/organizer/login'
          ) {
            window.location.href = '/organizer/login';
          } else if (path.startsWith('/staff') && path !== '/staff/login') {
            window.location.href = '/staff/login';
          } else if (
            path !== '/login' &&
            !path.startsWith('/admin') &&
            !path.startsWith('/organizer') &&
            !path.startsWith('/staff')
          ) {
            window.location.href = '/login';
          }
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);
