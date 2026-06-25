import { axiosInstance } from '../axios';

export interface NotificationItem {
  id: string;
  type: string;
  subject: string;
  payload: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

export interface GetNotificationsResponse {
  items: NotificationItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const getNotifications = async (page = 1, limit = 10) => {
  const res = await axiosInstance.get(
    `/customer/notifications?page=${page}&limit=${limit}`,
  );
  return res.data?.data as GetNotificationsResponse;
};

export const getUnreadCount = async () => {
  const res = await axiosInstance.get('/customer/notifications/unread-count');
  return res.data?.data?.unreadCount as number;
};

export const markAsRead = async (id: string) => {
  const res = await axiosInstance.patch(`/customer/notifications/${id}/read`);
  return res.data?.success;
};

export const markAllAsRead = async () => {
  const res = await axiosInstance.patch('/customer/notifications/read-all');
  return res.data?.success;
};
