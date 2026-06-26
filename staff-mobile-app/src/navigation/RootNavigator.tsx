import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

import * as SecureStore from 'expo-secure-store';

import databaseService from '../services/database';
import apiService from '../services/api';
import { useAuthStore } from '../store/store';

import LoginScreen from '../screens/LoginScreen';
import PreloadScreen from '../screens/PreloadScreen';
import CheckinScreen from '../screens/CheckinScreen';

const Stack = createStackNavigator();

type RootStackParamList = {
  Login: undefined;
  Preload: undefined;
  Checkin: undefined;
};

const RootNavigator = () => {
  const { isAuthenticated, logout } = useAuthStore();
  const [isPreloaded, setIsPreloaded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Initialize database
        await databaseService.initialize();

        // Check if user has valid token
        const token = await apiService.getStoredToken();
        if (token) {
          // Verify token is still valid by calling health check
          const isHealthy = await apiService.healthCheck();
          if (!isHealthy) {
            logout();
          }
        }
      } catch (error) {
        console.error('Initialization error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeApp();
  }, [logout]);

  const handleLoginSuccess = () => {
    setIsPreloaded(false);
  };

  const handlePreloadComplete = () => {
    setIsPreloaded(true);
  };

  const handleLogout = async () => {
    try {
      await apiService.logout();
      logout();
      setIsPreloaded(false);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3498db" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animationEnabled: true,
        }}
      >
        {!isAuthenticated ? (
          <Stack.Screen
            name="Login"
            options={{
              animationTypeForReplace: isAuthenticated ? 'pop' : 'pop',
            }}
          >
            {() => <LoginScreen onLoginSuccess={handleLoginSuccess} />}
          </Stack.Screen>
        ) : !isPreloaded ? (
          <Stack.Screen
            name="Preload"
            options={{
              animationTypeForReplace: 'pop',
            }}
          >
            {() => <PreloadScreen onPreloadComplete={handlePreloadComplete} />}
          </Stack.Screen>
        ) : (
          <Stack.Screen
            name="Checkin"
            options={{
              animationTypeForReplace: 'pop',
            }}
          >
            {() => <CheckinScreen onLogout={handleLogout} />}
          </Stack.Screen>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default RootNavigator;

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
});
