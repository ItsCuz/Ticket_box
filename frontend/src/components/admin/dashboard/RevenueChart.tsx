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
  Legend,
} from 'recharts';

const data = [
  { time: '08:00', revenue: 4000, tickets: 240 },
  { time: '09:00', revenue: 3000, tickets: 139 },
  { time: '10:00', revenue: 2000, tickets: 980 },
  { time: '11:00', revenue: 2780, tickets: 390 },
  { time: '12:00', revenue: 1890, tickets: 480 },
  { time: '13:00', revenue: 2390, tickets: 380 },
  { time: '14:00', revenue: 3490, tickets: 430 },
  { time: '15:00', revenue: 5490, tickets: 630 },
  { time: '16:00', revenue: 8490, tickets: 930 },
  { time: '17:00', revenue: 7490, tickets: 830 },
  { time: '18:00', revenue: 9490, tickets: 1030 },
];

export function RevenueChart() {
  return (
    <div className="bg-[#0B0F19] border border-gray-800 rounded-xl p-5 w-full h-[400px] flex flex-col relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-0 left-1/4 w-1/2 h-full bg-purple-500/5 blur-[100px] pointer-events-none" />

      <div className="flex items-center justify-between mb-4 z-10">
        <div>
          <h2 className="text-lg font-semibold text-gray-100 flex items-center gap-2">
            <span className="w-1.5 h-5 bg-purple-500 rounded-full shadow-[0_0_8px_rgba(168,85,247,0.8)]"></span>
            Global Revenue & Ticket Sales
          </h2>
          <p className="text-sm text-gray-400 mt-1">
            Real-time trend across all events.
          </p>
        </div>
        <div className="flex gap-2">
          <select className="bg-[#121212] border border-gray-800 text-sm text-gray-300 rounded px-3 py-1 focus:outline-none focus:border-purple-500">
            <option>Today</option>
            <option>This Week</option>
            <option>This Month</option>
          </select>
        </div>
      </div>

      <div className="flex-1 w-full z-10">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 0, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorTickets" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#1f2937"
              vertical={false}
            />
            <XAxis
              dataKey="time"
              stroke="#6b7280"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              dy={10}
            />
            <YAxis
              yAxisId="left"
              stroke="#6b7280"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `$${value}`}
              dx={-10}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              stroke="#6b7280"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              dx={10}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0B0F19',
                borderColor: '#1f2937',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.5)',
              }}
              itemStyle={{ color: '#e5e7eb' }}
            />
            <Legend
              verticalAlign="top"
              height={36}
              wrapperStyle={{ fontSize: '12px', color: '#9ca3af' }}
            />
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="revenue"
              name="Revenue (USD)"
              stroke="#a855f7"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorRevenue)"
              activeDot={{
                r: 6,
                fill: '#a855f7',
                stroke: '#fff',
                strokeWidth: 2,
              }}
            />
            <Area
              yAxisId="right"
              type="monotone"
              dataKey="tickets"
              name="Tickets Sold"
              stroke="#10b981"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorTickets)"
              activeDot={{
                r: 6,
                fill: '#10b981',
                stroke: '#fff',
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
