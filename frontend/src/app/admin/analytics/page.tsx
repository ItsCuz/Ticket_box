/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  DollarSign,
  Ticket,
  Users,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';

// ----------------- Mock Data Generators -----------------
const generateRevenueData = (days: number) => {
  const data = [];
  const baseValue = 50000000;
  for (let i = days; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    data.push({
      date: date.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
      }),
      revenue: baseValue + Math.random() * 50000000 + (days - i) * 1000000,
      profit: (baseValue + Math.random() * 50000000) * 0.15,
    });
  }
  return data;
};

const categoryData = [
  { name: 'Live Music', value: 45, color: '#8B5CF6' }, // Purple 500
  { name: 'Sports', value: 25, color: '#10B981' }, // Emerald 500
  { name: 'Workshops', value: 15, color: '#F59E0B' }, // Amber 500
  { name: 'Theater', value: 10, color: '#EC4899' }, // Pink 500
  { name: 'Others', value: 5, color: '#6B7280' }, // Gray 500
];

const topEventsData = [
  {
    id: 'EVT-001',
    name: 'The Eras Tour VN',
    category: 'Live Music',
    tickets: 25400,
    revenue: 15000000000,
    status: 'SOLD_OUT',
  },
  {
    id: 'EVT-002',
    name: 'V-League Final 2026',
    category: 'Sports',
    tickets: 18000,
    revenue: 5400000000,
    status: 'ACTIVE',
  },
  {
    id: 'EVT-003',
    name: 'Tech Summit 2026',
    category: 'Workshops',
    tickets: 5000,
    revenue: 2500000000,
    status: 'ACTIVE',
  },
  {
    id: 'EVT-004',
    name: 'EDM Festival',
    category: 'Live Music',
    tickets: 12000,
    revenue: 8400000000,
    status: 'ACTIVE',
  },
  {
    id: 'EVT-005',
    name: 'Standup Comedy Show',
    category: 'Theater',
    tickets: 1500,
    revenue: 450000000,
    status: 'SOLD_OUT',
  },
];

// Custom Tooltip for Area Chart
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#1A1F2E] border border-gray-700 p-3 rounded-lg shadow-xl">
        <p className="text-gray-400 text-xs mb-2 font-medium">{label}</p>
        <div className="space-y-1">
          <p className="text-purple-400 font-bold text-sm">
            Doanh thu: {payload[0].value.toLocaleString()} ₫
          </p>
          <p className="text-emerald-400 font-bold text-sm">
            Lợi nhuận (15%): {payload[1].value.toLocaleString()} ₫
          </p>
        </div>
      </div>
    );
  }
  return null;
};

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState('7d');

  // Dynamic mock data based on time range
  const daysMap: Record<string, number> = {
    today: 1,
    '7d': 7,
    '30d': 30,
    year: 12,
    all: 30,
  };
  const currentDays = daysMap[timeRange] || 7;
  const revenueData = generateRevenueData(currentDays);

  const kpiStats = {
    revenue: currentDays * 75000000,
    tickets: currentDays * 1250,
    newUsers: currentDays * 45,
    activeEvents: currentDays === 1 ? 42 : currentDays === 7 ? 48 : 65,
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Header & Global Time Filter */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Global Analytics
          </h1>
          <p className="text-gray-400 mt-1">
            Comprehensive overview of revenue, events, and user engagement.
          </p>
        </div>

        <div className="flex items-center gap-2 p-1 bg-[#121212] border border-gray-800 rounded-lg">
          {[
            { id: 'today', label: 'Today' },
            { id: '7d', label: '7 Days' },
            { id: '30d', label: '30 Days' },
            { id: 'year', label: 'This Year' },
            { id: 'all', label: 'All Time' },
          ].map((range) => (
            <button
              key={range.id}
              onClick={() => setTimeRange(range.id)}
              className={cn(
                'px-4 py-2 text-sm font-medium rounded-md transition-all duration-200',
                timeRange === range.id
                  ? 'bg-gray-800 text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50',
              )}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top Row: KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Total Revenue (VND)"
          value={kpiStats.revenue.toLocaleString()}
          icon={<DollarSign size={20} className="text-purple-500" />}
          trend="+12.5%"
          isPositive={true}
        />
        <KPICard
          title="Tickets Sold"
          value={kpiStats.tickets.toLocaleString()}
          icon={<Ticket size={20} className="text-emerald-500" />}
          trend="+8.2%"
          isPositive={true}
        />
        <KPICard
          title="New Users"
          value={kpiStats.newUsers.toLocaleString()}
          icon={<Users size={20} className="text-blue-500" />}
          trend="-2.4%"
          isPositive={false}
        />
        <KPICard
          title="Active Events"
          value={kpiStats.activeEvents.toString()}
          icon={<CalendarDays size={20} className="text-amber-500" />}
          trend="+5.0%"
          isPositive={true}
        />
      </div>

      {/* Middle Row: Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Area Chart */}
        <div className="lg:col-span-2 bg-[#0B0F19] border border-gray-800 rounded-xl p-5 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-white font-medium">Revenue Trend</h3>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={revenueData}
                margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="date"
                  stroke="#374151"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  dy={10}
                />
                <YAxis
                  stroke="#374151"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `${(value / 1000000).toFixed(0)}M`}
                />
                <RechartsTooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#8B5CF6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorRevenue)"
                />
                <Area
                  type="monotone"
                  dataKey="profit"
                  stroke="#10B981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorProfit)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Categories Donut Chart */}
        <div className="bg-[#0B0F19] border border-gray-800 rounded-xl p-5 shadow-xl flex flex-col">
          <h3 className="text-white font-medium mb-2">Event Categories</h3>
          <div className="flex-1 flex flex-col justify-center relative min-h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: '#1A1F2E',
                    borderColor: '#374151',
                    borderRadius: '8px',
                  }}
                  itemStyle={{ color: '#E5E7EB', fontWeight: 500 }}
                  formatter={(value: number) => [`${value}%`, 'Market Share']}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="text-xl font-bold text-white">100%</span>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {categoryData.map((cat) => (
              <div
                key={cat.name}
                className="flex items-center gap-2 text-xs text-gray-400"
              >
                <div
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                <span>{cat.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Events Table */}
      <div className="bg-[#0B0F19] border border-gray-800 rounded-xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-gray-800 flex items-center justify-between">
          <h3 className="text-white font-medium">Top 5 Best-Selling Events</h3>
          <Link
            href="/admin/events"
            className="text-sm text-purple-400 hover:text-purple-300 flex items-center gap-1 transition-colors"
          >
            View All <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#121212]/50 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-800">
                <th className="p-4 font-medium">Event Name</th>
                <th className="p-4 font-medium">Category</th>
                <th className="p-4 font-medium text-right">Tickets Sold</th>
                <th className="p-4 font-medium text-right">Revenue (VND)</th>
                <th className="p-4 font-medium text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/50 text-sm">
              {topEventsData.map((evt) => (
                <tr
                  key={evt.id}
                  className="hover:bg-gray-800/30 transition-colors"
                >
                  <td className="p-4 font-medium text-gray-200">
                    <div>{evt.name}</div>
                    <div className="text-xs text-gray-500 font-normal">
                      {evt.id}
                    </div>
                  </td>
                  <td className="p-4 text-gray-400">{evt.category}</td>
                  <td className="p-4 text-right font-medium text-emerald-400">
                    {evt.tickets.toLocaleString()}
                  </td>
                  <td className="p-4 text-right text-gray-300">
                    {evt.revenue.toLocaleString()}
                  </td>
                  <td className="p-4 text-center">
                    <span
                      className={cn(
                        'inline-flex items-center px-2 py-1 rounded text-xs font-medium border',
                        evt.status === 'SOLD_OUT'
                          ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                          : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
                      )}
                    >
                      {evt.status.replace('_', ' ')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// Sub-component for KPI Cards
function KPICard({
  title,
  value,
  icon,
  trend,
  isPositive,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  trend: string;
  isPositive: boolean;
}) {
  return (
    <div className="bg-[#0B0F19] border border-gray-800 rounded-xl p-5 shadow-lg relative overflow-hidden group">
      <div className="absolute -right-4 -top-4 w-16 h-16 bg-gray-800/50 rounded-full blur-2xl group-hover:bg-gray-700/50 transition-colors" />
      <div className="flex items-center justify-between mb-4 relative z-10">
        <h3 className="text-sm font-medium text-gray-400">{title}</h3>
        <div className="p-2 bg-[#121212] rounded-lg border border-gray-800">
          {icon}
        </div>
      </div>
      <div className="relative z-10">
        <p className="text-2xl font-bold text-white mb-2">{value}</p>
        <div className="flex items-center gap-1.5 text-xs">
          <span
            className={cn(
              'flex items-center font-medium',
              isPositive ? 'text-emerald-500' : 'text-red-500',
            )}
          >
            {isPositive ? (
              <TrendingUp size={14} className="mr-1" />
            ) : (
              <TrendingDown size={14} className="mr-1" />
            )}
            {trend}
          </span>
          <span className="text-gray-500">vs last period</span>
        </div>
      </div>
    </div>
  );
}
