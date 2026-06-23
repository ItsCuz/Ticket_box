import { axiosInstance } from '@/lib/axios';

export interface KPIData {
  activeUsers: number;
  revenueToday: number;
  revenueTrend: number;
  systemLoad: number;
  paymentSuccessRate: number;
  paymentSuccessTrend: number;
}

export interface ChartData {
  time: string;
  revenue: number;
  tickets: number;
}

export interface GatewayData {
  id: string | number;
  name: string;
  txMin: number;
  volume: number;
  successRate: number;
  status: string;
}

export interface DashboardSummaryResponse {
  data: {
    kpis: KPIData;
    chartData: ChartData[];
    gateways: GatewayData[];
  };
}

export const getDashboardSummary = async (
  range: string = 'today',
): Promise<DashboardSummaryResponse['data']> => {
  const response = await axiosInstance.get(
    `/admin/dashboard/summary?range=${range}`,
  );
  // NestJS usually returns directly if not using an interceptor, but we assume data is the payload.
  return response.data;
};
