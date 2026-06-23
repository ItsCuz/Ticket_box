import React from 'react';
import { Users, DollarSign, Activity, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type KPICardProps = {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ElementType;
  trend: 'up' | 'down' | 'neutral';
  trendValue: string;
  colorClass: string;
  glowClass: string;
};

function KPICard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendValue,
  colorClass,
  glowClass,
}: KPICardProps) {
  return (
    <div className="bg-[#0B0F19] border border-gray-800 rounded-xl p-5 relative overflow-hidden group">
      {/* Subtle glow effect on hover */}
      <div
        className={cn(
          'absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-500',
          glowClass,
        )}
      />

      <div className="flex justify-between items-start mb-4 relative z-10">
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
            {title}
          </p>
          <h3 className={cn('text-3xl font-bold tracking-tight', colorClass)}>
            {value}
          </h3>
        </div>
        <div
          className={cn(
            'p-2 rounded-lg bg-[#121212] border border-gray-800',
            colorClass,
          )}
        >
          <Icon size={20} />
        </div>
      </div>

      <div className="flex items-center justify-between text-sm relative z-10">
        <span className="text-gray-400">{subtitle}</span>
        <span
          className={cn(
            'font-medium',
            trend === 'up'
              ? 'text-emerald-500'
              : trend === 'down'
                ? 'text-red-500'
                : 'text-gray-500',
          )}
        >
          {trend === 'up' ? '+' : trend === 'down' ? '-' : ''}
          {trendValue}
        </span>
      </div>
    </div>
  );
}

export function KPICards() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <KPICard
        title="Active Users"
        value="8,402"
        subtitle="Real-time currently online"
        icon={Users}
        trend="up"
        trendValue="12%"
        colorClass="text-blue-400"
        glowClass="bg-blue-500"
      />
      <KPICard
        title="Today's Revenue"
        value="$45,290"
        subtitle="Gross volume"
        icon={DollarSign}
        trend="up"
        trendValue="8.4%"
        colorClass="text-emerald-400"
        glowClass="bg-emerald-500"
      />
      <KPICard
        title="System Load"
        value="42%"
        subtitle="CPU & RAM usage average"
        icon={Activity}
        trend="neutral"
        trendValue="0.2%"
        colorClass="text-yellow-400"
        glowClass="bg-yellow-500"
      />
      <KPICard
        title="Payment Success"
        value="99.8%"
        subtitle="Across all gateways"
        icon={CheckCircle2}
        trend="up"
        trendValue="0.1%"
        colorClass="text-purple-400"
        glowClass="bg-purple-500"
      />
    </div>
  );
}
