import { axiosInstance } from '../axios';
import { EventData } from '@/components/features/search/event-list-item';

export interface ArtistData {
  name: string;
  role: string;
  image: string;
  bio: string;
  isHeadliner: boolean;
}

export interface EventDetailsData {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  venueName: string;
  venueAddress: string;
  googleMapUrl: string;
  coverImageUrl: string;
  ticketStatus: 'AVAILABLE' | 'FAST_SELLING' | 'SOLD_OUT';
  minPrice: number;
  artists: ArtistData[];
  features: string[];
  seatMapUrl: string | null;
}

export interface GetEventsResponse {
  data: EventData[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ZoneData {
  id: string;
  code: string;
  name: string;
  price: number;
  type: 'SEATING' | 'STANDING';
  colorCode: string | null;
  svgRef: string | null;
  detailedMapUrl: string | null;
  totalQuantity: number;
  soldQuantity: number;
  reservedQuantity: number;
  maxPerUser: number;
}

export interface SeatData {
  id: string;
  zoneId: string;
  seatCode: string;
  svgRef: string | null;
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'BLOCKED';
}

export const getEventDetails = async (
  id: string,
): Promise<EventDetailsData> => {
  const response = await axiosInstance.get(`/public/events/${id}`);
  return response.data;
};

export const getTrendingConcert = async (): Promise<EventDetailsData> => {
  const response = await axiosInstance.get('/public/events/trending');
  return response.data;
};

export const getEventZones = async (id: string): Promise<ZoneData[]> => {
  const response = await axiosInstance.get(`/public/events/${id}/zones`);
  return response.data;
};

export const getEvents = async (
  searchParams?: Record<string, string | string[] | undefined>,
): Promise<GetEventsResponse> => {
  const response = await axiosInstance.get('/public/events', {
    params: searchParams,
  });
  return response.data;
};

export const getZoneSeats = async (
  id: string,
  zoneId: string,
): Promise<SeatData[]> => {
  const response = await axiosInstance.get(
    `/public/events/${id}/zones/${zoneId}/seats`,
  );
  return response.data;
};
