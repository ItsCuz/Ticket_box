# Implementation Guide - TicketBox Staff Mobile App

## Architecture Overview

The Staff Mobile App follows a **layered architecture** with clear separation of concerns:

```
┌─────────────────────────────────────┐
│    Screens (UI Layer)               │
│  ├─ LoginScreen                     │
│  ├─ PreloadScreen                   │
│  └─ CheckinScreen                   │
└────────────┬────────────────────────┘
             │ useState, useCallback
             ↓
┌─────────────────────────────────────┐
│    Custom Hooks (Logic Layer)       │
│  ├─ useCheckIn                      │
│  ├─ usePreload                      │
│  ├─ useSync                         │
│  └─ useCheckInStats                 │
└────────────┬────────────────────────┘
             │
             ↓
┌─────────────────────────────────────┐
│    Services (Business Logic)        │
│  ├─ CheckinService                  │
│  ├─ ApiService                      │
│  └─ DatabaseService                 │
└────────────┬────────────────────────┘
             │
             ↓
┌─────────────────────────────────────┐
│    Data Layer                       │
│  ├─ SQLite (Local Database)         │
│  ├─ Secure Store (Tokens)           │
│  └─ Async Storage (Preferences)     │
└─────────────────────────────────────┘
```

## Module Details

### 1. Database Service (`src/services/database.ts`)

Manages all local SQLite database operations.

**Key Responsibilities:**
- Initialize and create tables on app startup
- Store preloaded tickets
- Track check-in logs
- Manage sync status

**Tables:**
- `LocalTickets` - Valid tickets for offline scanning
- `LocalCheckInLogs` - Pending check-in logs to sync
- `SyncBatches` - Completed sync batch tracking
- `ConcertSessions` - Session information

**Main Methods:**

```typescript
// Preloading
async preloadTickets(concertId: string, tickets: Array<{...}>)

// Check-in operations
async getTicket(ticketCode: string)
async markTicketAsCheckedIn(ticketCode: string)

// Logging
async createCheckInLog(id, ticketCode, scannedAt, deviceId, ...)
async getPendingCheckIns()
async markCheckInAsSynced(checkInId: string)

// Statistics
async getCheckInStats(concertId: string)
```

**Example Usage:**
```typescript
import databaseService from '../services/database';

// Initialize on app startup
await databaseService.initialize();

// Check if ticket exists locally
const ticket = await databaseService.getTicket('ABC123');

// Mark as checked in
await databaseService.markTicketAsCheckedIn('ABC123');
```

### 2. API Service (`src/services/api.ts`)

Handles all HTTP communication with the backend.

**Key Features:**
- JWT token management
- Automatic token refresh
- Request/response interceptors
- Secure token storage

**Main Endpoints:**

```typescript
// Authentication
async login(email: string, password: string, deviceId: string)
async logout()

// Time calibration
async calibrateTimeOffset()

// Preload
async preloadTickets(concertId: string)

// Check-in
async onlineCheckIn(ticketCode: string)
async getValidTickets(concertId: string)

// Sync
async syncCheckInLogs(syncRequest: SyncRequest)
```

**Token Management:**

```
Login
  ↓
Store tokens in SecureStore
  ↓
Add to all future requests via Authorization header
  ↓
On 401 response:
  - Try to refresh using refreshToken
  - Get new access token
  - Retry original request
  - If refresh fails: logout user
```

**Example Usage:**
```typescript
import apiService from '../services/api';

// Login
const response = await apiService.login('staff@example.com', 'password', deviceId);

// Sync check-ins
const syncResult = await apiService.syncCheckInLogs({
  sync_batch_id: 'uuid',
  device_id: deviceId,
  records: [...]
});
```

### 3. Check-in Service (`src/services/checkin.ts`)

Core business logic for offline/online check-in.

**Key Workflows:**

#### Offline Check-in
```
User scans ticket
  ↓
Query LocalTickets table
  ↓
If not found: return INVALID
  ↓
If is_checked_in = 1: return DUPLICATE
  ↓
Mark as checked in locally
  ↓
Create log entry
  ↓
Return ACCEPTED + store for sync
```

#### Online Check-in
```
User scans ticket
  ↓
Call API /checkin/scan
  ↓
API validates ticket in PostgreSQL
  ↓
Implements "First-to-Scan Wins"
  ↓
Also update local database for consistency
  ↓
Return result (ACCEPTED/DUPLICATE/INVALID)
```

#### Sync Flow
```
Get all pending check-ins from database
  ↓
Send to API in batch
  ↓
Server processes with conflict resolution
  ↓
Update local database with results
  ↓
Clear pending logs
  ↓
Return sync statistics
```

**Main Methods:**

```typescript
// Offline check-in
async offlineCheckIn(params: {
  ticketCode: string,
  deviceId: string,
  scannedAt: string,
  concertId: string
})

// Online check-in
async onlineCheckIn(ticketCode: string)

// Preload tickets
async preloadTickets(concertId: string)

// Sync logs
async syncCheckInLogs()

// Statistics
async getCheckInStats(concertId: string)
```

### 4. State Management (`src/store/store.ts`)

Uses **Zustand** for lightweight, simple state management.

**AuthStore:**
```typescript
{
  user: User | null,          // Current logged-in user
  isAuthenticated: boolean,   // Login status
  accessToken: string,        // JWT token
  deviceId: string,           // Device identifier
  timeOffset: number,         // Device time correction
  isLoading: boolean,         // Loading state
  error: string | null        // Error message
}
```

**CheckinStore:**
```typescript
{
  currentConcertId: string,   // Active concert
  isOnlineMode: boolean,      // Network status
  stats: CheckInStatistics,   // Today's stats
  isPreloading: boolean,      // Preload progress
  isSyncing: boolean,         // Sync in progress
  lastSyncTime: number,       // Last sync timestamp
  pendingCheckIns: number     // Logs awaiting sync
}
```

**Usage in Components:**
```typescript
import { useAuthStore, useCheckinStore } from '../store/store';

// In component
const { user, setUser, logout } = useAuthStore();
const { stats, setStats, setOnlineMode } = useCheckinStore();

// Update state
setUser(newUser);
setOnlineMode(true);
```

### 5. Custom Hooks (`src/hooks/useCheckin.ts`)

Encapsulates component-level state logic.

#### `useCheckIn()`
Handles single check-in operation.

```typescript
const { checkIn, isProcessing, lastResult, error } = useCheckIn();

// Call check-in
const result = await checkIn(ticketCode, 'offline');
// result: { status: 'ACCEPTED', message: '...', timestamp: '...' }
```

#### `usePreload()`
Manages ticket preload with progress.

```typescript
const { preload, isLoading, progress, error } = usePreload();

// Start preload
await preload();  // Returns boolean
// Automatically updates progress: 0% → 100%
```

#### `useSync()`
Handles batch sync with retry logic.

```typescript
const { sync, isSyncing, syncStats, error } = useSync();

// Trigger sync
const stats = await sync();
// stats: { success: 100, failed: 0, total: 100 }
```

#### `useCheckInStats()`
Auto-refreshes statistics.

```typescript
const { stats, isLoading, refresh } = useCheckInStats();

// stats: { total, checkedIn, pending, checkInRate }
// Auto-refreshes every 5 seconds
// Manual refresh available
```

## Data Flow Examples

### Complete Login Flow

```typescript
// 1. User enters credentials
const email = 'staff@example.com';
const password = 'password';
const deviceId = Device.deviceId;  // Hardware ID

// 2. LoginScreen calls handleLogin()
const response = await apiService.login(email, password, deviceId);

// 3. ApiService:
//    - Sends POST /auth/staff/login
//    - Stores tokens in SecureStore
//    - Returns user data

// 4. Component updates store
setUser(response.user);
setAccessToken(response.access_token);
setDeviceId(deviceId);

// 5. Navigate to PreloadScreen
// Navigation happens automatically based on store state

// 6. PreloadScreen calls usePreload hook
const { preload } = usePreload();
const success = await preload();

// 7. Hook calls CheckinService methods:
//    - calibrateTimeOffset()  (calls API)
//    - preloadTickets(concertId)  (calls API)
//    - DatabaseService.preloadTickets()  (stores locally)

// 8. Navigate to CheckinScreen on success
```

### Check-in and Sync Flow

```typescript
// In CheckinScreen, user scans ticket
const ticketCode = 'ABC123DEF456';

// Online mode
const result = await checkIn(ticketCode, 'online');
// → CheckinService.onlineCheckIn()
//   → ApiService.onlineCheckIn()
//   → Backend validates + updates
//   → Also update local DB

// Result displayed: ✅ ACCEPTED

// Later when user needs to sync
const syncStats = await sync();
// → CheckinService.syncCheckInLogs()
//   → Retrieves pending logs from DB
//   → Sends to ApiService.syncCheckInLogs()
//   → Server processes with "First-to-Scan Wins"
//   → Updates local DB with results
//   → Returns { success: 50, failed: 0, total: 50 }
```

## Offline Functionality

### Pre-requisites
1. ✅ User logged in
2. ✅ Tickets preloaded locally
3. ✅ Device time calibrated

### Offline Workflow

```
Internet lost
  ↓
isOnlineMode = false
(Network listener notifies store)
  ↓
User scans ticket at venue
  ↓
Offline check-in triggered
  ↓
Query LocalTickets table (SQLite)
  ↓
Match ticket_code
  ↓
If found + not checked in:
  - Mark as checked in
  - Create log entry
  - Return ACCEPTED ✅
  ↓
If found + already checked in:
  - Return DUPLICATE ⚠️
  ↓
If not found:
  - Return INVALID ❌
  ↓
All results stored locally
  ↓
Internet restored
  ↓
isOnlineMode = true
  ↓
Sync button appears (if pending logs)
  ↓
Staff clicks "Sync Now"
  ↓
All pending logs sent to server
```

### Database Consistency

**LocalTickets:**
- Contains all valid tickets
- Updated via preload (download from server)
- Marked when checked in (is_checked_in = 1)

**LocalCheckInLogs:**
- Created for every check-in (online + offline)
- sync_status = 0 until synced
- Sync_status = 1 after successful sync

**Conflict Resolution:**
- Database enforces UNIQUE on ticket_code in LocalCheckInLogs
- Only one log per ticket
- Server uses timestamp for "First-to-Scan Wins"

## Error Handling

### Network Errors

```typescript
try {
  const result = await apiService.onlineCheckIn(ticketCode);
} catch (error) {
  if (error.response?.status === 401) {
    // Token expired
    // Auto-refresh happens in interceptor
  } else if (error.code === 'ECONNABORTED') {
    // Network timeout
    // Show "Check internet connection"
    // Fallback to offline if available
  } else {
    // Other API error
    // Show error message to user
  }
}
```

### Database Errors

```typescript
try {
  await databaseService.initialize();
} catch (error) {
  console.error('Database init failed:', error);
  // Fallback to in-memory operations
  // Show warning to user
  // Suggest app restart
}
```

### Sync Errors

```typescript
// Sync with retry logic
for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    return await checkinService.syncCheckInLogs();
  } catch (error) {
    if (attempt < 3) {
      // Wait before retry
      await sleep(1000 * Math.pow(2, attempt - 1));
    } else {
      // Give up and show error
      showError('Sync failed after 3 attempts');
    }
  }
}
```

## Performance Considerations

### Database Optimization

```typescript
// Batch inserts (not one-by-one)
const batchSize = 100;
for (let i = 0; i < tickets.length; i += batchSize) {
  await insertBatch(tickets.slice(i, i + batchSize));
}

// Use indexes for frequent queries
CREATE INDEX idx_concert_id ON LocalTickets(concert_id);
CREATE INDEX idx_is_checked_in ON LocalTickets(is_checked_in);
```

### Network Optimization

```typescript
// Timeout after 10 seconds
apiClient = axios.create({ timeout: 10000 });

// Batch sync requests
syncCheckInLogs(batchSize: 50);

// Retry with exponential backoff
baseDelay * Math.pow(2, attempt - 1);
// 1s → 2s → 4s
```

### UI Optimization

```typescript
// Debounce stats refresh
useEffect(() => {
  const interval = setInterval(refresh, 5000);
  return () => clearInterval(interval);
}, []);

// Use React.memo for expensive components
const StatsCard = React.memo(({ stats }) => {...});

// Memoize callbacks
const handleCheckIn = useCallback(async (code) => {...}, []);
```

## Testing

### Unit Tests (Example)

```typescript
describe('CheckinService', () => {
  it('should mark ticket as checked in', async () => {
    const ticketCode = 'TEST123';
    await databaseService.preloadTickets('concert1', 
      [{ ticket_code: ticketCode, is_checked_in: 0 }]
    );
    
    await checkinService.offlineCheckIn({
      ticketCode,
      deviceId: 'device1',
      scannedAt: new Date().toISOString(),
      concertId: 'concert1'
    });
    
    const result = await databaseService.getCheckInStats('concert1');
    expect(result.checkedIn).toBe(1);
  });
});
```

### Integration Tests (Example)

```typescript
describe('Offline to Online Sync', () => {
  it('should sync offline check-ins when online', async () => {
    // 1. Preload tickets (online)
    await checkinService.preloadTickets('concert1');
    
    // 2. Offline check-in
    const result1 = await checkinService.offlineCheckIn({...});
    expect(result1.status).toBe('ACCEPTED');
    
    // 3. Verify sync pending
    const stats = await checkinService.getCheckInStats('concert1');
    expect(stats.pending).toBe(1);
    
    // 4. Sync (online)
    const syncResult = await checkinService.syncCheckInLogs();
    expect(syncResult.success).toBe(1);
    
    // 5. Verify pending cleared
    const stats2 = await checkinService.getCheckInStats('concert1');
    expect(stats2.pending).toBe(0);
  });
});
```

## Best Practices

1. **Always handle errors gracefully**
   - Show user-friendly messages
   - Log technical details for debugging
   - Provide recovery options (retry, logout, etc.)

2. **Use TypeScript strictly**
   - Define all types explicitly
   - Avoid `any` type
   - Enable strict mode in tsconfig.json

3. **Keep components focused**
   - One responsibility per component
   - Extract logic to custom hooks
   - Pass data via props or context

4. **Secure sensitive data**
   - Store tokens in SecureStore (not AsyncStorage)
   - Never log sensitive data
   - Clear tokens on logout

5. **Monitor performance**
   - Profile database queries
   - Monitor API response times
   - Track app startup time

6. **Test thoroughly**
   - Unit test services
   - Integration test main flows
   - Manual test on real device

---

For more information, see:
- [README.md](./README.md) - Overview and features
- [SETUP_GUIDE.md](./SETUP_GUIDE.md) - Installation and setup
- Specifications in backend `Docs/blueprint/specs/checkin.md`
