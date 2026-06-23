'use client';

import React, { useEffect, useState } from 'react';
import { KPICards } from '@/components/admin/dashboard/KPICards';
import { RevenueChart } from '@/components/admin/dashboard/RevenueChart';
import { GatewayTable } from '@/components/admin/dashboard/GatewayTable';
import {
  DashboardSummaryResponse,
  getDashboardSummary,
} from '@/lib/api/admin/dashboard';

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardSummaryResponse['data'] | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('today');

  useEffect(() => {
    const fetchSummary = async () => {
      setLoading(true);
      try {
        const result = await getDashboardSummary(range);
        setData(result);
      } catch (error) {
        console.error('Failed to fetch dashboard summary', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
    const interval = setInterval(fetchSummary, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, [range]);

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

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
          Global system overview and real-time telemetry. Auto-updating every
          30s.
        </p>
      </div>

      {/* Main Chart */}
      <RevenueChart
        data={data?.chartData}
        range={range}
        onRangeChange={setRange}
      />

      {/* KPI Cards */}
      <KPICards data={data?.kpis} range={range} />

      {/* Bottom Table */}
      <GatewayTable data={data?.gateways} />
    </div>
  );
}
