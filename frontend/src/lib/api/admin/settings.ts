import { axiosInstance } from '../../axios';

export const getSystemSettings = async (keys?: string[]) => {
  const params: Record<string, string> = {};
  if (keys && keys.length > 0) {
    params.keys = keys.join(',');
  }
  const response = await axiosInstance.get('/admin/settings', { params });
  return response.data;
};

export const updateSystemSettings = async (
  settings: { key: string; value: unknown }[],
) => {
  const response = await axiosInstance.put('/admin/settings', settings);
  return response.data;
};
