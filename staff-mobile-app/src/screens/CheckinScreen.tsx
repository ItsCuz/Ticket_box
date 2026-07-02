import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { CameraView, useCameraPermissions } from 'expo-camera'; // Import thư viện Camera mới
import { useCheckIn, useCheckInStats, useSync } from '../hooks/useCheckin';
import { useCheckinStore, useAuthStore } from '../store/store';

interface CheckinScreenProps {
  onLogout: () => void;
}

export const CheckinScreen: React.FC<CheckinScreenProps> = ({ onLogout }) => {
  const [ticketCode, setTicketCode] = useState('');
  const [isOnline, setIsOnline] = useState(true);
  const [scanned, setScanned] = useState(false); // Trạng thái khóa camera tạm thời sau khi quét trúng
  const ticketInputRef = useRef<TextInput>(null);

  const [permission, requestPermission] = useCameraPermissions(); // Quản lý xin quyền hệ thống

  const { checkIn, isProcessing, lastResult, error } = useCheckIn();
  const { stats, isLoading: statsLoading, refresh } = useCheckInStats();
  const { sync, isSyncing, syncStats } = useSync();
  const { setOnlineMode } = useCheckinStore();
  const { user } = useAuthStore();

  // Yêu cầu quyền truy cập Camera khi màn hình được mở lên
  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, [permission]);
  // Tìm đến khối lệnh useEffect tự động kích hoạt stats ban đầu trong file của bạn:
  useEffect(() => {
    // ĐỒNG BỘ: Chỉ cho phép tự động tải khi cả thông tin User VÀ Concert ID thực tế đã sẵn sàng trong Store
    const currentConcertId = useCheckinStore.getState().currentConcertId;
    if (!user || !currentConcertId) {
      console.log("⏳ Hệ thống đang chờ phân bổ Concert ID hợp lệ từ luồng Preload...");
      return;
    }

    const autoInitialize = async () => {
      try {
        await refresh(); 
      } catch (err) {
        console.log("Chờ bấm nút làm mới thủ công:", err);
      }
    };

    autoInitialize();
  }, [user, refresh]);
  
  // Giám sát trạng thái mạng
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const isConnected = state.isConnected && state.isInternetReachable;
      setIsOnline(isConnected ?? false);
      setOnlineMode(isConnected ?? false);
    });
    return () => unsubscribe();
  }, [setOnlineMode]);

  // Tự động làm mới thống kê mỗi 5 giây
  useEffect(() => {
    const interval = setInterval(() => {
      refresh();
    }, 5000);
    return () => clearInterval(interval);
  }, [refresh]);

  // Xử lý cốt lõi khi Camera bắt được mã QR
  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned || isProcessing) return; 
    setScanned(true); // Khóa ngay lập tức tránh camera quét lặp dữ liệu liên tục
    setTicketCode(data);
    await processCheckIn(data);
  };

  // 🟢 SỬA ĐỔI: Hàm xử lý chung kết quả kiểm tra vé
  const processCheckIn = async (codeToCheck: string) => {
    const trimmedCode = codeToCheck.trim();
    if (!trimmedCode) {
      Alert.alert('Error', 'Please enter or scan a ticket code');
      setScanned(false);
      return;
    }

    try {
      const result = await checkIn(trimmedCode, isOnline ? 'online' : 'offline');
      //const result = await checkIn(trimmedCode, 'offline');
      // 1. Trường hợp quét vé thành công (Màu xanh)
      if (result.status === 'ACCEPTED') {
        await refresh();
        Alert.alert('✅ Success', result.message || 'Ticket checked in successfully!', [
          {
            text: 'OK',
            onPress: () => {
              setTicketCode('');
              setScanned(false); // Mở khóa camera
              ticketInputRef.current?.focus();
            },
          },
        ]);
      } 
      // 2. Trường hợp vé bị trùng (Màu vàng cảnh báo)
      else if (result.status === 'DUPLICATE') {
        Alert.alert('⚠️ Duplicate', result.message, [
          {
            text: 'OK',
            onPress: () => {
              setTicketCode('');
              setScanned(false);
              ticketInputRef.current?.focus();
            },
          },
        ]);
      } 
      // 3. Trường hợp lỗi phần cứng/chưa đồng bộ ID sự kiện (Màu đỏ hệ thống)
      else if (result.status === 'ERROR') {
        Alert.alert('💥 System Error', result.message, [
          {
            text: 'OK',
            onPress: () => {
              setTicketCode('');
              setScanned(false); // Quan trọng: Vẫn mở khóa camera để quét tiếp khi sửa xong mạng
              ticketInputRef.current?.focus();
            },
          },
        ]);
      } 
      // 4. Trường hợp vé sai, không tồn tại (Màu đỏ Invalid)
      else {
        Alert.alert('❌ Invalid', result.message, [
          {
            text: 'OK',
            onPress: () => {
              setTicketCode('');
              setScanned(false);
              ticketInputRef.current?.focus();
            },
          },
        ]);
      }
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Check-in failed');
      setScanned(false);
    }
  };

  const handleManualCheckIn = () => {
    processCheckIn(ticketCode);
  };

  const handleSync = async () => {
    if (!isOnline) {
      Alert.alert('Error', 'No internet connection available for sync');
      return;
    }
    try {
      const stats = await sync();
      Alert.alert('Sync Complete', `Synced: ${stats.success} successful, ${stats.failed} failed`, [
        { text: 'OK', onPress: () => refresh() },
      ]);
    } catch (err) {
      Alert.alert('Sync Error', err instanceof Error ? err.message : 'Sync failed');
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: onLogout },
    ]);
  };

  // Màn hình chờ nếu quyền Camera đang được truy vấn
  if (!permission) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#27ae60" />
      </View>
    );
  }

  // Gợi ý cấp quyền nếu nhân viên từ chối truy cập máy ảnh
  if (!permission.granted) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.permissionText}>SOLARIS yêu cầu quyền truy cập Camera để soát vé.</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Cấp quyền Camera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitle}>
              <Text style={styles.title}>Check-in</Text>
              <View style={[styles.statusBadge, { backgroundColor: isOnline ? '#27ae60' : '#f39c12' }]}>
                <Text style={styles.statusText}>{isOnline ? '🟢 Online' : '🟡 Offline'}</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <Text style={styles.logoutButtonText}>Logout</Text>
            </TouchableOpacity>
          </View>

          {/* Staff Info */}
          <View style={styles.userInfo}>
            <Text style={styles.userInfoLabel}>Staff:</Text>
            <Text style={styles.userInfoValue}>{user?.name || 'Unknown'}</Text>
          </View>

          {/* 📸 CAMERA SCANNER SECTION (MỚI BỔ SUNG) */}
          <View style={styles.cameraSection}>
            <Text style={styles.sectionTitle}>Scan QR Code via Camera</Text>
            <View style={styles.cameraWrapper}>
              <CameraView
                style={StyleSheet.absoluteFillObject}
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }} // Chỉ tập trung quét mã QR
                onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
              />
              {/* Khung ngắm giả lập ở tâm máy ảnh cho đẹp mắt */}
              <View style={styles.overlayScanner}>
                <View style={styles.scanTargetFrame} />
              </View>
              {scanned && (
                <View style={styles.scanningLockedOverlay}>
                  <ActivityIndicator size="small" color="#fff" style={{ marginBottom: 4 }} />
                  <Text style={styles.lockedText}>Processing...</Text>
                </View>
              )}
            </View>
          </View>

          {/* Ticket Manual Input */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Manual Entry</Text>
            <TextInput
              ref={ticketInputRef}
              style={styles.ticketInput}
              placeholder="Enter ticket code manually"
              placeholderTextColor="#999"
              value={ticketCode}
              onChangeText={setTicketCode}
              onSubmitEditing={handleManualCheckIn}
              editable={!isProcessing}
            />
            <TouchableOpacity
              style={[styles.checkInButton, isProcessing && styles.buttonDisabled]}
              onPress={handleManualCheckIn}
              disabled={isProcessing}
            >
              {isProcessing ? <ActivityIndicator color="#fff" /> : <Text style={styles.checkInButtonText}>Check In</Text>}
            </TouchableOpacity>
          </View>

          {/* Statistics */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Today's Stats</Text>
            {statsLoading ? (
              <ActivityIndicator size="small" color="#3498db" />
            ) : stats ? (
              <View style={styles.statsGrid}>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{stats.checkedIn}</Text>
                  <Text style={styles.statLabel}>Checked In</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{stats.total}</Text>
                  <Text style={styles.statLabel}>Total Tickets</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{stats.pending}</Text>
                  <Text style={styles.statLabel}>Pending Sync</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{stats.checkInRate}%</Text>
                  <Text style={styles.statLabel}>Check-in Rate</Text>
                </View>
              </View>
            ) : (
              <Text style={styles.emptyText}>No data available</Text>
            )}
          </View>

          {/* Sync Section */}
          {isOnline && stats && stats.pending > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Pending Sync</Text>
              
              {/* Bỏ hoàn toàn phần styles.syncInfo kèm dấu phẩy thừa ở đây */}
              <Text style={styles.syncInfo}>
                {`${stats.pending} records waiting to be synced to server.`}
              </Text>
              
              <TouchableOpacity
                style={[styles.syncButton, isSyncing && styles.buttonDisabled]}
                onPress={handleSync}
                disabled={isSyncing}
              >
                {isSyncing ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.syncButtonText}>Sync Now ({stats.pending})</Text>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* Last Result & Errors */}
          {lastResult && (
            <View style={[styles.resultContainer, { backgroundColor: lastResult.status === 'ACCEPTED' ? '#d4edda' : lastResult.status === 'DUPLICATE' ? '#fff3cd' : '#f8d7da' }]}>
              <Text style={[styles.resultText, { color: lastResult.status === 'ACCEPTED' ? '#155724' : lastResult.status === 'DUPLICATE' ? '#856404' : '#721c24' }]}>
                {lastResult.status === 'ACCEPTED' ? '✅' : lastResult.status === 'DUPLICATE' ? '⚠️' : '❌'} {lastResult.message}
              </Text>
            </View>
          )}

          {error && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>❌ {error}</Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  keyboardAvoidingView: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: 16 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#f5f5f5' },
  permissionText: { fontSize: 16, textAlign: 'center', color: '#2c3e50', marginBottom: 20, fontWeight: '500' },
  permissionButton: { backgroundColor: '#27ae60', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8 },
  permissionButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, backgroundColor: '#fff', padding: 16, borderRadius: 8 },
  headerTitle: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#2c3e50' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  statusText: { color: '#fff', fontWeight: '600', fontSize: 12 },
  logoutButton: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#e74c3c', borderRadius: 6 },
  logoutButtonText: { color: '#fff', fontWeight: '600' },
  userInfo: { backgroundColor: '#ecf0f1', padding: 12, borderRadius: 8, marginBottom: 16, flexDirection: 'row' },
  userInfoLabel: { color: '#7f8c8d', fontWeight: '600', marginRight: 8 },
  userInfoValue: { color: '#2c3e50', fontWeight: '600', flex: 1 },
  cameraSection: { backgroundColor: '#fff', borderRadius: 8, padding: 16, marginBottom: 16 },
  cameraWrapper: { height: 260, borderRadius: 8, overflow: 'hidden', position: 'relative', backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  overlayScanner: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.2)' },
  scanTargetFrame: { width: 160, height: 160, borderWidth: 3, borderColor: '#27ae60', borderRadius: 12, backgroundColor: 'transparent' },
  scanningLockedOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  lockedText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  section: { backgroundColor: '#fff', borderRadius: 8, padding: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#2c3e50', marginBottom: 12 },
  ticketInput: { borderWidth: 2, borderColor: '#bdc3c7', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, marginBottom: 12, fontWeight: '600', color: '#2c3e50' },
  checkInButton: { backgroundColor: '#27ae60', borderRadius: 8, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  checkInButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  buttonDisabled: { backgroundColor: '#95a5a6' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: { flex: 1, minWidth: '45%', backgroundColor: '#ecf0f1', borderRadius: 8, padding: 12, alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: 'bold', color: '#3498db', marginBottom: 4 },
  statLabel: { fontSize: 11, color: '#7f8c8d', textAlign: 'center' },
  emptyText: { textAlign: 'center', color: '#95a5a6', paddingVertical: 20 },
  syncInfo: { color: '#f39c12', fontSize: 14, marginBottom: 12, fontWeight: '600' },
  syncButton: { backgroundColor: '#f39c12', borderRadius: 8, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  syncButtonText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  resultContainer: { borderRadius: 8, padding: 12, marginBottom: 16 },
  resultText: { fontSize: 14, fontWeight: '600' },
  errorContainer: { backgroundColor: '#f8d7da', borderRadius: 8, padding: 12, marginBottom: 16 },
  errorText: { color: '#721c24', fontSize: 14, fontWeight: '600' },
});

export default CheckinScreen;