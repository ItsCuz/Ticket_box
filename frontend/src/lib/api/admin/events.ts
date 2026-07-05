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
