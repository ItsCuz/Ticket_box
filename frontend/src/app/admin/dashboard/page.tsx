import React from 'react';
import { KPICards } from '@/components/admin/dashboard/KPICards';
import { RevenueChart } from '@/components/admin/dashboard/RevenueChart';
import { GatewayTable } from '@/components/admin/dashboard/GatewayTable';

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-3">
          Command Center
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-red-500/10 text-red-500 border border-red-500/20 shadow-[0_0_8px_rgba(239,68,68,0.2)]">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
            LIVE
          </span>
        </h1>
        <p className="text-gray-400 mt-1">
          Global system overview and real-time telemetry.
        </p>
      </div>

      {/* Main Chart */}
      <RevenueChart />

      {/* KPI Cards */}
      <KPICards />

      {/* Bottom Table */}
      <GatewayTable />
    </div>
  );
}
