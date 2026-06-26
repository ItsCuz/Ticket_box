export const PERMISSIONS = {
  STAFF_SYNC_DATA: 'staff:sync_data',
  ATTENDEE_SCAN_TICKET: 'attendee:scan_ticket',
  ATTENDEE_CHECKIN: 'attendee:checkin',
};

export const CHECK_IN_STATUSES = {
  ACCEPTED: 'ACCEPTED',
  DUPLICATE: 'DUPLICATE',
  INVALID: 'INVALID',
  ERROR: 'ERROR',
  PENDING: 'PENDING',
};

export const SYNC_STATUS = {
  PENDING: 0,
  SYNCED: 1,
  FAILED: 2,
};

export const APP_CONFIG = {
  API_TIMEOUT: 10000,
  MAX_BATCH_SIZE: 50,
  SYNC_RETRY_ATTEMPTS: 3,
  STATS_REFRESH_INTERVAL: 5000,
  DB_NAME: 'ticketbox_staff.db',
};

export const COLORS = {
  PRIMARY: '#3498db',
  SUCCESS: '#27ae60',
  WARNING: '#f39c12',
  ERROR: '#e74c3c',
  DARK: '#2c3e50',
  LIGHT: '#ecf0f1',
  GRAY: '#95a5a6',
};

export const TICKET_TYPES = {
  SVIP: 'SVIP',
  VIP: 'VIP',
  STANDARD: 'Standard',
  GA: 'General Admission',
};

export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network connection failed',
  INVALID_TOKEN: 'Your session has expired. Please login again.',
  INVALID_CREDENTIALS: 'Invalid email or password',
  DEVICE_NOT_REGISTERED: 'Device is not registered for this concert',
  DATABASE_ERROR: 'Local database error',
  SYNC_FAILED: 'Failed to sync check-in logs',
  PRELOAD_FAILED: 'Failed to preload tickets',
  NO_CONCERT_ID: 'No concert ID found',
  NO_DEVICE_ID: 'No device ID found',
};

export const SUCCESS_MESSAGES = {
  CHECKIN_SUCCESS: 'Check-in successful',
  PRELOAD_SUCCESS: 'Tickets preloaded successfully',
  SYNC_SUCCESS: 'Check-in logs synced successfully',
  LOGIN_SUCCESS: 'Login successful',
  TIME_CALIBRATION_SUCCESS: 'Device time calibrated',
};
