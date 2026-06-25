import { axiosInstance } from '../../axios';

export type AudienceItem = {
  id: string;
  name: string;
  email: string;
  tickets: number;
  spent: number;
  status: 'ACTIVE' | 'DISABLED';
  joinedDate: string;
  avatar: string;
};

export type OrganizerItem = {
  id: string;
  name: string;
  email: string;
  rep: string;
  events: number;
  revenue: number;
  status: 'VERIFIED' | 'PENDING' | 'REJECTED';
  avatar: string;
};

export type BannedUserItem = {
  id: string;
  name: string;
  email: string;
  role: string;
  reason: string;
  bannedDate: string;
  avatar: string;
  status: 'ACTIVE' | 'DISABLED';
  joinedDate: string;
};

export const getAudiences = (search?: string, isVip?: boolean) => {
  return axiosInstance.get<{ data: AudienceItem[] }>('/admin/users/audiences', {
    params: { search, isVip },
  });
};

export const getOrganizers = (search?: string, kycStatus?: string) => {
  return axiosInstance.get<{ data: OrganizerItem[] }>(
    '/admin/users/organizers',
    {
      params: { search, kycStatus },
    },
  );
};

export const getBannedUsers = (search?: string, roleCode?: string) => {
  return axiosInstance.get<{ data: BannedUserItem[] }>('/admin/users/banned', {
    params: { search, roleCode },
  });
};

export const banUser = (id: string, reason: string) => {
  return axiosInstance.patch(`/admin/users/${id}/ban`, { reason });
};

export const unbanUser = (id: string) => {
  return axiosInstance.patch(`/admin/users/${id}/unban`);
};

export const updateKycStatus = (id: string, status: string) => {
  return axiosInstance.patch(`/admin/users/${id}/kyc`, { status });
};
