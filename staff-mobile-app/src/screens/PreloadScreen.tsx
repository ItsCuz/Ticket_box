import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { usePreload } from '../hooks/useCheckin';
import { useCheckinStore, useAuthStore } from '../store/store';
import * as SecureStore from 'expo-secure-store';

interface PreloadScreenProps {
  onPreloadComplete: () => void;
}

export const PreloadScreen: React.FC<PreloadScreenProps> = ({ onPreloadComplete }) => {
  const { preload, isLoading, progress, error } = usePreload();
  const { user } = useAuthStore();
  const { setCurrentConcert, currentConcertId } = useCheckinStore();
  const [localError, setLocalError] = useState<string | null>(null);
  const [isRestoringId, setIsRestoringId] = useState(true);

  useEffect(() => {
    const initializePreload = async () => {
      setIsRestoringId(true);
      setLocalError(null);
      // 🟢 1. KHÔI PHỤC CONCERT ID TỪ NHIỀU NGUỒN
      let activeConcertId = user?.concert_id;

      // Nếu trường concert_id chính bị trống, check tiếp trong mảng lồng concerts của user
      if (!activeConcertId && (user as any)?.concerts && (user as any).concerts.length > 0) {
        activeConcertId = (user as any).concerts[0].id;
      }
      if (!activeConcertId) {
        try {
          const savedId = await SecureStore.getItemAsync('concert_id');
          if (savedId) activeConcertId = savedId;
        } catch (e) {
          console.log('Cannot read SecureStore');
        }
      }

      // 🟢 2. TIẾN HÀNH KÍCH HOẠT PRELOAD VỚI ID ĐÃ ĐƯỢC ĐẢM BẢO
      if (activeConcertId) {
        setCurrentConcert(activeConcertId);
        setIsRestoringId(false);

        try {
          const success = await preload();
          if (success) {
            Alert.alert('Success', 'Tickets preloaded successfully!');
            onPreloadComplete();
          } else {
            setLocalError(error || 'Failed to preload tickets');
          }
        } catch (err) {
          setLocalError(err instanceof Error ? err.message : 'Preload failed');
        }
      } else {
        setIsRestoringId(false);
        setLocalError('No concert ID found. Staff này chưa được gán sự kiện.');
      }
      
    };

    initializePreload();
  }, [user, currentConcertId]);
  
  const handleRetry = async () => {
    setLocalError(null);
    try {
      const success = await preload();
      if (success) {
        Alert.alert('Success', 'Tickets preloaded successfully!');
        onPreloadComplete();
      } else {
        setLocalError(error || 'Failed to preload tickets');
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Preload failed');
    }
  };
  if (isRestoringId) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#3498db" />
        <Text style={{ marginTop: 12, color: '#7f8c8d' }}>Đang cấu hình phân hệ sự kiện...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Preparing System</Text>
          <Text style={styles.subtitle}>Loading tickets for offline access</Text>
        </View>

        <View style={styles.progressContainer}>
          <View style={[styles.progressBar, { width: `${progress}%` }]} />
        </View>

        <Text style={styles.progressText}>{progress}%</Text>

        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#3498db" />
            <Text style={styles.loadingText}>Downloading tickets...</Text>
          </View>
        )}

        {localError && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorTitle}>Error</Text>
            <Text style={styles.errorMessage}>{localError}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={handleRetry}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.infoContainer}>
          <Text style={styles.infoTitle}>What's being downloaded?</Text>
          <View style={styles.infoItem}>
            <Text style={styles.infoBullet}>•</Text>
            <Text style={styles.infoText}>
              All valid tickets for your concert
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoBullet}>•</Text>
            <Text style={styles.infoText}>
              Device time synchronization for fraud detection
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoBullet}>•</Text>
            <Text style={styles.infoText}>
              Offline database for check-in capability
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
  },
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  progressContainer: {
    height: 8,
    backgroundColor: '#ecf0f1',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#3498db',
  },
  progressText: {
    textAlign: 'center',
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 40,
  },
  loadingContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#7f8c8d',
  },
  errorContainer: {
    backgroundColor: '#fee',
    borderWidth: 1,
    borderColor: '#fcc',
    borderRadius: 8,
    padding: 16,
    marginBottom: 40,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#c0392b',
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 14,
    color: '#c0392b',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#e74c3c',
    borderRadius: 6,
    paddingVertical: 10,
    alignItems: 'center',
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  infoContainer: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginTop: 40,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 12,
  },
  infoItem: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  infoBullet: {
    fontSize: 18,
    color: '#3498db',
    marginRight: 8,
    width: 20,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
  },
});

export default PreloadScreen;
