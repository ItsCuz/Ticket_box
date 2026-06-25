import { axiosInstance } from '../../axios';

export interface AnalyticsKPIs {
  revenue: number;
  tickets: number;
  newUsers: number;
  activeEvents: number;
}

export interface RevenueTrend {
  date: string;
  revenue: number;
  profit: number;
}

export interface CategoryData {
  name: string;
  value: number;
  color: string;
}

export interface TopEvent {
  id: string;
  name: string;
  category: string;
  tickets: number;
  revenue: number;
  status: string;
}

export interface GlobalAnalyticsResponse {
  kpis: AnalyticsKPIs;
  revenueData: RevenueTrend[];
  categoryData: CategoryData[];
  topEventsData: TopEvent[];
}

export const getGlobalAnalytics = async (
  range: string,
): Promise<GlobalAnalyticsResponse> => {
  const response = await axiosInstance.get('/admin/analytics', {
    params: { range },
  });
  return response.data;
};
