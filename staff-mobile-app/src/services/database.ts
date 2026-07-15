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
  private initPromise: Promise<void> | null = null;

  // ======================== INITIALIZE DATABASE (SAFE) =======================
  async initialize(): Promise<void> {
    // Nếu đang có một tiến trình khởi tạo đang chạy, trả về promise đó luôn để tránh chạy song song
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = (async () => {
      try {
        if (this.db) return; // Nếu đã mở rồi thì bỏ qua

        console.log('💾 [SOLARIS] Đang mở kết nối SQLite...');
        this.db = await SQLite.openDatabaseAsync('solaris_checkin.db');
        
        // Gom toàn bộ câu lệnh tạo bảng vào 1 lần exec duy nhất
        await this.db.execAsync(`
          PRAGMA journal_mode = WAL;
          PRAGMA synchronous = NORMAL;

          CREATE TABLE IF NOT EXISTS tickets (
            ticket_code TEXT PRIMARY KEY,
            is_checked_in INTEGER DEFAULT 0,
            concert_id TEXT
          );

          CREATE TABLE IF NOT EXISTS checkin_events (
            id TEXT PRIMARY KEY,
            ticket_code TEXT,
            scanned_at TEXT,
            device_id TEXT,
            concert_id TEXT,
            result TEXT,
            reason TEXT,
            sync_status INTEGER DEFAULT 0
          );

          CREATE TABLE IF NOT EXISTS sync_batches (
            id TEXT PRIMARY KEY,
            concert_id TEXT,
            total_records INTEGER,
            synced_at TEXT
          );
        `);

        console.log('📋 [SOLARIS] Khởi tạo các bảng Database thành công.');
      } catch (error) {
        this.initPromise = null; // Reset để có thể thử lại nếu lỗi
        console.error('💥 Khởi tạo SQLite thất bại:', error);
        throw error;
      }
    })();

    return this.initPromise;
  }

  // Hàm rào chắn an toàn: Đảm bảo DB đã mở xong trước khi đọc/ghi
  private async ensureDbReady(): Promise<SQLite.SQLiteDatabase> {
    if (!this.db) {
      await this.initialize();
    }
    if (!this.db) {
      throw new Error('Database không thể khởi tạo thành công.');
    }
    return this.db;
  }

  // ======================== TICKETS MANAGEMENT =======================
  async getTicket(ticketCode: string): Promise<TicketLocal | null> {
    const db = await this.ensureDbReady();
    return await db.getFirstAsync<TicketLocal>(
      'SELECT * FROM tickets WHERE ticket_code = ?',
      [ticketCode]
    );
  }

  async markTicketAsCheckedIn(ticketCode: string): Promise<void> {
    const db = await this.ensureDbReady();
    await db.runAsync(
      'UPDATE tickets SET is_checked_in = 1 WHERE ticket_code = ?',
      [ticketCode]
    );
  }

  async preloadTickets(concertId: string, tickets: any[]): Promise<void> {
    const db = await this.ensureDbReady();

    try {
      // 1. Xóa dữ liệu cũ của sự kiện này trước khi nạp mới
      await db.runAsync('DELETE FROM tickets WHERE concert_id = ?', [concertId]);

      if (tickets.length === 0) return;

      // 2. Sử dụng Transaction để gom toàn bộ các lệnh thực thi ghi vào bộ nhớ đệm
      await db.withTransactionAsync(async () => {
        for (const ticket of tickets) {
          const code = ticket.qr_token_hash || ticket.ticket_code;
          const isCheckedIn = ticket.is_checked_in ? 1 : 0;

          // 🟢 DÙNG THUẦN TÚY runAsync: Tuyệt đối không gọi prepareAsync ở bất kỳ đâu nữa
          await db.runAsync(
            'INSERT OR REPLACE INTO tickets (ticket_code, is_checked_in, concert_id) VALUES (?, ?, ?)',
            [code, isCheckedIn, concertId]
          );
        }
      });

      console.log(`📥 [SOLARIS] Đã nạp an toàn và thành công ${tickets.length} vé vào SQLite local.`);
    } catch (error) {
      console.error('💥 Lỗi nghiêm trọng khi thực thi Preload với SQLite:', error);
      throw error;
    }
  }

  // ======================== CHECK-IN LOGS MANAGEMENT =======================
  async createCheckInLog(
    id: string,
    ticketCode: string,
    scannedAt: string,
    deviceId: string,
    concertId: string,
    result: string,
    reason: string,
    syncStatus: number = 0
  ): Promise<void> {
    const db = await this.ensureDbReady();
    await db.runAsync(
      `INSERT INTO checkin_events (id, ticket_code, scanned_at, device_id, concert_id, result, reason, sync_status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, ticketCode, scannedAt, deviceId, concertId, result, reason, syncStatus]
    );
  }

  async getPendingCheckIns(): Promise<CheckInLogLocal[]> {
    const db = await this.ensureDbReady();
    return await db.getAllAsync<CheckInLogLocal>(
      'SELECT * FROM checkin_events WHERE sync_status = 0'
    );
  }

  async markCheckInAsSynced(ticketCode: string): Promise<void> {
    const db = await this.ensureDbReady();
    await db.runAsync(
      'UPDATE checkin_events SET sync_status = 1 WHERE ticket_code = ?',
      [ticketCode]
    );
  }

  async saveSyncBatch(id: string, concertId: string, totalRecords: number): Promise<void> {
    const db = await this.ensureDbReady();
    await db.runAsync(
      'INSERT INTO sync_batches (id, concert_id, total_records, synced_at) VALUES (?, ?, ?, ?)',
      [id, concertId, totalRecords, new Date().toISOString()]
    );
  }

  async getCheckInStats(concertId: string): Promise<any> {
    const db = await this.ensureDbReady();

    const totalTickets = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM tickets WHERE concert_id = ?', [concertId]
    );
    const checkedInTickets = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM tickets WHERE concert_id = ? AND is_checked_in = 1', [concertId]
    );
    const pendingLogs = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM checkin_events WHERE sync_status = 0'
    );

    return {
      total: totalTickets?.count || 0,
      checkedIn: checkedInTickets?.count || 0,
      pending: pendingLogs?.count || 0,
    };
  }

  async clearConcertData(concertId: string): Promise<void> {
    const db = await this.ensureDbReady();
    await db.runAsync('DELETE FROM tickets WHERE concert_id = ?', [concertId]);
    await db.runAsync('DELETE FROM checkin_events WHERE concert_id = ?', [concertId]);
  }

  getDb(): SQLite.SQLiteDatabase | null {
    return this.db;
  }
}

const databaseServiceInstance = new DatabaseService();
export default databaseServiceInstance;