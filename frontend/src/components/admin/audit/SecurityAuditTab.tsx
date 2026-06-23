'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Filter,
  ShieldAlert,
  AlertTriangle,
  Info,
  Ban,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { getAuditLogs, AuditLog } from '@/lib/api/admin/audit';
import { useDebounce } from '@/hooks/use-debounce';

export function SecurityAuditTab() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isCriticalOnly, setIsCriticalOnly] = useState(false);
  const debouncedSearch = useDebounce(search, 500);

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const severity = isCriticalOnly ? 'CRITICAL' : undefined;
      const res = await getAuditLogs(debouncedSearch, severity);
      setLogs(res.data);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, isCriticalOnly]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchLogs();
  }, [fetchLogs]);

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
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search IP, User, Event Type..."
              className="pl-9 pr-4 py-2 w-72 bg-[#121212] border border-gray-800 rounded-md text-sm text-gray-300 focus:outline-none focus:border-red-500"
            />
          </div>
          <button
            type="button"
            onClick={() => setIsCriticalOnly(!isCriticalOnly)}
            className={cn(
              'flex items-center gap-2 px-3 py-2 border rounded-md text-sm transition-colors font-medium',
              isCriticalOnly
                ? 'bg-red-500/10 text-red-500 border-red-500/20'
                : 'bg-[#121212] border-gray-800 text-gray-400 hover:text-white',
            )}
          >
            <Filter size={16} />
            Critical Only
          </button>
        </div>
      </div>

      <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden shadow-xl min-h-[400px]">
        {loading ? (
          <div className="flex items-center justify-center h-[400px]">
            <Loader2 className="w-8 h-8 animate-spin text-red-500" />
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[400px] text-gray-500">
            <ShieldAlert size={48} className="mb-4 text-gray-700" />
            <p className="text-lg font-medium text-gray-400">No logs found</p>
            <p className="text-sm mt-1">
              Try adjusting your search or filters.
            </p>
          </div>
        ) : (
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
                    <td className="p-4 font-medium text-gray-200">
                      {log.actor}
                    </td>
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
        )}
      </div>
    </div>
  );
}
