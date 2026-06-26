import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as Device from 'expo-device';
import apiService from '../services/api';
import { useAuthStore } from '../store/store';
import { MOCK_USER_DATA, MOCK_ACCESS_TOKEN } from '../constants/mockData';
import * as SecureStore from 'expo-secure-store';
interface LoginScreenProps {
  onLoginSuccess: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const emailInputRef = useRef<TextInput>(null);
  const passwordInputRef = useRef<TextInput>(null);

  const { setUser, setAccessToken, setDeviceId, setError } = useAuthStore();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Validation Error', 'Please enter email and password');
      return;
    }

    setIsLoading(true);
    try {
      //const uniqueId = Device.deviceId || Device.modelId || 'unknown-device';
      const uniqueId = 'atus-device';

      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('📱 MÃ THIẾT BỊ THẬT CỦA BẠN LÀ:', uniqueId);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

      // 🟢 LUÔN LUÔN GỌI API ONLINE THẬT 100%
      const response = await apiService.login(email, password, uniqueId);
      // Bóc tách concertId từ dữ liệu online thật (nằm trong mảng concerts hoặc trường lồng)
      let actualConcertId = response.user?.concert_id;
      if (!actualConcertId && response.user?.concerts && response.user.concerts.length > 0) {
        actualConcertId = response.user.concerts[0].id;
      }

      // Nếu tìm thấy, gán ngược lại vào object user để đồng bộ cấu trúc cũ cho các màn hình sau đỡ lỗi
      const updatedUser = {
        ...response.user,
        concert_id: actualConcertId || 'atus-concert-fallback'
      };
      // Gán dữ liệu thật từ Backend trả về vào Store
      setUser(updatedUser);
      setAccessToken(response.access_token);
      setDeviceId(uniqueId);
      setError(null);

      // 🟢 CỨU HỘ: Lưu cứng concert_id vào SecureStore đề phòng Store bị chậm nhịp
      if (actualConcertId) {
        await SecureStore.setItemAsync('concert_id', actualConcertId);
      }

      try {
        await apiService.calibrateTimeOffset(response.access_token);
      } catch (error) {
        console.warn('Time calibration failed, continuing anyway');
      }

      Alert.alert('Success', 'Login successful!');
      onLoginSuccess();
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Login failed';
      setError(errorMsg);
      Alert.alert('Login Failed', errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
      >
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>TicketBox Staff</Text>
            <Text style={styles.headerSubtitle}>Check-in Management</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                ref={emailInputRef}
                style={styles.input}
                placeholder="Enter your email"
                placeholderTextColor="#999"
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!isLoading}
                value={email}
                onChangeText={setEmail}
                onSubmitEditing={() => passwordInputRef.current?.focus()}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                ref={passwordInputRef}
                style={styles.input}
                placeholder="Enter your password"
                placeholderTextColor="#999"
                secureTextEntry
                editable={!isLoading}
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={handleLogin}
              />
            </View>

            <TouchableOpacity
              style={[styles.button, isLoading && styles.buttonDisabled]}
              onPress={handleLogin}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Login</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Info */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              For demo: use staff@example.com / password
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 40,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  form: {
    marginBottom: 40,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#bdc3c7',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  button: {
    backgroundColor: '#3498db',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  buttonDisabled: {
    backgroundColor: '#95a5a6',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#7f8c8d',
    textAlign: 'center',
  },
});

export default LoginScreen;
