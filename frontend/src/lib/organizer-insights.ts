import { axiosInstance } from '@/lib/axios';
import type { ConcertStatus, TicketZoneType } from '@/lib/organizer-concerts';

export type OrderStatus =
  | 'PENDING'
  | 'PAID'
  | 'FAILED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'REFUNDED';

export interface OrganizerDashboardOverview {
  metrics: {
    active_concerts: number;
    tickets_sold: number;
    revenue: number;
    checkins: number;
  };
  recent_concerts: Array<{
    id: string;
    title: string;
    artist_name: string;
    venue_name: string;
    starts_at: string;
    status: ConcertStatus;
    capacity: number;
    sold: number;
    reserved: number;
    orders: number;
    tickets: number;
  }>;
  order_status: Array<{
    status: OrderStatus;
    count: number;
  }>;
}

export interface OrganizerOrder {
  id: string;
  status: OrderStatus;
  total_amount: number;
  currency: string;
  expires_at: string;
  paid_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  user: {
    id: string;
    email: string;
    full_name: string;
    phone: string | null;
  };
  concert: {
    id: string;
    title: string;
    starts_at: string;
  };
  items: Array<{
    id: string;
    quantity: number;
    unit_price: number;
    status: string;
    ticket_type: {
      id: string;
      name: string;
      code: string;
      type: TicketZoneType;
    };
    seat: {
      id: string;
      seat_code: string;
    };
  }>;
  counts: {
    tickets: number;
  };
}

export interface OrganizerOrderListResponse {
  items: OrganizerOrder[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

export interface OrganizerOrderQuery {
  page?: number;
  limit?: number;
  status?: OrderStatus | '';
  concert_id?: string;
  search?: string;
}

export async function getOrganizerDashboardOverview() {
  const response = await axiosInstance.get<{
    success: true;
    data: OrganizerDashboardOverview;
  }>('/organizer/dashboard');
  return response.data.data;
}

export async function getOrganizerOrders(query: OrganizerOrderQuery) {
  const response = await axiosInstance.get<{
    success: true;
    data: OrganizerOrderListResponse;
  }>('/organizer/orders', { params: query });
  return response.data.data;
}

export function formatMoney(value: number, currency = 'VND') {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatOrganizerDate(value: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}
