import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class AdminSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings(keys?: string[]) {
    let rows: any[];
    if (keys && keys.length > 0) {
      const placeholders = keys.map((_, i) => `$${i + 1}`).join(',');
      rows = await this.prisma.$queryRawUnsafe(
        `SELECT key, value FROM system_settings WHERE key IN (${placeholders})`,
        ...keys,
      );
    } else {
      rows = await this.prisma.$queryRawUnsafe(
        `SELECT key, value FROM system_settings`,
      );
    }

    const settingsMap: Record<string, any> = {};
    for (const row of rows) {
      settingsMap[row.key] = row.value;
    }
    return settingsMap;
  }

  async updateSettings(settings: { key: string; value: any }[]) {
    // Upsert using raw SQL
    for (const s of settings) {
      await this.prisma.$executeRawUnsafe(
        `INSERT INTO system_settings (key, value, updated_at) 
         VALUES ($1, $2::jsonb, NOW()) 
         ON CONFLICT (key) 
         DO UPDATE SET value = $2::jsonb, updated_at = NOW()`,
        s.key,
        JSON.stringify(s.value),
      );
    }
    return { success: true };
  }
}
