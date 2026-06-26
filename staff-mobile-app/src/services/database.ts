import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';

class DatabaseService {
  private db: SQLite.Database | null = null;
  private dbName = 'ticketbox_staff.db';

  async initialize(): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        // Web implementation would use indexedDB
        console.log('SQLite not available on web, using mock');
        return;
      }

      this.db = await SQLite.openDatabaseAsync(this.dbName);
      await this.createTables();
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Database initialization failed:', error);
      throw error;
    }
  }

  private async createTables(): Promise<void> {
    if (!this.db) return;

    try {
      // Table: Local Tickets (Pre-loaded valid tickets for offline matching)
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS LocalTickets (
          ticket_code TEXT PRIMARY KEY,
          is_checked_in INTEGER DEFAULT 0,
          seat_code TEXT,
          ticket_type TEXT,
          concert_id TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        
        CREATE INDEX IF NOT EXISTS idx_concert_id ON LocalTickets(concert_id);
        CREATE INDEX IF NOT EXISTS idx_is_checked_in ON LocalTickets(is_checked_in);
      `);

      // Table: Local Check-in Logs (Pending sync)
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS LocalCheckInLogs (
          id TEXT PRIMARY KEY,
          ticket_code TEXT NOT NULL UNIQUE,
          scanned_at TEXT NOT NULL,
          device_id TEXT NOT NULL,
          result TEXT DEFAULT 'PENDING',
          reason TEXT,
          sync_status INTEGER DEFAULT 0,
          sync_attempted_at TEXT,
          concert_id TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (ticket_code) REFERENCES LocalTickets(ticket_code) ON DELETE CASCADE
        );
        
        CREATE INDEX IF NOT EXISTS idx_sync_status ON LocalCheckInLogs(sync_status);
        CREATE INDEX IF NOT EXISTS idx_concert_id ON LocalCheckInLogs(concert_id);
      `);

      // Table: Sync Batches (Track synced batches to prevent duplicates)
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS SyncBatches (
          sync_batch_id TEXT PRIMARY KEY,
          concert_id TEXT NOT NULL,
          synced_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          status TEXT DEFAULT 'SUCCESS',
          total_records INTEGER DEFAULT 0
        );
        
        CREATE INDEX IF NOT EXISTS idx_sync_batch_concert ON SyncBatches(concert_id);
      `);

      // Table: Concert Sessions (Track which concert is currently loaded)
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS ConcertSessions (
          id TEXT PRIMARY KEY,
          concert_id TEXT NOT NULL UNIQUE,
          preloaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          total_tickets INTEGER DEFAULT 0,
          synced_tickets INTEGER DEFAULT 0,
          last_sync_at DATETIME
        );
      `);

      console.log('Database tables created successfully');
    } catch (error) {
      console.error('Error creating tables:', error);
      throw error;
    }
  }

  // ======================== LOCAL TICKETS ========================
  async preloadTickets(
    concertId: string,
    tickets: Array<{ ticket_code: string; seat_code?: string; ticket_type?: string }>
  ): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      await this.db.withTransactionAsync(async () => {
        // Clear old tickets for this concert
        await this.db!.runAsync('DELETE FROM LocalTickets WHERE concert_id = ?', [concertId]);

        // Insert new tickets in batches
        const batchSize = 100;
        for (let i = 0; i < tickets.length; i += batchSize) {
          const batch = tickets.slice(i, i + batchSize);

          const placeholders = batch.map(() => '(?, ?, ?, ?, ?)').join(',');
          const values: (string | number)[] = [];

          batch.forEach((t) => {
            values.push(
              t.ticket_code,
              0, // is_checked_in
              t.seat_code || '',
              t.ticket_type || '',
              concertId
            );
          });

          await this.db!.runAsync(
            `INSERT INTO LocalTickets (ticket_code, is_checked_in, seat_code, ticket_type, concert_id)
             VALUES ${placeholders}`,
            values
          );
        }

        // Update session
        await this.db!.runAsync(
          `INSERT OR REPLACE INTO ConcertSessions (id, concert_id, total_tickets, preloaded_at)
           VALUES (?, ?, ?, CURRENT_TIMESTAMP)`,
          [`session_${concertId}`, concertId, tickets.length]
        );

        console.log(`✅ Preloaded ${tickets.length} tickets for concert ${concertId}`);
      });
    } catch (error) {
      console.error('Error preloading tickets:', error);
      throw error;
    }
  }

  async getTicket(ticketCode: string): Promise<any> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      const result = await this.db.getFirstAsync(
        'SELECT * FROM LocalTickets WHERE ticket_code = ?',
        [ticketCode]
      );
      return result || null;
    } catch (error) {
      console.error('Error getting ticket:', error);
      return null;
    }
  }

  async markTicketAsCheckedIn(ticketCode: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      await this.db.runAsync(
        'UPDATE LocalTickets SET is_checked_in = 1, updated_at = CURRENT_TIMESTAMP WHERE ticket_code = ?',
        [ticketCode]
      );
    } catch (error) {
      console.error('Error marking ticket as checked in:', error);
      throw error;
    }
  }

  // ======================== CHECK-IN LOGS ========================
  async createCheckInLog(
    id: string,
    ticketCode: string,
    scannedAt: string,
    deviceId: string,
    concertId: string,
    result: string = 'PENDING',
    reason: string = ''
  ): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      await this.db.runAsync(
        `INSERT INTO LocalCheckInLogs (id, ticket_code, scanned_at, device_id, concert_id, result, reason, sync_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
        [id, ticketCode, scannedAt, deviceId, concertId, result, reason]
      );
    } catch (error) {
      console.error('Error creating check-in log:', error);
      throw error;
    }
  }

  async getPendingCheckIns(): Promise<any[]> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      const results = await this.db.getAllAsync(
        'SELECT * FROM LocalCheckInLogs WHERE sync_status = 0 ORDER BY created_at ASC'
      );
      return results || [];
    } catch (error) {
      console.error('Error getting pending check-ins:', error);
      return [];
    }
  }

  async markCheckInAsSynced(checkInId: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      await this.db.runAsync(
        'UPDATE LocalCheckInLogs SET sync_status = 1, sync_attempted_at = CURRENT_TIMESTAMP WHERE id = ?',
        [checkInId]
      );
    } catch (error) {
      console.error('Error marking check-in as synced:', error);
      throw error;
    }
  }

  async saveSyncBatch(syncBatchId: string, concertId: string, totalRecords: number): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      await this.db.runAsync(
        'INSERT INTO SyncBatches (sync_batch_id, concert_id, total_records, status) VALUES (?, ?, ?, ?)',
        [syncBatchId, concertId, totalRecords, 'SUCCESS']
      );
    } catch (error) {
      console.error('Error saving sync batch:', error);
    }
  }

  // ======================== STATISTICS ========================
  async getCheckInStats(concertId: string): Promise<any> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      const totalTickets = await this.db.getFirstAsync(
        'SELECT COUNT(*) as count FROM LocalTickets WHERE concert_id = ?',
        [concertId]
      );

      const checkedIn = await this.db.getFirstAsync(
        'SELECT COUNT(*) as count FROM LocalTickets WHERE concert_id = ? AND is_checked_in = 1',
        [concertId]
      );

      const pendingSync = await this.db.getFirstAsync(
        'SELECT COUNT(*) as count FROM LocalCheckInLogs WHERE concert_id = ? AND sync_status = 0',
        [concertId]
      );

      return {
        total: totalTickets?.count || 0,
        checkedIn: checkedIn?.count || 0,
        pending: pendingSync?.count || 0,
        checkInRate: totalTickets?.count
          ? ((checkedIn?.count || 0) / totalTickets.count * 100).toFixed(2)
          : 0,
      };
    } catch (error) {
      console.error('Error getting check-in stats:', error);
      return { total: 0, checkedIn: 0, pending: 0, checkInRate: 0 };
    }
  }

  // ======================== CLEANUP ========================
  async clearConcertData(concertId: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      await this.db.withTransactionAsync(async () => {
        await this.db!.runAsync('DELETE FROM LocalCheckInLogs WHERE concert_id = ?', [concertId]);
        await this.db!.runAsync('DELETE FROM LocalTickets WHERE concert_id = ?', [concertId]);
        await this.db!.runAsync('DELETE FROM ConcertSessions WHERE concert_id = ?', [concertId]);
      });
    } catch (error) {
      console.error('Error clearing concert data:', error);
    }
  }

  getDb(): SQLite.Database | null {
    return this.db;
  }
}

// 🟢 Đổi phần export cuối file thành thế này:
const databaseService = new DatabaseService();
export default databaseService;

// Tạo thêm một hàm bọc để App.tsx gọi trực tiếp dạng đặt tên (Named Export)
export const initDatabase = async (): Promise<void> => {
  await databaseService.initialize();
};
