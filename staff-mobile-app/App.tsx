import React, { useEffect } from 'react'; 
import 'react-native-gesture-handler'; 
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import databaseService from './src/services/database';
import RootNavigator from './src/navigation/RootNavigator';
import * as SecureStore from 'expo-secure-store';
import * as Application from 'expo-application';
import { Platform } from 'react-native';
import { MOCK_USER_DATA, MOCK_ACCESS_TOKEN, MOCK_REFRESH_TOKEN } from './src/constants/mockData';

export default function App() {
  useEffect(() => {
    const setupAndSeed = async () => {
      try {
        // 1. Khởi tạo các bảng SQLite local trước
        console.log('⏳ Khởi tạo SQLite local...');
        await databaseService.initialize();
        console.log('✅ SQLite đã sẵn sàng.');

        // 2. Lấy device_id thật của thiết bị
        let realDeviceId = 'unknown-device';
        if (Platform.OS === 'android') {
          realDeviceId = Application.getAndroidId() || 'unknown-android';
        } else if (Platform.OS === 'ios') {
          realDeviceId = await Application.getIosIdForVendorAsync() || 'unknown-ios';
        } else {
          realDeviceId = 'web-simulator-device';
        }
        console.log('📱 ID Thật của Thiết bị hiện tại:', realDeviceId);

        // Luôn luôn cập nhật device_id mới nhất vào SecureStore
        await SecureStore.setItemAsync('device_id', realDeviceId);

        // 3. Kiểm tra và seed dữ liệu mẫu cho lần đầu chạy app
        const hasToken = await SecureStore.getItemAsync('access_token');
        if (!hasToken) {
          console.log('🚚 Chạy ứng dụng lần đầu: Tiến hành seed dữ liệu mặc định...');
          
          await SecureStore.setItemAsync('access_token', MOCK_ACCESS_TOKEN);
          await SecureStore.setItemAsync('refresh_token', MOCK_REFRESH_TOKEN);
          await SecureStore.setItemAsync('user_id', MOCK_USER_DATA.id);
          await SecureStore.setItemAsync('concert_id', MOCK_USER_DATA.concert_id);
          
          console.log('✅ Seed dữ liệu mẫu thành công!');
        }
      } catch (error) {
        console.error('💥 Lỗi trong quá trình setup hệ thống:', error);
      }
    };

    setupAndSeed();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}