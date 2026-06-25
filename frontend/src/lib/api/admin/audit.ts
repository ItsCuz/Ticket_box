import { axiosInstance } from '../../axios';

export interface AuditLog {
  id: string;
  timestamp: string;
  actor: string;
  type: string;
  target: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  details: string;
}

export interface GetAuditLogsResponse {
  success: boolean;
  data: AuditLog[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const getAuditLogs = async (
  search?: string,
  severity?: string,
  page: number = 1,
  limit: number = 20,
): Promise<GetAuditLogsResponse> => {
  const params: Record<string, string | number> = { page, limit };
  if (search) params.search = search;
  if (severity) params.severity = severity;

  const response = await axiosInstance.get('/admin/audit-logs', { params });
  return response.data;
};
