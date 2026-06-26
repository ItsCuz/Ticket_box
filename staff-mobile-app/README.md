# TicketBox Staff Mobile App

A React Native (Expo) mobile application for TicketBox staff members to manage check-ins at events with full offline support.

## Features

✅ **Staff Authentication & Device Binding**
- Secure login with email and password
- Device ID binding for fraud prevention
- Automatic token refresh and expiration handling

✅ **Offline Check-in Support**
- Download and cache valid tickets locally (SQLite)
- QR code scanning with offline validation
- "First-to-Scan Wins" duplicate detection
- Pending check-in logs for later sync

✅ **Online Check-in**
- Real-time check-in via API when internet available
- Automatic online/offline mode detection
- Network status monitoring

✅ **Data Synchronization**
- Automatic sync of offline check-in logs when online
- Batch sync with conflict resolution
- Retry mechanism for failed syncs

✅ **Time Spoofing Protection**
- Device time offset calibration
- Server-time validation
- Anti-fraud time tracking

✅ **Check-in Statistics**
- Real-time stats dashboard
- Check-in rate tracking
- Pending sync counter

## Project Structure

```
staff-mobile-app/
├── src/
│   ├── services/
│   │   ├── database.ts       # SQLite local database management
│   │   ├── api.ts            # API client with token refresh
│   │   └── checkin.ts        # Check-in business logic
│   ├── store/
│   │   └── store.ts          # Zustand state management
│   ├── hooks/
│   │   └── useCheckin.ts     # Custom hooks for check-in operations
│   ├── screens/
│   │   ├── LoginScreen.tsx    # Authentication screen
│   │   ├── PreloadScreen.tsx  # Ticket preload screen
│   │   └── CheckinScreen.tsx  # Main check-in screen
│   └── navigation/
│       └── RootNavigator.tsx  # Navigation setup
├── App.tsx                    # Root component
├── app.json                   # Expo configuration
├── package.json               # Dependencies
└── tsconfig.json              # TypeScript configuration
```

## Installation

### Prerequisites
- Node.js 16+ and npm/yarn
- Expo CLI: `npm install -g expo-cli`
- iOS Simulator (for iOS) or Android Emulator (for Android)

### Setup

1. **Install dependencies:**
```bash
cd staff-mobile-app
npm install
```

2. **Create environment file:**
```bash
cp .env.example .env
# Update EXPO_PUBLIC_API_URL to your backend URL
```

3. **Start the development server:**
```bash
npm start
```

4. **Run on specific platform:**
```bash
npm run android    # Android Emulator
npm run ios        # iOS Simulator
npm run web        # Web browser
```

## Usage

### Login Flow

1. Staff opens the app
2. Enters email and password
3. System verifies device ID and binds device to concert
4. On success, app proceeds to preload screen

### Preload Flow

1. App automatically downloads valid tickets for the assigned concert
2. Calibrates device time offset for fraud detection
3. Stores tickets in local SQLite database for offline access
4. Staff is ready to scan tickets

### Check-in Flow

**Online Mode (when internet available):**
- Staff scans QR code
- Ticket is verified in real-time via API
- Result displayed immediately (accepted/duplicate/invalid)

**Offline Mode (when internet unavailable):**
- Staff scans QR code
- Ticket is matched against local SQLite database
- If valid and not already checked in → accepted (green)
- If already checked in → duplicate (yellow)
- If not found → invalid (red)
- Check-in log stored locally for later sync

### Sync Flow

When internet connection restored:
1. Staff can manually trigger sync
2. App sends all pending offline check-in logs to server
3. Server processes with "First-to-Scan Wins" conflict resolution
4. Results updated in local database
5. Pending logs cleared

## API Integration

The app communicates with the TicketBox Backend API:

### Authentication Endpoints
- `POST /auth/staff/login` - Staff login with device binding
- `POST /auth/refresh` - Token refresh
- `POST /auth/logout` - Logout

### Check-in Endpoints
- `POST /checkin/calibrate-time` - Time offset calibration
- `GET /checkin/pre-load` - Download valid tickets
- `POST /checkin/scan` - Online check-in
- `GET /checkin/tickets/{concertId}` - Get valid tickets
- `POST /checkin/sync` - Sync offline logs

## Database Schema

### LocalTickets Table
```sql
CREATE TABLE LocalTickets (
  ticket_code TEXT PRIMARY KEY,
  is_checked_in INTEGER DEFAULT 0,
  seat_code TEXT,
  ticket_type TEXT,
  concert_id TEXT NOT NULL,
  created_at DATETIME,
  updated_at DATETIME
);
```

### LocalCheckInLogs Table
```sql
CREATE TABLE LocalCheckInLogs (
  id TEXT PRIMARY KEY,
  ticket_code TEXT NOT NULL UNIQUE,
  scanned_at TEXT NOT NULL,
  device_id TEXT NOT NULL,
  result TEXT DEFAULT 'PENDING',
  reason TEXT,
  sync_status INTEGER DEFAULT 0,
  sync_attempted_at TEXT,
  concert_id TEXT NOT NULL
);
```

## State Management

The app uses **Zustand** for state management:

### AuthStore
- User information
- Authentication tokens
- Device ID
- Time offset

### CheckinStore
- Current concert ID
- Online/offline mode
- Check-in statistics
- Sync status

## Error Handling

- **Network errors:** Automatic fallback to offline mode
- **Token expiration:** Automatic refresh with retry
- **Sync failures:** Manual retry option
- **Invalid tickets:** Clear error messages to staff
- **Device binding:** Device must match concert assignment

## Security Features

1. **Secure Token Storage:** JWT tokens stored in Expo SecureStore
2. **Time Offset Validation:** Prevents time-spoofing attacks
3. **Device Binding:** Each device tied to specific concert
4. **First-to-Scan Wins:** Prevents duplicate check-ins
5. **Offline Encryption:** Local SQLite with content protection (iOS/Android)
6. **HTTPS Only:** All API communication encrypted

## Testing

### Demo Credentials
```
Email: staff@example.com
Password: password
Device: Auto-detected from device ID
```

### Test Cases

1. **Online Check-in:**
   - Enter valid ticket code
   - Verify real-time response
   - Test duplicate detection

2. **Offline Check-in:**
   - Disable internet
   - Scan preloaded ticket
   - Verify local validation

3. **Sync:**
   - Perform offline check-ins
   - Enable internet
   - Trigger manual sync
   - Verify logs cleared

4. **Statistics:**
   - Check real-time updates
   - Verify check-in rate calculation
   - Monitor pending sync count

## Troubleshooting

### "Database not initialized"
- Restart the app
- Clear app cache: `npx expo-cli prebuild --clean`

### "Network request failed"
- Verify backend is running at `EXPO_PUBLIC_API_URL`
- Check network connectivity
- Review API logs for errors

### "Invalid token"
- Logout and login again
- Check token expiration time
- Verify device binding

### "SQLite not available on web"
- Web mode uses mock database
- For production, use actual device or emulator

## Performance Optimization

- **Batch Database Operations:** Tickets inserted in 100-record batches
- **Efficient Queries:** Indexed search on ticket_code and concert_id
- **Request Debouncing:** Stats refresh limited to 5-second intervals
- **Memory Management:** Proper cleanup on app termination
- **Lazy Loading:** Preload deferred until needed

## Building for Production

### Android
```bash
npm run prebuild -- --platform android
# Then build with EAS or local Android SDK
```

### iOS
```bash
npm run prebuild -- --platform ios
# Then build with EAS or Xcode
```

## Contributing

1. Follow TypeScript strict mode
2. Use absolute imports with path aliases
3. Implement proper error handling
4. Add unit tests for new services
5. Update this README for new features

## License

Proprietary - TicketBox Project

## Support

For issues and support, contact the development team or submit issues to the project repository.
