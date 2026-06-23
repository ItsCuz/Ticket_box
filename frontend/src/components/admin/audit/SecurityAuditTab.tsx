'use client';

import React, { useState } from 'react';
import {
  Search,
  Filter,
  ShieldAlert,
  AlertTriangle,
  Info,
  Ban,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// Mock Data
const initialLogs = [
  {
    id: 'SEC-001',
    timestamp: '2026-06-23 15:02:10',
    actor: '192.168.1.100 (Unknown)',
    type: 'AUTH_LOGIN_FAILED',
    target: 'admin@ticketbox.vn',
    severity: 'CRITICAL',
    details: 'Failed login attempt 10 times in 5 mins.',
  },
  {
    id: 'SEC-002',
    timestamp: '2026-06-23 14:45:00',
    actor: 'Admin Super (ID: ADM-1)',
    type: 'ROLE_MODIFIED',
    target: 'Lê Hoàng C (ID: USR-003)',
    severity: 'WARNING',
    details: 'Changed role from AUDIENCE to ORGANIZER.',
  },
  {
    id: 'SEC-003',
    timestamp: '2026-06-23 13:20:15',
    actor: 'Taylor Nation VN (ID: ORG-001)',
    type: 'EVENT_DELETED',
    target: 'Event ID: EVT-999',
    severity: 'WARNING',
    details: 'Event deleted after 100 tickets sold.',
  },
  {
    id: 'SEC-004',
    timestamp: '2026-06-23 10:15:00',
    actor: 'Nguyễn Văn A (ID: USR-001)',
    type: 'AUTH_PASSWORD_CHANGED',
    target: 'Self',
    severity: 'INFO',
    details: 'Password changed successfully.',
  },
  {
    id: 'SEC-005',
    timestamp: '2026-06-22 23:59:59',
    actor: '45.22.11.99 (Russia)',
    type: 'API_RATE_LIMIT',
    target: '/api/v1/tickets/book',
    severity: 'CRITICAL',
    details: 'Excessive booking requests. Possible bot/scalper.',
  },
];

export function SecurityAuditTab() {
  const [logs, setLogs] = useState(initialLogs);

  const handleBan = (id: string, actor: string) => {
    const confirm = window.confirm(
      `Bạn có chắc chắn muốn CHẶN lập tức đối tượng: ${actor}?`,
    );
    if (confirm) {
      toast.success(`Đã chặn thành công: ${actor}`);
      // In a real app, we'd call API. Here we just update UI visually if needed.
    }
  };

  const renderSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-red-500/20 text-red-500 border border-red-500/50 shadow-[0_0_10px_rgba(239,68,68,0.3)] uppercase tracking-wider">
            <ShieldAlert size={12} />
            CRITICAL
          </span>
        );
      case 'WARNING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-yellow-500/10 text-yellow-500 border border-yellow-500/30 uppercase tracking-wider">
            <AlertTriangle size={12} />
            WARNING
          </span>
        );
      case 'INFO':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-gray-800 text-gray-400 border border-gray-700 uppercase tracking-wider">
            <Info size={12} />
            INFO
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-medium text-white">
            Security & Identity Logs
          </h2>
          <p className="text-sm text-gray-400 mt-1">
            Monitor abnormal activities, role changes, and auth events.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search IP, User, Event Type..."
              className="pl-9 pr-4 py-2 w-72 bg-[#121212] border border-gray-800 rounded-md text-sm text-gray-300 focus:outline-none focus:border-red-500"
            />
          </div>
          <button className="flex items-center gap-2 px-3 py-2 bg-red-500/10 text-red-500 border border-red-500/20 rounded-md text-sm hover:bg-red-500 hover:text-white transition-colors font-medium">
            <Filter size={16} />
            Critical Only
          </button>
        </div>
      </div>

      <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden shadow-xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#121212]/80 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-800">
              <th className="p-4 font-medium w-40">Timestamp</th>
              <th className="p-4 font-medium">Actor (IP / User)</th>
              <th className="p-4 font-medium">Event Type</th>
              <th className="p-4 font-medium w-64">Details & Target</th>
              <th className="p-4 font-medium text-center">Severity</th>
              <th className="p-4 font-medium text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/50 text-sm">
            {logs.map((log) => {
              const isCritical = log.severity === 'CRITICAL';
              return (
                <tr
                  key={log.id}
                  className={cn(
                    'transition-colors group',
                    isCritical
                      ? 'bg-red-500/5 hover:bg-red-500/10'
                      : 'hover:bg-gray-800/30',
                  )}
                >
                  <td
                    className={cn(
                      'p-4 text-xs font-mono',
                      isCritical ? 'text-red-400' : 'text-gray-500',
                    )}
                  >
                    {log.timestamp}
                  </td>
                  <td className="p-4 font-medium text-gray-200">{log.actor}</td>
                  <td className="p-4">
                    <span
                      className={cn(
                        'font-medium',
                        isCritical ? 'text-red-400' : 'text-gray-300',
                      )}
                    >
                      {log.type}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="text-gray-300 mb-1">{log.details}</div>
                    <div className="text-xs text-gray-500">
                      Target: {log.target}
                    </div>
                  </td>
                  <td className="p-4 text-center align-middle">
                    {renderSeverityBadge(log.severity)}
                  </td>
                  <td className="p-4 text-center align-middle">
                    {isCritical ? (
                      <button
                        onClick={() => handleBan(log.id, log.actor)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium bg-red-600 text-white hover:bg-red-500 transition-all shadow-[0_0_10px_rgba(220,38,38,0.4)] hover:shadow-[0_0_15px_rgba(220,38,38,0.8)]"
                      >
                        <Ban size={14} />
                        Ban IP/User
                      </button>
                    ) : (
                      <span className="text-gray-600">-</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
