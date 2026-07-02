/**
 * Type definitions for TicketBox Staff Mobile App
 */

// ======================== AUTH TYPES ========================
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  concert_id: string;
  role: 'STAFF' | 'ADMIN';
  permissions: string[];
}

export interface LoginCredentials {
  email: string;
  password: string;
  device_id: string;
  device_name?: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

// ======================== TICKET TYPES ========================
export interface LocalTicket {
  ticket_code: string;
  is_checked_in: number;
  seat_code?: string;
  ticket_type?: string;
  concert_id: string;
  created_at?: string;
  updated_at?: string;
}

export interface PreloadedTickets {
  concert_id: string;
  total_tickets: number;
  tickets: LocalTicket[];
}

// ======================== CHECK-IN TYPES ========================
export interface CheckInEvent {
  id: string;
  ticket_code: string;
  ticket_id: string;
  scanned_at: string;
  device_id: string;
  concert_id: string;
  staff_id: string;
  mode: 'ONLINE' | 'OFFLINE_SYNC';
  result: 'ACCEPTED' | 'DUPLICATE' | 'INVALID' | 'ERROR';
  reason: string;
  sync_batch_id?: string;
  created_at: string;
}

export interface CheckInResult {
  status: 'ACCEPTED' | 'DUPLICATE' | 'INVALID' | 'ERROR';
  message: string;
  ticketCode: string;
  timestamp: string;
  details?: Record<string, any>;
}

export interface SyncBatch {
  sync_batch_id: string;
  device_id: string;
  concert_id: string;
  records: SyncRecord[];
}

export interface SyncRecord {
  ticket_id: string;
  scanned_at: string;
  device_id: string;
}

export interface SyncResponse {
  sync_batch_id: string;
  processed: number;
  results: SyncResult[];
}

export interface SyncResult {
  ticket_id: string;
  result: 'ACCEPTED' | 'DUPLICATE' | 'INVALID' | 'ERROR';
  error?: string;
}

// ======================== STATISTICS TYPES ========================
export interface CheckInStatistics {
  total: number;
  checkedIn: number;
  pending: number;
  checkInRate: string | number;
}

export interface ConcertSession {
  id: string;
  concert_id: string;
  preloaded_at: string;
  total_tickets: number;
  synced_tickets: number;
  last_sync_at?: string;
}

// ======================== API TYPES ========================
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
}

export interface ApiError {
  code: string;
  message: string;
  status: number;
  details?: Record<string, any>;
}

// ======================== STORE TYPES ========================
export interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  accessToken: string | null;
  deviceId: string | null;
  timeOffset: number;
  isLoading: boolean;
  error: string | null;
}

export interface CheckinState {
  currentConcertId: string | null;
  isOnlineMode: boolean;
  stats: CheckInStatistics | null;
  isPreloading: boolean;
  isSyncing: boolean;
  lastSyncTime: number | null;
  pendingCheckIns: number;
}

// ======================== DATABASE TYPES ========================
export interface LocalCheckInLog {
  id: string;
  ticket_code: string;
  scanned_at: string;
  device_id: string;
  result: 'ACCEPTED' | 'DUPLICATE' | 'INVALID' | 'PENDING';
  reason: string;
  sync_status: number;
  sync_attempted_at?: string;
  concert_id: string;
  created_at?: string;
}

// ======================== NETWORK TYPES ========================
export interface NetworkState {
  isConnected: boolean;
  isInternetReachable: boolean;
  type: 'wifi' | 'cellular' | 'unknown' | 'none';
}

// ======================== SCREEN PROPS TYPES ========================
export interface ScreenProps {
  navigation: any;
  route: any;
}

// ======================== HOOK TYPES ========================
export interface UseCheckInReturn {
  checkIn: (ticketCode: string, mode: 'online' | 'offline') => Promise<CheckInResult>;
  isProcessing: boolean;
  lastResult: CheckInResult | null;
  error: string | null;
}

export interface UsePreloadReturn {
  preload: () => Promise<boolean>;
  isLoading: boolean;
  progress: number;
  error: string | null;
}

export interface UseSyncReturn {
  sync: () => Promise<any>;
  isSyncing: boolean;
  lastSyncTime: number | null;
  syncStats: { success: number; failed: number; total: number } | null;
  error: string | null;
}

export interface UseCheckInStatsReturn {
  stats: CheckInStatistics | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
}
