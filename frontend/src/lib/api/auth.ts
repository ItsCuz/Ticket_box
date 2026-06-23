import { axiosInstance } from '../axios';

export interface AuditLogItem {
  id: string;
  action_code: string;
  status: string;
  ip_address: string;
  user_agent: string | null;
  created_at: string;
}

export const updateProfile = async (data: {
  full_name: string;
  email: string;
  avatar_url?: string;
}) => {
  const response = await axiosInstance.put('/auth/me', data);
  return response.data;
};

export const changePassword = async (data: {
  current_password?: string;
  new_password: string;
}) => {
  const response = await axiosInstance.put('/auth/me/password', data);
  return response.data;
};

export const getLoginHistory = async (): Promise<AuditLogItem[]> => {
  const response = await axiosInstance.get('/auth/me/login-history');
  return response.data;
};

export const logout = async () => {
  const response = await axiosInstance.post('/auth/logout');
  return response.data;
};
