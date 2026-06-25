'use client';

import React, { useState } from 'react';
import {
  Search,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCcw,
} from 'lucide-react';

// Mock Data
const initialLogs = [
  {
    id: 'TXN-001',
    user: 'Nguyễn Văn A',
    amount: 1500000,
    type: 'PURCHASE',
    status: 'COMPLETED',
    date: '2026-06-23 14:30:00',
  },
  {
    id: 'TXN-002',
    user: 'Trần Thị B',
    amount: 3000000,
    type: 'PURCHASE',
    status: 'FAILED',
    date: '2026-06-23 14:28:15',
  },
  {
    id: 'REF-001',
    user: 'Lê Hoàng C',
    amount: 500000,
    type: 'REFUND',
    status: 'COMPLETED',
    date: '2026-06-23 14:15:22',
  },
  {
    id: 'PAY-001',
    user: 'Taylor Nation VN',
    amount: 150000000,
    type: 'PAYOUT',
    status: 'PENDING',
    date: '2026-06-23 10:00:00',
  },
  {
    id: 'TXN-003',
    user: 'Phạm Văn D',
    amount: 1200000,
    type: 'PURCHASE',
    status: 'COMPLETED',
    date: '2026-06-22 20:45:10',
  },
];

export function FinancialAuditTab() {
  const [logs] = useState(initialLogs);
  const [search, setSearch] = useState('');
  const [exceptionsOnly, setExceptionsOnly] = useState(false);

  const filteredLogs = logs.filter((log) => {
    const matchSearch =
      log.id.toLowerCase().includes(search.toLowerCase()) ||
      log.user.toLowerCase().includes(search.toLowerCase());
    const matchException = exceptionsOnly
      ? log.status === 'FAILED' || log.status === 'PENDING'
      : true;
    return matchSearch && matchException;
  });

  const renderTypeIcon = (type: string) => {
    switch (type) {
      case 'PURCHASE':
        return <ArrowDownRight size={16} className="text-emerald-500" />;
      case 'REFUND':
        return <RefreshCcw size={16} className="text-yellow-500" />;
      case 'PAYOUT':
        return <ArrowUpRight size={16} className="text-blue-500" />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium text-white">
          Financial Transactions
        </h2>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search TXN ID or User..."
              className="pl-9 pr-4 py-2 w-64 bg-[#121212] border border-gray-800 rounded-md text-sm text-gray-300 focus:outline-none focus:border-purple-500"
            />
          </div>
          <button
            type="button"
            onClick={() => setExceptionsOnly(!exceptionsOnly)}
            className={`flex items-center gap-2 px-3 py-2 border rounded-md text-sm transition-colors font-medium ${
              exceptionsOnly
                ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                : 'bg-[#121212] border-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            <Filter size={16} />
            {exceptionsOnly ? 'Exceptions Only' : 'Filters'}
          </button>
        </div>
      </div>

      <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden shadow-xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#121212]/80 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-800">
              <th className="p-4 font-medium">TXN ID</th>
              <th className="p-4 font-medium">User / Organizer</th>
              <th className="p-4 font-medium">Type</th>
              <th className="p-4 font-medium text-right">Amount (VND)</th>
              <th className="p-4 font-medium text-center">Status</th>
              <th className="p-4 font-medium text-right">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/50 text-sm">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-gray-500">
                  No transactions found matching your criteria.
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => (
                <tr
                  key={log.id}
                  className="hover:bg-gray-800/30 transition-colors"
                >
                  <td className="p-4 font-medium text-gray-300">{log.id}</td>
                  <td className="p-4 text-gray-200">{log.user}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      {renderTypeIcon(log.type)}
                      <span className="text-gray-300">{log.type}</span>
                    </div>
                  </td>
                  <td className="p-4 text-right font-medium text-gray-200">
                    {log.amount.toLocaleString()}
                  </td>
                  <td className="p-4 text-center">
                    <span
                      className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium border ${
                        log.status === 'COMPLETED'
                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                          : log.status === 'PENDING'
                            ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                            : 'bg-red-500/10 text-red-500 border-red-500/20'
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="p-4 text-right text-gray-500 text-xs">
                    {log.date}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
