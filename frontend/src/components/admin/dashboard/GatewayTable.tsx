import React from 'react';
import { Download, MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

import { GatewayData } from '@/lib/api/admin/dashboard';

export function GatewayTable({ data }: { data?: GatewayData[] }) {
  const gateways = data || [];

  // Calculate totals
  const totalTxMin = gateways.reduce((acc, gw) => acc + gw.txMin, 0);
  const totalVolume = gateways.reduce((acc, gw) => acc + gw.volume, 0);
  const avgSuccessRate =
    gateways.length > 0
      ? gateways.reduce((acc, gw) => acc + gw.successRate, 0) / gateways.length
      : 0;

  return (
    <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden flex flex-col">
      <div className="p-5 border-b border-gray-800 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-100 flex items-center gap-2">
          <span className="w-1.5 h-5 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.8)]"></span>
          Gateway Health & Volume
        </h2>
        <button className="flex items-center gap-2 text-sm text-gray-400 hover:text-white px-3 py-1.5 rounded bg-[#121212] border border-gray-800 hover:border-gray-700 transition-colors">
          <Download size={14} />
          Export CSV
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#121212]/50 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-800">
              <th className="p-4 font-medium">Gateway Provider</th>
              <th className="p-4 font-medium text-right">
                Real-time TX (/min)
              </th>
              <th className="p-4 font-medium text-right">Volume (Today)</th>
              <th className="p-4 font-medium w-48">Success Rate</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 font-medium text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/50">
            {gateways.map((gw) => (
              <tr
                key={gw.id}
                className="hover:bg-gray-800/30 transition-colors"
              >
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded bg-gray-800 flex items-center justify-center font-bold text-xs text-white">
                      {gw.name.charAt(0)}
                    </div>
                    <span className="font-medium text-gray-200">{gw.name}</span>
                  </div>
                </td>
                <td className="p-4 text-right text-gray-300 font-mono text-sm">
                  {gw.txMin.toLocaleString()}
                </td>
                <td className="p-4 text-right text-purple-400 font-mono text-sm font-medium">
                  ${gw.volume.toLocaleString()}
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-300 w-12">
                      {gw.successRate.toFixed(1)}%
                    </span>
                    <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full',
                          gw.successRate > 98
                            ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]'
                            : 'bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.8)]',
                        )}
                        style={{ width: `${gw.successRate}%` }}
                      />
                    </div>
                  </div>
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <div
                      className={cn(
                        'w-2 h-2 rounded-full',
                        gw.status === 'Active'
                          ? 'bg-emerald-500'
                          : 'bg-yellow-500',
                      )}
                    />
                    <span
                      className={cn(
                        'text-sm',
                        gw.status === 'Active'
                          ? 'text-emerald-500'
                          : 'text-yellow-500',
                      )}
                    >
                      {gw.status}
                    </span>
                  </div>
                </td>
                <td className="p-4 text-right">
                  <button className="text-gray-500 hover:text-white transition-colors">
                    <MoreHorizontal size={18} />
                  </button>
                </td>
              </tr>
            ))}
            {/* Totals row */}
            <tr className="bg-[#121212] border-t-2 border-gray-800 font-medium">
              <td className="p-4 text-gray-400">System Totals</td>
              <td className="p-4 text-right text-gray-300 font-mono text-sm">
                {totalTxMin.toLocaleString()}
              </td>
              <td className="p-4 text-right text-purple-400 font-mono text-sm">
                ${totalVolume.toLocaleString()}
              </td>
              <td className="p-4 text-sm text-emerald-500">
                {avgSuccessRate.toFixed(1)}% Avg
              </td>
              <td className="p-4"></td>
              <td className="p-4"></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
