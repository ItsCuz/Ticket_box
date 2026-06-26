import { v4 as uuidv4 } from 'uuid';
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

class CheckinService {
  private syncInProgress = false;

  // ======================== OFFLINE CHECK-IN =======================
  async offlineCheckIn(params: OfflineCheckInParams): Promise<CheckInResult> {
    const { ticketCode, deviceId, scannedAt, concertId } = params;

    try {
      // Bước 1: Đối soát vé trong SQLite local
      const ticket = await databaseService.getTicket(ticketCode);

      if (!ticket) {
        // Ghi nhận log INVALID ngoại tuyến
        await databaseService.saveCheckInLog({
          id: uuidv4(),
          ticket_code: ticketCode,
          scanned_at: scannedAt,
          device_id: deviceId,
          result: 'INVALID',
          reason: 'Mã vé không tìm thấy trong DB local của thiết bị',
          sync_status: 0,
          concert_id: concertId
        });

        return {
          status: 'INVALID',
          message: 'Vé không tồn tại trên thiết bị soát vé!',
          ticketCode,
          timestamp: scannedAt,
        };
      }

      // Bước 2: Kiểm tra trùng lặp (First-to-Scan Wins local)
      if (ticket.is_checked_in === 1) {
        await databaseService.saveCheckInLog({
          id: uuidv4(),
          ticket_code: ticketCode,
          scanned_at: scannedAt,
          device_id: deviceId,
          result: 'DUPLICATE',
          reason: 'Vé đã được quét chấp thuận trước đó trên thiết bị này',
          sync_status: 0,
          concert_id: concertId
        });

        return {
          status: 'DUPLICATE',
          message: 'Cảnh báo! Vé này đã được quét vào cửa trước đó.',
          ticketCode,
          timestamp: scannedAt,
        };
      }

      // Bước 3: Đánh dấu quét thành công tạm thời trong SQLite local
      await databaseService.updateTicketStatus(ticketCode, 1);
      
      await databaseService.saveCheckInLog({
        id: uuidv4(),
        ticket_code: ticketCode,
        scanned_at: scannedAt,
        device_id: deviceId,
        result: 'ACCEPTED',
        reason: 'Hợp lệ ngoại tuyến',
        sync_status: 0,
        concert_id: concertId
      });

      return {
        status: 'ACCEPTED',
        message: 'Vé hợp lệ! Mời khách vào cửa.',
        ticketCode,
        timestamp: scannedAt,
      };
    } catch (error: any) {
      console.error('Lỗi check-in offline:', error);
      return {
        status: 'ERROR',
        message: error.message || 'Lỗi phần cứng thiết bị',
        ticketCode,
        timestamp: scannedAt,
      };
    }
  }
  // ======================== ONLINE CHECK-IN =======================
  async onlineCheckIn(ticketCode: string): Promise<CheckInResult> {
    try {
      const timestamp = new Date().toISOString();
      // Gọi trực tiếp đến API Gateway của backend
      const response = await apiService.onlineCheckIn({
        ticket_code: ticketCode,
        scanned_at: timestamp
      });

      return {
        status: response.success ? 'ACCEPTED' : 'INVALID',
        message: response.message || 'Vé hợp lệ! Mời khách vào cửa.',
        ticketCode,
        timestamp,
      };
    } catch (error: any) {
      console.error('Lỗi check-in online:', error);
      return {
        status: 'ERROR',
        message: error.response?.data?.message || 'Mã vé không hợp lệ hoặc lỗi kết nối!',
        ticketCode,
        timestamp: new Date().toISOString(),
      };
    }
  }


  // ======================== DATA SYNCHRONIZATION =======================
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

      const pendingLogs = await databaseService.getPendingCheckInLogs(concertId);

      if (pendingLogs.length === 0) {
        console.log('✅ Hệ thống sạch! Không có dữ liệu offline cần sync.');
        return { success: 0, failed: 0, processed: 0 };
      }

      console.log(`🚀 Bắt đầu chia lô đồng bộ ${pendingLogs.length} bản ghi ngoại tuyến...`);

      const batchSize = 50;
      for (let i = 0; i < pendingLogs.length; i += batchSize) {
        const chunk = pendingLogs.slice(i, i + batchSize);
        const syncBatchId = uuidv4();

        // Đóng gói cấu trúc Object Payload bọc mảng khớp 100% với DTO Backend mới
        const payload = {
          sync_batch_id: syncBatchId,
          device_id: deviceId,
          records: chunk.map(log => ({
            ticket_code: log.ticket_code, // Đồng nhất sử dụng trường chuỗi text mã QR
            scanned_at: log.scanned_at,
            device_id: deviceId
          }))
        };

        try {
          const response = await apiService.syncCheckInLogs(payload);

          if (response && response.results) {
            const ticketCodesSynced: string[] = [];
            
            for (const res of response.results) {
              ticketCodesSynced.push(res.ticket_id); // Đối sánh ngược lại khóa ticket_code local
            }

            if (ticketCodesSynced.length > 0) {
              await databaseService.markLogsAsSynced(ticketCodesSynced);
              successCount += ticketCodesSynced.length;
            }
          }
        } catch (apiError) {
          console.error(`❌ Đồng bộ thất bại tại phân đoạn lô ${syncBatchId}:`, apiError);
          const failedCodes = chunk.map(log => log.ticket_code);
          await databaseService.markLogsAsFailed(failedCodes);
          failedCount += chunk.length;
        }
      }

      // Cập nhật lại bộ đếm trên UI thông qua Zustand Store công khai
      const latestStats = await databaseService.getCheckInStats(concertId);
      useCheckinStore.getState().setPendingCheckIns(latestStats.pending);
      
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
      useAuthStore.getState().setTimeOffset(response.time_offset);
      return response.time_offset;
    } catch (error) {
      console.error('Lỗi hiệu chuẩn thời gian:', error);
      return 0;
    }
  }

  async getCheckInStats(concertId: string): Promise<any> {
    return await databaseService.getCheckInStats(concertId);
  }

  async preloadTickets(concertId: string): Promise<boolean> {
    try {
      console.log(`📥 Tải dữ liệu trước cho sự kiện ${concertId}...`);
      const response = await apiService.preloadTickets(concertId);
      await databaseService.preloadTickets(concertId, response.tickets);
      return true;
    } catch (error) {
      console.error('Lỗi Preload dữ liệu:', error);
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

export default new CheckinService();