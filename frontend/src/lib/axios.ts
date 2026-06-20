import axios from 'axios';
import { useAuthStore } from '@/stores/auth.store';

// Assuming the API base URL is provided via environment variables
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';

export const axiosInstance = axios.create({
  baseURL: API_URL,
  withCredentials: true, // Crucial for sending HttpOnly cookies (refresh_token)
});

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

    // If error is 401 and we haven't retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Attempt to refresh token using the HttpOnly cookie
        const response = await axios.post(
          `${API_URL}/auth/refresh`,
          {},
          { withCredentials: true },
        );

        const { accessToken, user } = response.data; // Assuming the API returns these

        // Update the Zustand store
        useAuthStore.getState().setAuth(accessToken, user);

        // Update the original request with the new token
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;

        // Retry the original request
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        // If refresh fails, clear auth state and redirect to login
        useAuthStore.getState().clearAuth();
        // Since we don't have the router here, we might just reload or let the protected routes handle it
        if (typeof window !== 'undefined') {
          window.location.href = '/'; // Or a specific login route
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);
