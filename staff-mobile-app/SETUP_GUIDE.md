# Setup Guide - TicketBox Staff Mobile App

## Prerequisites

Before getting started, ensure you have:

- **Node.js 16+** - Download from [nodejs.org](https://nodejs.org)
- **npm 7+** or **yarn** - Comes with Node.js
- **Expo CLI** - Install with: `npm install -g expo-cli`
- **Expo Go App** (for testing on physical device) - Download from App Store/Play Store

### For iOS Development
- **macOS with Xcode 14+** - Required for iOS simulator
- **Xcode Command Line Tools** - Install with: `xcode-select --install`

### For Android Development
- **Android Studio** - Download from [developer.android.com](https://developer.android.com/studio)
- **Android SDK 21+** configured
- **Java Development Kit (JDK) 11+**

## Installation Steps

### 1. Install Dependencies

```bash
cd staff-mobile-app
npm install
```

This will install all required packages including:
- React Native and Expo
- SQLite for offline storage
- Zustand for state management
- Axios for API calls
- Navigation libraries

### 2. Configure Environment

Create a `.env` file (copy from `.env.example`):

```bash
cp .env.example .env
```

Edit `.env` and update the API URL to match your backend:

```env
EXPO_PUBLIC_API_URL=http://localhost:3001/api/v1
EXPO_PUBLIC_APP_NAME=TicketBox Staff
```

For production, use your actual backend URL:

```env
EXPO_PUBLIC_API_URL=https://api.ticketbox.com/api/v1
```

### 3. Start Development Server

```bash
npm start
```

You'll see a menu like:

```
› Metro waiting on exp://127.0.0.1:19000
› Scan the QR code above with Expo Go (Android) or the Camera app (iOS)
› Press 's' to switch to Expo Go
› Press 'a' to open Android
› Press 'i' to open iOS Simulator
› Press 'w' to open web
```

## Running on Different Platforms

### iOS Simulator

**Option 1: From npm command**
```bash
npm run ios
```

**Option 2: From Expo CLI**
```bash
expo start --ios
```

**Troubleshooting:**
- If simulator doesn't open: `xcrun simctl list devices`
- Reset simulator: Xcode → Devices and Simulators → Reset All
- Clear cache: `watchman watch-del-all && rm -rf node_modules/.cache`

### Android Emulator

**Option 1: From npm command**
```bash
npm run android
```

**Option 2: From Expo CLI**
```bash
expo start --android
```

**Troubleshooting:**
- Ensure Android emulator is running before starting Expo
- Check SDK: `$ANDROID_HOME/tools/emulator -list-avds`
- Clear cache: `cd android && ./gradlew clean`

### Physical Device

**Using Expo Go (Easiest):**

1. Install Expo Go from App Store (iOS) or Play Store (Android)
2. Make sure phone and development machine are on same WiFi
3. Run: `npm start`
4. Scan QR code with Expo Go (Android) or Camera app (iOS)

**Benefits:**
- No build required
- Instant hot reload
- See changes immediately

## Testing the App

### Test Credentials

```
Email: staff@example.com
Password: password
```

### Test Flow

1. **Login Screen**
   - Enter test credentials
   - Device ID is auto-detected
   - App calibrates time offset

2. **Preload Screen**
   - Automatically downloads tickets for assigned concert
   - Shows progress bar
   - Prepares offline database

3. **Check-in Screen**
   - Enter ticket code (or scan QR)
   - See real-time status
   - Monitor statistics

### Offline Testing

To test offline functionality:

1. Preload tickets while online
2. Disable internet on device
3. Scan tickets - should work locally
4. Check status shows 🟡 Offline
5. Re-enable internet
6. Tap "Sync Now" to sync logs

### Test Cases

**Online Check-in:**
```
Ticket Code: 550e8400-e29b-41d4-a716-446655440000
Expected: ✅ Success (if valid)
```

**Duplicate Check-in:**
```
Scan same ticket twice
Expected: ⚠️ Duplicate (already checked in)
```

**Invalid Ticket:**
```
Ticket Code: invalid-code-12345
Expected: ❌ Invalid (not found)
```

## Backend Integration

### API Endpoints Required

Ensure your backend implements these endpoints:

#### Authentication
```
POST /auth/staff/login
Headers: Content-Type: application/json
Body: {
  email: string,
  password: string,
  device_id: string,
  device_name?: string
}
Response: {
  access_token: string,
  refresh_token: string,
  user: { id, email, name, concert_id, role }
}
```

#### Preload
```
GET /checkin/pre-load?concert_id={id}
Headers: Authorization: Bearer {token}
Response: {
  concert_id: string,
  total_tickets: number,
  tickets: [{ ticket_code, seat_code?, ticket_type? }]
}
```

#### Time Calibration
```
POST /checkin/calibrate-time
Body: { device_time: number }
Response: { server_time, device_time, time_offset }
```

#### Sync
```
POST /checkin/sync
Headers: Authorization: Bearer {token}
Body: {
  sync_batch_id: string,
  device_id: string,
  records: [{ ticket_id, scanned_at, device_id }]
}
Response: {
  sync_batch_id: string,
  processed: number,
  results: [{ ticket_id, result, error? }]
}
```

## Project Structure

```
staff-mobile-app/
├── src/
│   ├── services/           # API and database services
│   │   ├── api.ts          # API client with auth
│   │   ├── database.ts     # SQLite operations
│   │   └── checkin.ts      # Check-in business logic
│   ├── store/              # Zustand state management
│   │   └── store.ts        # Auth and Checkin stores
│   ├── hooks/              # Custom React hooks
│   │   └── useCheckin.ts   # Check-in related hooks
│   ├── screens/            # UI screens
│   │   ├── LoginScreen.tsx
│   │   ├── PreloadScreen.tsx
│   │   └── CheckinScreen.tsx
│   ├── navigation/         # Navigation setup
│   │   └── RootNavigator.tsx
│   ├── constants/          # App constants
│   │   └── index.ts
│   ├── types/              # TypeScript definitions
│   │   └── index.ts
│   └── utils/              # Helper functions
│       └── helpers.ts
├── App.tsx                 # Root component
├── app.json                # Expo config
├── package.json            # Dependencies
└── tsconfig.json           # TypeScript config
```

## Development Tips

### Hot Reload
- Changes to code are reflected instantly
- Press 'r' in terminal to reload
- Press 'd' to open developer menu (iOS) or shake device (Android)

### Debugging

**React Developer Tools:**
```
expo start --devtools
```

Then open browser DevTools:
- Press 'd' in terminal
- Select "Open in DevTools"

**Network Inspector:**
- Press 'd' in terminal
- Select "Debugger"
- Open Network tab to see API calls

**Console Logs:**
```
import { LogBox } from 'react-native';

// Ignore specific warnings
LogBox.ignoreLogs(['Non-serializable values']);

// View logs
console.log('Your message');
```

### Performance Optimization

- Use `React.memo` for expensive components
- Implement `useMemo` and `useCallback` for complex operations
- Monitor app size: `expo-cli export --type app-bundle`

## Troubleshooting

### "Metro Bundler Error"
```bash
# Clear cache
npx expo start --clear

# Or completely reset
rm -rf node_modules .expo
npm install
```

### "SQLite Module Not Found"
```bash
# Reinstall expo-sqlite
npm uninstall expo-sqlite
npm install expo-sqlite
```

### "API Request Fails"
1. Check API URL in `.env`
2. Verify backend is running
3. Test endpoint with curl/Postman
4. Check CORS headers (if needed)

### "Token Expired"
- App auto-refreshes invalid tokens
- If refresh fails, user must login again
- Check token expiration time in API response

### "Database Locked"
- Close other connections to database
- Restart the app
- Clear app data: Settings → Apps → TicketBox Staff → Clear Data

## Building for Production

### Android Build
```bash
eas build --platform android --auto-submit

# Or locally
npm run prebuild -- --platform android
cd android && ./gradlew bundleRelease
```

### iOS Build
```bash
eas build --platform ios

# Or with Apple Developer account
npm run prebuild -- --platform ios
# Then use Xcode to build and archive
```

## Deployment

### Using EAS (Expo Application Services)

1. **Setup Account**
   ```bash
   eas login
   ```

2. **Configure eas.json**
   ```json
   {
     "build": {
       "production": {
         "env": {
           "EXPO_PUBLIC_API_URL": "https://api.prod.ticketbox.com/api/v1"
         }
       }
     }
   }
   ```

3. **Build**
   ```bash
   eas build --platform all --profile production
   ```

4. **Submit to Stores**
   ```bash
   eas submit -p ios
   eas submit -p android
   ```

## Support & Issues

### Common Issues Tracker
- Check [GitHub Issues](https://github.com/ticketbox/staff-mobile-app/issues)
- Review [Expo Documentation](https://docs.expo.dev)
- Check API server logs for errors

### Getting Help
1. Check error message carefully
2. Review logs in DevTools
3. Search existing issues
4. Create new issue with:
   - Error message
   - Steps to reproduce
   - Device info (OS, version)
   - App version

## Next Steps

1. ✅ Setup development environment
2. ✅ Configure backend API URL
3. ✅ Test with demo credentials
4. ✅ Customize branding (app name, colors)
5. ✅ Test offline functionality
6. ✅ Deploy to TestFlight/Google Play

## Resources

- [React Native Documentation](https://reactnative.dev/docs/getting-started)
- [Expo Documentation](https://docs.expo.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs)
- [Zustand Documentation](https://github.com/pmndrs/zustand)
- [SQLite with Expo](https://docs.expo.dev/versions/latest/sdk/sqlite)

---

Happy coding! 🚀
