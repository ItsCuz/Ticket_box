import { axiosInstance } from '../../axios';

export interface AdminEventItem {
  id: string;
  name: string;
  organizer: string;
  date: string;
  category: string;
  status: string;
  sales_starts_at: string;
  sales_ends_at: string;
  capacity: number;
  sold: number;
  revenue: number;
  required_staff_count: number;
  assigned_staff_count: number;
}

export interface AdminEventsResponse {
  success: boolean;
  data: AdminEventItem[];
}

export interface AdminEventStatusResponse {
  success: boolean;
  data: {
    id: string;
    status: string;
    required_staff_count: number;
    assigned_staff_count: number;
    staff_accounts?: AdminEventStaffAccount[];
  };
}

export const getAdminEvents = async (
  status?: string,
  search?: string,
  isUrgent?: boolean,
): Promise<AdminEventsResponse> => {
  const params = new URLSearchParams();
  if (status) params.append('status', status);
  if (search) params.append('search', search);
  if (isUrgent) params.append('isUrgent', 'true');

  const response = await axiosInstance.get(
    `/admin/events?${params.toString()}`,
  );
  return response.data;
};

export const updateAdminEventStatus = async (
  id: string,
  status: string,
): Promise<AdminEventStatusResponse> => {
  const response = await axiosInstance.patch(`/admin/events/${id}/status`, {
    status,
  });
  return response.data;
};

export interface AdminEventDetail {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  starts_at: string;
  ends_at: string;
  sales_starts_at: string;
  sales_ends_at: string;
  venue_name: string;
  required_staff_count: number;
  assigned_staff_count: number;
  staff_accounts: AdminEventStaffAccount[];
  cover_image_url?: string;
  seat_map_url?: string;
  organizer?: {
    id: string;
    full_name: string;
    email: string;
    phone?: string;
  };
  ticket_types?: Array<{
    id: string;
    name: string;
    price: number;
    total_quantity: number;
    sold_quantity: number;
  }>;
}

export interface AdminEventStaffAccount {
  id: string;
  email: string;
  password: string | null;
  assigned_at: string;
}

export function getAdminEventErrorMessage(
  error: unknown,
  fallback = 'Thao tác thất bại. Vui lòng thử lại.',
) {
  const requestError = error as {
    message?: string;
    response?: { data?: { message?: string | string[] } };
  };
  const message = requestError.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  return message || requestError.message || fallback;
}

export const getAdminEventById = async (
  id: string,
): Promise<{ success: boolean; data: AdminEventDetail }> => {
  const response = await axiosInstance.get(`/admin/events/${id}`);
  return response.data;
};
