import { axiosInstance } from '@/lib/axios';

export type GuestStatus =
  | 'IMPORTED'
  | 'TICKET_ISSUED'
  | 'CHECKED_IN'
  | 'CANCELLED';

export type ProcessingStatus =
  | 'UPLOADED'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED';

export interface VipGuest {
  id: string;
  email: string;
  phone: string;
  full_name: string;
  guest_code: string;
  status: GuestStatus;
  created_at: string;
  updated_at: string;
  concert: {
    id: string;
    title: string;
  };
  batch: {
    id: string;
    file_name: string;
  } | null;
}

export interface GuestImportBatch {
  id: string;
  concert_id: string;
  uploaded_by: string;
  file_name: string;
  status: ProcessingStatus;
  total_rows: number;
  success_rows: number;
  failed_rows: number;
  error_log_url: string | null;
  created_at: string;
  finished_at: string | null;
  concert?: {
    id: string;
    title: string;
  };
}

export interface GuestImportResult {
  batch: GuestImportBatch;
  summary: {
    total_rows: number;
    success_rows: number;
    failed_rows: number;
    duplicate_rows: number;
  };
  errors: Array<{
    row: number;
    reason: string;
  }>;
}

export interface GuestListResponse {
  items: VipGuest[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

export interface GuestBatchListResponse {
  items: GuestImportBatch[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

export interface GuestQuery {
  page?: number;
  limit?: number;
  concert_id?: string;
  status?: GuestStatus | '';
  search?: string;
}

export interface GuestBatchQuery {
  page?: number;
  limit?: number;
  concert_id?: string;
}

export async function importVipGuests(concertId: string, file: File) {
  const formData = new FormData();
  formData.append('concert_id', concertId);
  formData.append('file', file);

  const response = await axiosInstance.post<{
    success: true;
    data: GuestImportResult;
  }>('/organizer/guests/import', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data.data;
}

export async function getVipGuests(query: GuestQuery) {
  const response = await axiosInstance.get<{
    success: true;
    data: GuestListResponse;
  }>('/organizer/guests', { params: query });
  return response.data.data;
}

export async function getGuestImportBatches(query: GuestBatchQuery) {
  const response = await axiosInstance.get<{
    success: true;
    data: GuestBatchListResponse;
  }>('/organizer/guests/batches', { params: query });
  return response.data.data;
}

export async function downloadGuestImportErrorReport(
  batchId: string,
  fileName: string,
) {
  const response = await axiosInstance.get<Blob>(
    `/organizer/guests/batches/${batchId}/error-report`,
    { responseType: 'blob' },
  );
  const objectUrl = URL.createObjectURL(response.data);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = `${fileName}-import-error.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}
