import { create } from 'zustand';
import { toast } from 'sonner';

export type ZoneType = 'STANDING' | 'SEATED';

export interface ZoneDefinition {
  id: string;
  name: string;
  type: ZoneType;
  price: number;
  color: string;
  maxPerUser?: number;
}

export interface Seat {
  id: string;
  zoneId: string;
  cx: number;
  cy: number;
  price: number;
  status: 'available' | 'sold_out';
  row: string;
  number: string;
  zone: string;
  seatCode: string;
  svgRef?: string | null;
}

export interface StandingTicketSelection {
  zoneId: string;
  zoneName: string;
  quantity: number;
  price: number;
  color: string;
}

interface SeatStore {
  maxTicketsPerOrder: number;
  setMaxTicketsPerOrder: (limit: number) => void;
  selectedSeats: Seat[];
  standingTickets: StandingTicketSelection[];
  timeLeft: number; // in seconds
  isExpired: boolean;
  toggleSeat: (seat: Seat) => void;
  removeSeat: (seatId: string) => void;
  addStandingTickets: (selection: StandingTicketSelection) => void;
  removeStandingTickets: (zoneId: string) => void;
  clearCart: () => void;
  getTotalTickets: () => number;
  tick: () => void;
  resetTimer: () => void;
}

export const useSeatStore = create<SeatStore>((set, get) => ({
  maxTicketsPerOrder: 2, // Organizer limit
  setMaxTicketsPerOrder: (limit) => set({ maxTicketsPerOrder: limit }),
  selectedSeats: [],
  standingTickets: [],
  timeLeft: 300, // 5 minutes
  isExpired: false,

  tick: () =>
    set((state) => {
      if (state.timeLeft <= 0) return { isExpired: true };
      return { timeLeft: state.timeLeft - 1 };
    }),

  resetTimer: () => set({ timeLeft: 300, isExpired: false }),

  getTotalTickets: () => {
    const { selectedSeats, standingTickets } = get();
    const standingCount = standingTickets.reduce(
      (sum, t) => sum + t.quantity,
      0,
    );
    return selectedSeats.length + standingCount;
  },

  toggleSeat: (seat) =>
    set((state) => {
      if (seat.status === 'sold_out') return state;

      const isSelected = state.selectedSeats.some((s) => s.id === seat.id);
      if (isSelected) {
        return {
          selectedSeats: state.selectedSeats.filter((s) => s.id !== seat.id),
        };
      } else {
        if (state.getTotalTickets() >= state.maxTicketsPerOrder) {
          toast.error(
            `Bạn chỉ được mua tối đa ${state.maxTicketsPerOrder} vé!`,
          );
          return state;
        }
        return { selectedSeats: [...state.selectedSeats, seat] };
      }
    }),

  removeSeat: (seatId) =>
    set((state) => ({
      selectedSeats: state.selectedSeats.filter((s) => s.id !== seatId),
    })),

  addStandingTickets: (selection) =>
    set((state) => {
      const currentTotal = state.getTotalTickets();
      const existingSelection = state.standingTickets.find(
        (t) => t.zoneId === selection.zoneId,
      );
      const existingQty = existingSelection ? existingSelection.quantity : 0;

      // Check limit
      const allowedToAdd =
        state.maxTicketsPerOrder - (currentTotal - existingQty);
      const actualQtyToAdd = Math.min(selection.quantity, allowedToAdd);

      if (actualQtyToAdd <= 0) return state;

      const newSelection = { ...selection, quantity: actualQtyToAdd };

      if (existingSelection) {
        return {
          standingTickets: state.standingTickets.map((t) =>
            t.zoneId === selection.zoneId ? newSelection : t,
          ),
        };
      } else {
        return {
          standingTickets: [...state.standingTickets, newSelection],
        };
      }
    }),

  removeStandingTickets: (zoneId) =>
    set((state) => ({
      standingTickets: state.standingTickets.filter((t) => t.zoneId !== zoneId),
    })),

  clearCart: () => set({ selectedSeats: [], standingTickets: [] }),
}));
