import * as SQLite from 'expo-sqlite';

interface TicketLocal {
  ticket_code: string;
  is_checked_in: number;
  concert_id: string;
}

interface CheckInLogLocal {
  id: string;
  ticket_code: string;
  scanned_at: string;
  device_id: string;
  concert_id: string;
  result: string;
  reason: string;
  sync_status: number;
}

class DatabaseService {
  private db: SQLite.SQLiteDatabase | null = null;

  // ======================== INITIALIZE DATABASE =======================
  async initialize(): Promise<void> {
    try {
      this.db = await SQLite.openDatabaseAsync('solaris_checkin.db');
      
      // Tạo bảng lưu trữ vé cục bộ
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS tickets (
          ticket_code TEXT PRIMARY KEY,
          is_checked_in INTEGER DEFAULT 0,
          concert_id TEXT
        );
      `);

      // Tạo bảng lưu trữ nhật ký quét vé (logs)
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS checkin_logs (
          id TEXT PRIMARY KEY,
          ticket_code TEXT,
          scanned_at TEXT,
          device_id TEXT,
          concert_id TEXT,
          result TEXT,
          reason TEXT,
          sync_status INTEGER DEFAULT 0
        );
      `);

      // Tạo bảng quản lý các lô đồng bộ (sync batches)
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS sync_batches (
          id TEXT PRIMARY KEY,
          concert_id TEXT,
          total_records INTEGER,
          synced_at TEXT
        );
      `);

      console.log('📋 Database tables created successfully');
      console.log('💾 Database initialized successfully');
    } catch (error) {
      console.error('💥 Khởi tạo SQLite thất bại:', error);
      throw error;
    }
  }

  // ======================== TICKETS MANAGEMENT =======================
  async getTicket(ticketCode: string): Promise<TicketLocal | null> {
    if (!this.db) return null;
    return await this.db.getFirstAsync<TicketLocal>(
      'SELECT * FROM tickets WHERE ticket_code = ?',
      [ticketCode]
    );
  }

  async markTicketAsCheckedIn(ticketCode: string): Promise<void> {
    if (!this.db) return;
    await this.db.runAsync(
      'UPDATE tickets SET is_checked_in = 1 WHERE ticket_code = ?',
      [ticketCode]
    );
  }

  async preloadTickets(concertId: string, tickets: any[]): Promise<void> {
    if (!this.db) return;

    // Xóa dữ liệu cũ của sự kiện này trước khi nạp mới
    await this.db.runAsync('DELETE FROM tickets WHERE concert_id = ?', [concertId]);

    // Tiến hành nạp lô dữ liệu mới tối ưu hiệu năng
    for (const ticket of tickets) {
      await this.db.runAsync(
        'INSERT OR REPLACE INTO tickets (ticket_code, is_checked_in, concert_id) VALUES (?, ?, ?)',
        [ticket.qr_token_hash || ticket.ticket_code, ticket.is_checked_in ? 1 : 0, concertId]
      );
    }
    console.log(`📥 Đã nạp thành công ${tickets.length} vé vào SQLite local.`);
  }

  // ======================== CHECK-IN LOGS MANAGEMENT =======================
  async createCheckInLog(
    id: string,
    ticketCode: string,
    scannedAt: string,
    deviceId: string,
    concertId: string,
    result: string,
    reason: string
  ): Promise<void> {
    if (!this.db) return;
    await this.db.runAsync(
      `INSERT INTO checkin_logs (id, ticket_code, scanned_at, device_id, concert_id, result, reason, sync_status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
      [id, ticketCode, scannedAt, deviceId, concertId, result, reason]
    );
  }

  async getPendingCheckIns(): Promise<CheckInLogLocal[]> {
    if (!this.db) return [];
    return await this.db.getAllAsync<CheckInLogLocal>(
      'SELECT * FROM checkin_logs WHERE sync_status = 0'
    );
  }

  async markCheckInAsSynced(ticketCode: string): Promise<void> {
    if (!this.db) return;
    await this.db.runAsync(
      'UPDATE checkin_logs SET sync_status = 1 WHERE ticket_code = ?',
      [ticketCode]
    );
  }

  async saveSyncBatch(id: string, concertId: string, totalRecords: number): Promise<void> {
    if (!this.db) return;
    await this.db.runAsync(
      'INSERT INTO sync_batches (id, concert_id, total_records, synced_at) VALUES (?, ?, ?, ?)',
      [id, concertId, totalRecords, new Date().toISOString()]
    );
  }

  async getCheckInStats(concertId: string): Promise<any> {
    if (!this.db) return { total: 0, checkedIn: 0, pending: 0 };

    const totalTickets = await this.db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM tickets WHERE concert_id = ?', [concertId]
    );
    const checkedInTickets = await this.db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM tickets WHERE concert_id = ? AND is_checked_in = 1', [concertId]
    );
    const pendingLogs = await this.db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM checkin_logs WHERE sync_status = 0'
    );

    return {
      total: totalTickets?.count || 0,
      checkedIn: checkedInTickets?.count || 0,
      pending: pendingLogs?.count || 0,
    };
  }

  async clearConcertData(concertId: string): Promise<void> {
    if (!this.db) return;
    await this.db.runAsync('DELETE FROM tickets WHERE concert_id = ?', [concertId]);
    await this.db.runAsync('DELETE FROM checkin_logs WHERE concert_id = ?', [concertId]);
  }

  getDb(): SQLite.SQLiteDatabase | null {
    return this.db;
  }
}

// 🟢 KHỞI TẠO THỰC THỂ DUY NHẤT VÀ EXPORT DEFAULT SẠCH SẼ
const databaseServiceInstance = new DatabaseService();
export default databaseServiceInstance;