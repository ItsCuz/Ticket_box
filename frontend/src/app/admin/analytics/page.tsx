'use client';

import React, { useState, useEffect } from 'react';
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
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  getGlobalAnalytics,
  GlobalAnalyticsResponse,
} from '@/lib/api/admin/analytics';

// Custom Tooltip for Area Chart
const CustomTooltip = ({
  active,
  payload,
  label,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
}: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#1A1F2E] border border-gray-700 p-3 rounded-lg shadow-xl">
        <p className="text-gray-400 text-xs mb-2 font-medium">{label}</p>
        <div className="space-y-1">
          <p className="text-purple-400 font-bold text-sm">
            Doanh thu: {payload[0].value.toLocaleString()} ₫
          </p>
          {payload[1] && (
            <p className="text-emerald-400 font-bold text-sm">
              Lợi nhuận (15%): {payload[1].value.toLocaleString()} ₫
            </p>
          )}
        </div>
      </div>
    );
  }
  return null;
};

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState('7d');
  const [data, setData] = useState<GlobalAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const res = await getGlobalAnalytics(timeRange);
        setData(res);
      } catch (error) {
        console.error(error);
        toast.error('Failed to fetch analytics data');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [timeRange]);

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

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
        </div>
      ) : data ? (
        <>
          {/* Top Row: KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <KPICard
              title="Total Revenue (VND)"
              value={data.kpis.revenue.toLocaleString()}
              icon={<DollarSign size={20} className="text-purple-500" />}
              trend="---"
              isPositive={true}
            />
            <KPICard
              title="Tickets Sold"
              value={data.kpis.tickets.toLocaleString()}
              icon={<Ticket size={20} className="text-emerald-500" />}
              trend="---"
              isPositive={true}
            />
            <KPICard
              title="New Users"
              value={data.kpis.newUsers.toLocaleString()}
              icon={<Users size={20} className="text-blue-500" />}
              trend="---"
              isPositive={true}
            />
            <KPICard
              title="Active Events"
              value={data.kpis.activeEvents.toString()}
              icon={<CalendarDays size={20} className="text-amber-500" />}
              trend="---"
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
                    data={data.revenueData}
                    margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="colorRevenue"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#8B5CF6"
                          stopOpacity={0.4}
                        />
                        <stop
                          offset="95%"
                          stopColor="#8B5CF6"
                          stopOpacity={0}
                        />
                      </linearGradient>
                      <linearGradient
                        id="colorProfit"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#10B981"
                          stopOpacity={0.4}
                        />
                        <stop
                          offset="95%"
                          stopColor="#10B981"
                          stopOpacity={0}
                        />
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
                      tickFormatter={(value) =>
                        `${(value / 1000000).toFixed(0)}M`
                      }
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
                      data={data.categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {data.categoryData.map((entry, index) => (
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
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      formatter={(value: any) => [`${value}`, 'Tickets Sold']}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="text-xl font-bold text-white">100%</span>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {data.categoryData.map((cat) => (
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
              <h3 className="text-white font-medium">
                Top 5 Best-Selling Events
              </h3>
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
                    <th className="p-4 font-medium text-right">
                      Revenue (VND)
                    </th>
                    <th className="p-4 font-medium text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/50 text-sm">
                  {data.topEventsData.map((evt) => (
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
                            evt.status === 'PUBLISHED'
                              ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                              : 'bg-gray-500/10 text-gray-400 border-gray-500/20',
                          )}
                        >
                          {evt.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {data.topEventsData.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-gray-500">
                        No events found in this period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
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
