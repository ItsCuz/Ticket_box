'use client';

import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import { TrendingUp, Users, Ticket, ArrowDownRight } from 'lucide-react';

// Mock data
const dailyData = [
  { date: 'Dec 01', tickets: 1200, revenue: 3000 },
  { date: 'Dec 02', tickets: 2100, revenue: 5200 },
  { date: 'Dec 03', tickets: 1800, revenue: 4500 },
  { date: 'Dec 04', tickets: 2400, revenue: 6000 },
  { date: 'Dec 05', tickets: 3500, revenue: 8700 },
  { date: 'Dec 06', tickets: 4200, revenue: 10500 },
  { date: 'Dec 07', tickets: 3800, revenue: 9500 },
];

const ticketTypeData = [
  { name: 'VIP 1', fillRate: 95, color: '#8b5cf6' },
  { name: 'VIP 2', fillRate: 80, color: '#c084fc' },
  { name: 'CAT 1', fillRate: 100, color: '#3b82f6' },
  { name: 'GA', fillRate: 65, color: '#10b981' },
];

export function AnalyticsTab() {
  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-[#0B0F19] border border-gray-800 p-5 rounded-xl">
          <div className="flex items-center gap-3 text-gray-400 mb-2">
            <Ticket size={18} className="text-purple-500" />
            <h3 className="text-sm font-medium">Tickets Sold</h3>
          </div>
          <div className="flex items-end gap-3">
            <p className="text-2xl font-bold text-white">19,000</p>
            <p className="text-xs text-gray-500 mb-1">/ 25,000 (76%)</p>
          </div>
          <div className="w-full bg-gray-800 h-1.5 rounded-full mt-3 overflow-hidden">
            <div className="bg-purple-500 h-full rounded-full w-[76%] shadow-[0_0_8px_rgba(168,85,247,0.8)]"></div>
          </div>
        </div>

        <div className="bg-[#0B0F19] border border-gray-800 p-5 rounded-xl">
          <div className="flex items-center gap-3 text-gray-400 mb-2">
            <TrendingUp size={18} className="text-emerald-500" />
            <h3 className="text-sm font-medium">Gross Revenue</h3>
          </div>
          <p className="text-2xl font-bold text-white">47,400</p>
          <p className="text-xs text-gray-500 mt-1">Million VND</p>
        </div>

        <div className="bg-[#0B0F19] border border-gray-800 p-5 rounded-xl">
          <div className="flex items-center gap-3 text-gray-400 mb-2">
            <Users size={18} className="text-blue-500" />
            <h3 className="text-sm font-medium">Page Views</h3>
          </div>
          <p className="text-2xl font-bold text-white">142.5K</p>
          <p className="text-xs text-emerald-500 mt-1 flex items-center gap-1">
            <TrendingUp size={12} /> +12.5% vs yesterday
          </p>
        </div>

        <div className="bg-[#0B0F19] border border-gray-800 p-5 rounded-xl">
          <div className="flex items-center gap-3 text-gray-400 mb-2">
            <ArrowDownRight size={18} className="text-red-500" />
            <h3 className="text-sm font-medium">Refund Rate</h3>
          </div>
          <p className="text-2xl font-bold text-white">1.2%</p>
          <p className="text-xs text-gray-500 mt-1">228 tickets refunded</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Main Chart */}
        <div className="col-span-2 bg-[#0B0F19] border border-gray-800 rounded-xl p-5">
          <h3 className="text-gray-200 font-semibold mb-6">
            Daily Sales Trend
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={dailyData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#1f2937"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  stroke="#4b5563"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#4b5563"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `${value}M`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111827',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                  }}
                  itemStyle={{ color: '#e5e7eb' }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#8b5cf6"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorRevenue)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fill Rate Chart */}
        <div className="col-span-1 bg-[#0B0F19] border border-gray-800 rounded-xl p-5">
          <h3 className="text-gray-200 font-semibold mb-6">
            Fill Rate by Ticket Type
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={ticketTypeData}
                layout="vertical"
                margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#1f2937"
                  horizontal={true}
                  vertical={false}
                />
                <XAxis type="number" hide />
                <YAxis
                  dataKey="name"
                  type="category"
                  stroke="#9ca3af"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  width={60}
                />
                <Tooltip
                  cursor={{ fill: '#1f2937' }}
                  contentStyle={{
                    backgroundColor: '#111827',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                  }}
                  formatter={(value) => [`${value}%`, 'Fill Rate']}
                />
                <Bar dataKey="fillRate" radius={[0, 4, 4, 0]}>
                  {ticketTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
