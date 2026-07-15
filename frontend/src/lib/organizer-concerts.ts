import { axiosInstance } from '@/lib/axios';

export type ConcertStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'PUBLISHED'
  | 'SUSPENDED'
  | 'CANCELLED'
  | 'FINISHED';
export type EventCategory = 'CONCERT' | 'SPORTS' | 'THEATER' | 'FESTIVAL';
export type TicketZoneType = 'SEATING' | 'STANDING';
export type SeatStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'BLOCKED';

export interface ConcertPayload {
  title: string;
  category?: EventCategory;
  artist_name: string;
  description?: string;
  seat_map_url?: string;
  cover_image_url?: string;
  thumbnail_url?: string;
  venue_name: string;
  venue_address?: string;
  required_staff_count: number;
  starts_at: string;
  ends_at?: string;
  sales_starts_at: string;
  sales_ends_at: string;
}

export interface OrganizerConcert {
  id: string;
  organizer_id: string;
  title: string;
  category: EventCategory;
  artist_name: string;
  artist_bio: string | null;
  description: string | null;
  seat_map_url: string | null;
  cover_image_url: string | null;
  thumbnail_url: string | null;
  venue_name: string;
  venue_address: string | null;
  required_staff_count: number;
  starts_at: string;
  ends_at: string | null;
  sales_starts_at: string;
  sales_ends_at: string;
  status: ConcertStatus;
  created_at: string;
  updated_at: string;
  counts?: {
    ticket_types: number;
    orders: number;
    tickets: number;
    assigned_staff: number;
  };
  statistics?: {
    total_seats: number;
    total_capacity: number;
    sold_quantity: number;
    reserved_quantity: number;
  };
}

export interface ConcertStaffAccount {
  id: string;
  email: string;
  password: string | null;
  assigned_at: string;
}

export interface OrganizerConcertStaffSummary {
  concert_id: string;
  required_staff_count: number;
  assigned_staff_count: number;
  staff_accounts: ConcertStaffAccount[];
}

export interface OrganizerTicketType {
  id: string;
  concert_id: string;
  code: string;
  name: string;
  price: string | number;
  currency: string;
  total_quantity: number;
  reserved_quantity: number;
  sold_quantity: number;
  max_per_user: number;
  type: TicketZoneType;
  color_code: string | null;
  svg_ref: string | null;
  detailed_map_url: string | null;
  sales_starts_at: string | null;
  sales_ends_at: string | null;
  created_at: string;
  updated_at: string;
  _count?: {
    seats: number;
    order_items: number;
    tickets: number;
  };
}

export interface TicketTypePayload {
  code: string;
  name: string;
  price: number;
  currency?: string;
  total_quantity: number;
  max_per_user?: number;
  type?: TicketZoneType;
  color_code?: string;
  svg_ref?: string;
  detailed_map_url?: string;
  sales_starts_at?: string;
  sales_ends_at?: string;
}

export interface OrganizerSeat {
  id: string;
  ticket_type_id: string;
  seat_code: string;
  svg_ref: string | null;
  status: SeatStatus;
  created_at: string;
  updated_at: string;
}

export interface SeatBatchPayload {
  row_label: string;
  start_number: number;
  quantity: number;
  svg_prefix?: string;
}

export interface ConcertListResponse {
  items: OrganizerConcert[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

export interface ConcertListQuery {
  page?: number;
  limit?: number;
  status?: ConcertStatus | '';
  search?: string;
  sort?: 'created_at' | 'updated_at' | 'starts_at' | 'title';
  order?: 'asc' | 'desc';
}

export async function getOrganizerConcerts(query: ConcertListQuery) {
  const response = await axiosInstance.get<{
    success: true;
    data: ConcertListResponse;
  }>('/organizer/concerts', { params: query });
  return response.data.data;
}

export async function getOrganizerConcert(id: string) {
  const response = await axiosInstance.get<{
    success: true;
    data: OrganizerConcert;
  }>(`/organizer/concerts/${id}`);
  return response.data.data;
}

export async function getOrganizerConcertStaff(id: string) {
  const response = await axiosInstance.get<{
    success: true;
    data: OrganizerConcertStaffSummary;
  }>(`/organizer/concerts/${id}/staff`);
  return response.data.data;
}

export async function createOrganizerConcert(payload: ConcertPayload) {
  const response = await axiosInstance.post<{
    success: true;
    data: OrganizerConcert;
  }>('/organizer/concerts', payload);
  return response.data.data;
}

export async function updateOrganizerConcert(
  id: string,
  payload: Partial<ConcertPayload>,
) {
  const response = await axiosInstance.patch<{
    success: true;
    data: OrganizerConcert;
  }>(`/organizer/concerts/${id}`, payload);
  return response.data.data;
}

export async function submitOrganizerConcertForReview(id: string) {
  const response = await axiosInstance.post<{
    success: true;
    data: OrganizerConcert;
  }>(`/organizer/concerts/${id}/submit-review`);
  return response.data.data;
}

export async function removeOrganizerConcert(id: string) {
  const response = await axiosInstance.delete<{
    success: true;
    data: { id: string; action: 'DELETED' | 'CANCELLED' };
  }>(`/organizer/concerts/${id}`);
  return response.data.data;
}

export async function getOrganizerTicketTypes(concertId: string) {
  const response = await axiosInstance.get<{
    success: true;
    data: OrganizerTicketType[];
  }>(`/organizer/concerts/${concertId}/ticket-types`);
  return response.data.data;
}

export async function createOrganizerTicketType(
  concertId: string,
  payload: TicketTypePayload,
) {
  const response = await axiosInstance.post<{
    success: true;
    data: OrganizerTicketType;
  }>(`/organizer/concerts/${concertId}/ticket-types`, payload);
  return response.data.data;
}

export async function updateOrganizerTicketType(
  concertId: string,
  ticketTypeId: string,
  payload: Partial<TicketTypePayload>,
) {
  const response = await axiosInstance.patch<{
    success: true;
    data: OrganizerTicketType;
  }>(`/organizer/concerts/${concertId}/ticket-types/${ticketTypeId}`, payload);
  return response.data.data;
}

export async function removeOrganizerTicketType(
  concertId: string,
  ticketTypeId: string,
) {
  const response = await axiosInstance.delete<{
    success: true;
    data: { id: string; action: 'DELETED' };
  }>(`/organizer/concerts/${concertId}/ticket-types/${ticketTypeId}`);
  return response.data.data;
}

export async function getOrganizerSeats(
  concertId: string,
  ticketTypeId: string,
) {
  const response = await axiosInstance.get<{
    success: true;
    data: OrganizerSeat[];
  }>(`/organizer/concerts/${concertId}/ticket-types/${ticketTypeId}/seats`);
  return response.data.data;
}

export async function createOrganizerSeatBatch(
  concertId: string,
  ticketTypeId: string,
  payload: SeatBatchPayload,
) {
  const response = await axiosInstance.post<{
    success: true;
    data: { created: number; seats: OrganizerSeat[] };
  }>(
    `/organizer/concerts/${concertId}/ticket-types/${ticketTypeId}/seats/batch`,
    payload,
  );
  return response.data.data;
}

export function getApiErrorMessage(error: unknown) {
  const requestError = error as {
    message?: string;
    response?: { data?: { message?: string | string[] } };
  };
  const message = requestError.response?.data?.message;

  if (Array.isArray(message)) return message.join(', ');
  return message || requestError.message || 'Đã xảy ra lỗi. Vui lòng thử lại.';
}
