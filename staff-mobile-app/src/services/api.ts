import axios, { AxiosInstance } from 'axios';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

interface LoginRequest {
  email: string;
  password: string;
  device_id: string;
  device_name?: string;
}

interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user: {
    id: string;
    email: string;
    name: string;
    concert_id: string;
    role: string;
  };
}

interface PreloadResponse {
  concert_id: string;
  total_tickets: number;
  tickets: Array<{
    ticket_code: string;
    seat_code?: string;
    ticket_type?: string;
  }>;
}

interface SyncRequest {
  sync_batch_id: string;
  device_id: string;
  records: Array<{
    ticket_code: string; // Khớp tên trường ticket_code đại diện QR text
    scanned_at: string;
    device_id: string;
  }>;
}

interface SyncResponse {
  sync_batch_id: string;
  processed: number;
  results: Array<{
    qr_token_hash: string;
    result: 'ACCEPTED' | 'DUPLICATE' | 'INVALID' | 'ERROR';
    error?: string;
  }>;
}

interface TimeOffsetResponse {
  server_time: number;
  device_time: number;
  time_offset: number;
}

class ApiService {
  private apiClient: AxiosInstance;
  private baseURL: string;

  constructor() {
    const extras = Constants.expoConfig?.extra || {};
    this.baseURL = process.env.EXPO_PUBLIC_API_URL || Constants.expoConfig?.extra?.apiUrl || 'http://localhost:3000/api/v1';

    this.apiClient = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.apiClient.interceptors.request.use(
      async (config) => {
        try {
          const token = await SecureStore.getItemAsync('access_token');
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        } catch (error) {
          console.error('Error retrieving token:', error);
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for token refresh
    this.apiClient.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && 
          !originalRequest._retry && 
          !originalRequest.url?.includes('/auth/login')) {
          originalRequest._retry = true;

          try {
            const refreshToken = await SecureStore.getItemAsync('refresh_token');
            if (!refreshToken) {
              throw new Error('No refresh token available');
            }

            const response = await axios.post(
              `${this.baseURL}/auth/refresh`,
              { refresh_token: refreshToken }
            );

            const { access_token, refresh_token } = response.data;
            await SecureStore.setItemAsync('access_token', access_token);
            await SecureStore.setItemAsync('refresh_token', refresh_token);

            originalRequest.headers.Authorization = `Bearer ${access_token}`;
            return this.apiClient(originalRequest);
          } catch (refreshError) {
            // Refresh failed, user needs to login again
            await this.logout();
            return Promise.reject(refreshError);
          }
        }

        return Promise.reject(error);
      }
    );
  }

  // ======================== AUTHENTICATION ========================
  async login(email: string, password: string, deviceId: string): Promise<LoginResponse> {
    try {
      const response = await this.apiClient.post<{ success: boolean; data: LoginResponse }>(
        '/auth/login', 
        { email, password },
        {
          headers: { 'Device-ID': deviceId }
        }
      );

      const { access_token, refresh_token, user } = response.data.data;

      // 🟢 BẢO VỆ SECURE STORE: Ép kiểu sang String và chống null/undefined để không bị crash
      if (access_token) await SecureStore.setItemAsync('access_token', String(access_token));
      if (refresh_token) await SecureStore.setItemAsync('refresh_token', String(refresh_token));
      if (user?.id) await SecureStore.setItemAsync('user_id', String(user.id));
      if (user?.concert_id) {
        await SecureStore.setItemAsync('concert_id', String(user.concert_id));
      } else {
        await SecureStore.setItemAsync('concert_id', 'no-concert-assigned'); // Giá trị mặc định nếu chưa gán sự kiện
      }
      await SecureStore.setItemAsync('device_id', String(deviceId));

      return response.data.data;
    } catch (error: any) {
      console.error('Login error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Login failed');
    }
  }

  async logout(): Promise<void> {
    try {
      await this.apiClient.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear stored tokens
      await SecureStore.deleteItemAsync('access_token');
      await SecureStore.deleteItemAsync('refresh_token');
      await SecureStore.deleteItemAsync('user_id');
      await SecureStore.deleteItemAsync('concert_id');
      await SecureStore.deleteItemAsync('device_id');
    }
  }

  // ======================== TIME OFFSET CALIBRATION ========================
  async calibrateTimeOffset(): Promise<TimeOffsetResponse> {
    const deviceTime = Date.now();
    
    // Đổi endpoint từ '/checkin/time-offset' thành '/checkin/calibrate'
    const response = await this.apiClient.post<TimeOffsetResponse>('/checkin/calibrate', {
      device_time: deviceTime,
    });
  
    if (response.data && response.data.time_offset !== undefined) {
      await SecureStore.setItemAsync('time_offset', response.data.time_offset.toString());
    }
  
    return response.data;
  }

  // ======================== PRELOAD TICKETS ========================
  async preloadTickets(concertId: string): Promise<PreloadResponse> {
    try {
      const response = await this.apiClient.get<PreloadResponse>(
        `/checkin/pre-load?concert_id=${concertId}`
      );

      return response.data;
    } catch (error: any) {
      console.error('Preload error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Failed to preload tickets');
    }
  }

  // ======================== SYNC CHECK-IN LOGS ========================
  async syncCheckInLogs(syncRequest: SyncRequest): Promise<SyncResponse> {
    try {
      const response = await this.apiClient.post<SyncResponse>('/checkin/sync', syncRequest);

      return response.data;
    } catch (error: any) {
      console.error('Sync error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Failed to sync check-in logs');
    }
  }

  // ======================== ONLINE CHECK-IN ========================
  async onlineCheckIn(ticketCode: string, scannedAt: string, deviceId: string): Promise<any> {
    try {
      const response = await this.apiClient.post('/checkin/scan', {
        ticket_code: ticketCode,
        scanned_at: scannedAt,
        device_id: deviceId,
        mode: 'ONLINE',
      });

      return response.data;
    } catch (error: any) {
      console.error('Online check-in error:', error.response?.data || error.message);
      throw error.response?.data || { error: 'Check-in failed' };
    }
  }

  // ======================== GET VALID TICKETS ========================
  async getValidTickets(concertId: string): Promise<any[]> {
    try {
      const response = await this.apiClient.get(
        `/checkin/tickets/${concertId}`
      );

      return response.data;
    } catch (error: any) {
      console.error('Error fetching valid tickets:', error.message);
      return [];
    }
  }

// ======================== HEALTH CHECK ========================
  async healthCheck(): Promise<boolean> {
    try {
      // Nếu backend đặt health check ở ngoài rìa (không có api/v1), gọi trực tiếp qua axios gốc:
      // await axios.get('http://192.168.88.75:3000/health');
      
      await this.apiClient.get('/health');
      return true;
    } catch (error) {
      // 🟢 Giảm bớt log lỗi nếu hệ thống vẫn chạy ổn định
      console.log('Health check end-point not matched yet.');
      return false;
    }
  }

  // ======================== UTILITIES ========================
  async getStoredToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync('access_token');
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  }

  async getStoredConcertId(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync('concert_id');
    } catch (error) {
      console.error('Error getting concert ID:', error);
      return null;
    }
  }

  async getStoredDeviceId(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync('device_id');
    } catch (error) {
      console.error('Error getting device ID:', error);
      return null;
    }
  }

  async getTimeOffset(): Promise<number> {
    try {
      const offset = await SecureStore.getItemAsync('time_offset');
      return offset ? parseInt(offset, 10) : 0;
    } catch (error) {
      console.error('Error getting time offset:', error);
      return 0;
    }
  }

  getApiClient(): AxiosInstance {
    return this.apiClient;
  }
}

export default new ApiService();
