import { axiosInstance } from '@/lib/axios';
import type { ConcertStatus, TicketZoneType } from '@/lib/organizer-concerts';

export type ReportRange = '7d' | '30d' | '90d' | 'all';

export interface OrganizerReport {
  range: ReportRange;
  summary: {
    revenue: number;
    paid_orders: number;
    tickets_sold: number;
    checkins: number;
    average_order_value: number;
    checkin_rate: number;
  };
  revenue_trend: Array<{
    label: string;
    revenue: number;
    tickets: number;
  }>;
  concerts: Array<{
    id: string;
    title: string;
    starts_at: string;
    status: ConcertStatus;
    capacity: number;
    sold_quantity: number;
    paid_orders: number;
    tickets: number;
    checkins: number;
    revenue: number;
    sales_rate: number;
    checkin_rate: number;
  }>;
  ticket_types: Array<{
    id: string;
    concert_id: string;
    concert_title: string;
    code: string;
    name: string;
    type: TicketZoneType;
    currency: string;
    price: number;
    total_quantity: number;
    sold_quantity: number;
    tickets: number;
    revenue: number;
    sales_rate: number;
  }>;
}

export interface OrganizerReportQuery {
  range?: ReportRange;
  concert_id?: string;
}

export async function getOrganizerReports(query: OrganizerReportQuery) {
  const response = await axiosInstance.get<{
    success: true;
    data: OrganizerReport;
  }>('/organizer/reports', { params: query });
  return response.data.data;
}

export function formatPercent(value: number) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(value);
}
