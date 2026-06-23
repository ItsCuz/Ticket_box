import { axiosInstance } from '../../axios';

export interface SearchResult {
  id: string;
  type: 'EVENT' | 'USER' | 'ORDER';
  title: string;
  subtitle: string;
  url: string;
}

export interface HeaderNotification {
  id: string;
  subject: string;
  type: string;
  is_read: boolean;
  created_at: string;
  payload: unknown;
}

export const globalSearch = async (query: string): Promise<SearchResult[]> => {
  const response = await axiosInstance.get('/admin/header/search', {
    params: { q: query },
  });
  return response.data;
};

export const getHeaderNotifications = async (): Promise<
  HeaderNotification[]
> => {
  const response = await axiosInstance.get('/admin/header/notifications');
  return response.data;
};
