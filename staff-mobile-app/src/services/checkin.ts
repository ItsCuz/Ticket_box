import databaseService from './database'; 
import apiService from './api';
import { useCheckinStore, useAuthStore } from '../store/store'; 

interface CheckInResult {
  status: 'ACCEPTED' | 'DUPLICATE' | 'INVALID' | 'ERROR';
  message: string;
  ticketCode: string;
  timestamp: string;
}

interface OfflineCheckInParams {
  ticketCode: string;
  deviceId: string;
  scannedAt: string;
  concertId: string;
}
const generateLocalLogId = () => {
  return 'log_' + Date.now() + '_' + Math.random().toString(36).substring(2, 11);
};

const generatePureJsUuid = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};
class CheckinService {
  private syncInProgress = false;

  // ======================== OFFLINE CHECK-IN =======================
  async offlineCheckIn(params: OfflineCheckInParams): Promise<CheckInResult> {
    const { ticketCode, deviceId, scannedAt, concertId } = params;

  try {
    const ticket = await databaseService.getTicket(ticketCode);

    // 🟢 BỔ SUNG LOG DEBUG: Xem dữ liệu thực tế chạy trong SQLite và App
      console.log('━━━━━━━━━━━━━ [DEBUG OFFLINE] ━━━━━━━━━━━━━');
      console.log('1. Mã QR quét được: ', ticketCode);
      console.log('2. Dữ liệu vé trong SQLite: ', ticket);
      console.log('3. Concert ID từ App gửi xuống: ', concertId);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

      const isSameConcert = ticket && 
      String(ticket.concert_id).trim().toLowerCase() === String(concertId).trim().toLowerCase();

    if (!ticket || !isSameConcert) {
      await databaseService.createCheckInLog(
        generateLocalLogId(),
        ticketCode,
        scannedAt,
        deviceId,
        concertId,
        'INVALID',
        'Mã vé không thuộc sự kiện hiện tại của thiết bị'
      );

      return {
        status: 'INVALID',
        message: 'Vé không thuộc sự kiện này!',
        ticketCode,
        timestamp: scannedAt,
      };
    }

      if (ticket.is_checked_in === 1) {
        await databaseService.createCheckInLog(
          generateLocalLogId(),
          ticketCode,
          scannedAt,
          deviceId,
          concertId,
          'DUPLICATE',
          'Vé đã được quét chấp thuận trước đó trên thiết bị này'
        );

        return {
          status: 'DUPLICATE',
          message: 'Cảnh báo! Vé này đã được quét vào cửa trước đó.',
          ticketCode,
          timestamp: scannedAt,
        };
      }

      await databaseService.markTicketAsCheckedIn(ticketCode);
      
      await databaseService.createCheckInLog(
        generateLocalLogId(),
        ticketCode,
        scannedAt,
        deviceId,
        concertId,
        'ACCEPTED',
        'Hợp lệ ngoại tuyến'
      );

      return {
        status: 'ACCEPTED',
        message: 'Vé hợp lệ! Mời khách vào cửa.',
        ticketCode,
        timestamp: scannedAt,
      };
    } catch (error: any) {
      console.error('Lỗi check-in offline:', error);
      return {
        status: 'INVALID',
        message: error?.message || 'Mất kết nối tới máy chủ API (Hãy kiểm tra WiFi/IP Backend)!',
        ticketCode,
        timestamp: scannedAt,
      };
    }
  }

  // ======================== ONLINE CHECK-IN =======================
  // ĐÃ SỬA: Đồng bộ tham số truyền vào API và bổ sung thiết bị quét an toàn
  async onlineCheckIn(ticketCode: string): Promise<CheckInResult> {
    try {
      const timestamp = new Date().toISOString();
      const deviceId = await apiService.getStoredDeviceId() || 'unknown-device';
      
      const response = await apiService.onlineCheckIn(ticketCode, timestamp, deviceId);
      let finalStatus: 'ACCEPTED' | 'DUPLICATE' | 'INVALID' = 'INVALID';

      if (response.success) {
        finalStatus = 'ACCEPTED';
        try {
          await databaseService.markTicketAsCheckedIn(ticketCode);
          
          // THÊM: Ghi lại lịch sử quét thành công vào SQLite
          const concertId = await apiService.getStoredConcertId() || 'unknown';
          await databaseService.createCheckInLog(
            generateLocalLogId(),
            ticketCode,
            timestamp,
            deviceId,
            concertId,
            'ACCEPTED',
            response.message || 'Hợp lệ trực tuyến',
            1 // syncStatus = 1 vì đã đồng bộ trực tiếp lên server thành công
          );

          console.log(`🎟️ [SOLARIS] Đã đồng bộ trạng thái quét Online thành công xuống SQLite cho vé: ${ticketCode}`);
        } catch (dbError) {
          console.warn('⚠️ Không thể cập nhật nhanh vào SQLite local:', dbError);
        }
      } else if (response.message && (response.message.includes('quét vào cửa trước đó') || response.message.includes('đã được quét'))) {
        finalStatus = 'DUPLICATE'; // Khớp màu vàng cảnh báo trùng vé trên UI
      }

      return {
        status: finalStatus,
        message: response.message || 'Xử lý trực tuyến hoàn tất',
        ticketCode,
        timestamp,
      };
    } catch (error: any) {
      console.error('Lỗi check-in online:', error);
      return {
        status: 'INVALID',
      message: error?.message || 'Mã vé không hợp lệ hoặc không thuộc sự kiện này!',
      ticketCode,
      timestamp: new Date().toISOString(),
      };
    }
  }

  // ======================== DATA SYNCHRONIZATION =======================
  // ĐÃ SỬA: Cải tiến tốc độ thực thi I/O bằng cách gom các tác vụ ghi SQLite
  async syncCheckInLogs(): Promise<{ success: number; failed: number; processed: number }> {
    if (this.syncInProgress) {
      console.log('⏳ Tiến trình đồng bộ đang chạy, bỏ qua yêu cầu gộp trùng.');
      return { success: 0, failed: 0, processed: 0 };
    }

    this.syncInProgress = true;
    let successCount = 0;
    let failedCount = 0;

    try {
      const concertId = await apiService.getStoredConcertId();
      const deviceId = await apiService.getStoredDeviceId();

      if (!concertId || !deviceId) {
        throw new Error('Thiếu thông tin cấu hình Concert ID hoặc Device ID.');
      }

      const pendingLogs = await databaseService.getPendingCheckIns();

      if (pendingLogs.length === 0) {
        console.log('✅ Hệ thống sạch! Không có dữ liệu offline cần sync.');
        return { success: 0, failed: 0, processed: 0 };
      }

      console.log(`🚀 Bắt đầu chia lô đồng bộ ${pendingLogs.length} bản ghi ngoại tuyến...`);

      const batchSize = 50;
      for (let i = 0; i < pendingLogs.length; i += batchSize) {
        const chunk = pendingLogs.slice(i, i + batchSize);
        const syncBatchId = generatePureJsUuid();

        const payload = {
          sync_batch_id: syncBatchId,
          device_id: deviceId,
          records: chunk.map(log => ({
            ticket_code: log.ticket_code, 
            scanned_at: log.scanned_at,
            device_id: deviceId,
            mode: 'OFFLINE_SYNC'
          }))
        };

        try {
          const response = await apiService.syncCheckInLogs(payload);

          if (response && response.results) {
            for (const res of response.results) {
              if (res.result !== 'ERROR') {
                await databaseService.markCheckInAsSynced(res.qr_token_hash);
                successCount++;
              } else {
                failedCount++;
              }
            }
            
            await databaseService.saveSyncBatch(syncBatchId, concertId, chunk.length);
          }
        } catch (apiError) {
          console.error(`❌ Đồng bộ thất bại tại phân đoạn lô ${syncBatchId}:`, apiError);
          failedCount += chunk.length;
        }
      }

      const latestStats = await databaseService.getCheckInStats(concertId);
      const storeState = useCheckinStore.getState() as any;
      if (storeState && typeof storeState.setPendingCheckIns === 'function') {
        storeState.setPendingCheckIns(latestStats.pending);
      }
      
      return {
        processed: pendingLogs.length,
        success: successCount,
        failed: failedCount
      };
    } catch (error) {
      console.error('💥 Lỗi nghiêm trọng tiến trình Sync:', error);
      throw error;
    } finally {
      this.syncInProgress = false;
    }
  }

  // ======================== TIME OFFSET CALIBRATION =======================
  async calibrateTimeOffset(): Promise<number> {
    try {
      const response = await apiService.calibrateTimeOffset();
      const authState = useAuthStore.getState() as any;
      if (authState && typeof authState.setTimeOffset === 'function') {
        authState.setTimeOffset(response.time_offset);
      }
      return response.time_offset;
    } catch (error) {
      console.error('Lỗi hiệu chuẩn thời gian:', error);
      return 0;
    }
  }

  async getCheckInStats(concertId: string): Promise<any> {
    return await databaseService.getCheckInStats(concertId);
  }

  // ======================== PRELOAD TICKETS DATA =======================
  // ĐÃ SỬA: Loại bỏ ép cứng ID cố định để mở rộng quy mô đa sự kiện linh hoạt
  async preloadTickets(concertId: string): Promise<boolean> {
    // Sử dụng ID mặc định phục vụ môi trường thử nghiệm nếu tham số truyền vào trống
    const activeConcertId = concertId || 'a112f6d4-d832-4cf1-8157-c80ca3fa5d1a'; 

    try {
      if (typeof (useCheckinStore as any).setState === 'function') {
        (useCheckinStore as any).setState({ currentConcertId: activeConcertId });
      }
      
      apiService.getApiClient().defaults.headers.common['Concert-ID'] = activeConcertId; 
  
      // Dòng ghi SecureStore phía dưới là bất đồng bộ nên vẫn giữ lại await chuẩn xác
      await require('expo-secure-store').setItemAsync('concert_id', activeConcertId);
      
      console.log(`📌 [SOLARIS] Đã cập nhật SecureStore đồng bộ theo ID Preload: ${activeConcertId}`);
    } catch (storeError) {
      console.warn('⚠️ Không gán được Store ngầm, chạy tiếp luồng API.');
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

    if (!uuidRegex.test(activeConcertId)) {
      console.warn(`⚠️ [SOLARIS] concert_id sai định dạng UUID: "${activeConcertId}"`);
      return false; 
    }

    try {
      const response = await apiService.preloadTickets(activeConcertId); 
      if (response) {
        let ticketsArray: any[] = [];

        // Bóc tách mảng linh hoạt theo cấu hình chuẩn hóa phản hồi từ NestJS
        if (Array.isArray(response)) {
          ticketsArray = response;
        } else if (response.tickets && Array.isArray(response.tickets)) {
          ticketsArray = response.tickets;
        } else if (response.data && Array.isArray(response.data.tickets)) {
          ticketsArray = response.data.tickets;
        }

        await databaseService.preloadTickets(activeConcertId, ticketsArray);
        // 🟢 THÊM ĐOẠN NÀY ĐỂ XEM DỮ LIỆU LOCAL
        try {
          const db = await (databaseService as any).ensureDbReady();
          const localTickets = await db.getAllAsync('SELECT * FROM tickets');
          console.log('📊 [DANH SÁCH VÉ THỰC TẾ TRONG SQLITE LOCAL]:');
          console.log(JSON.stringify(localTickets, null, 2));
        } catch (dbErr) {
          console.log('Không thể đọc bảng tickets local:', dbErr);
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error('Lỗi khi tải trước dữ liệu vé:', error);
      return false;
    }
  }

  isSyncInProgress(): boolean {
    return this.syncInProgress;
  }

  async clearConcertData(concertId: string): Promise<void> {
    await databaseService.clearConcertData(concertId);
  }
}

const checkinServiceInstance = new CheckinService();
export default checkinServiceInstance;