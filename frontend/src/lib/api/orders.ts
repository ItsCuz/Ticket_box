import { axiosInstance } from '../axios';

export interface TicketLimitResponse {
  success: boolean;
  data: {
    maxAllowed: number;
    purchased: number;
  };
}

export const getUserTicketLimit = async (
  concertId: string,
  ticketTypeId?: string,
): Promise<TicketLimitResponse> => {
  const response = await axiosInstance.get(`/orders/limits/${concertId}`, {
    params: ticketTypeId ? { ticketTypeId } : undefined,
  });
  return response.data;
};
