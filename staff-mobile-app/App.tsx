import React, { useEffect } from 'react'; 
import 'react-native-gesture-handler'; 
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initDatabase } from './src/services/database';
import RootNavigator from './src/navigation/RootNavigator';
import * as SecureStore from 'expo-secure-store';
import { MOCK_USER_DATA, MOCK_ACCESS_TOKEN, MOCK_REFRESH_TOKEN } from './src/constants/mockData';

export default function App() {
  useEffect(() => {
    const seedInitialData = async () => {
      try {
        // Kiểm tra xem ứng dụng đã từng được cài đặt/chạy và có dữ liệu chưa
        const hasToken = await SecureStore.getItemAsync('access_token');
        
        if (!hasToken) {
          console.log('🚚 Chạy ứng dụng lần đầu: Tiến hành seed dữ liệu mặc định...');
          
          // Seed các token bảo mật để bypass qua các vòng kiểm tra interceptor
          await SecureStore.setItemAsync('access_token', MOCK_ACCESS_TOKEN);
          await SecureStore.setItemAsync('refresh_token', MOCK_REFRESH_TOKEN);
          await SecureStore.setItemAsync('user_id', MOCK_USER_DATA.id);
          await SecureStore.setItemAsync('concert_id', MOCK_USER_DATA.concert_id);
          await SecureStore.setItemAsync('device_id', 'default-staff-device');
          
          console.log('✅ Seed dữ liệu thiết bị thành công!');
        }
      } catch (error) {
        console.error('Lỗi khi seed dữ liệu ban đầu:', error);
      }
    };

    seedInitialData();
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