import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { BookingItem } from "../types";
import { api } from "./client";

export const useBookTickets = (eventId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (tickets: number) => {
      const { data } = await api.post(`/events/${eventId}/book`, {
        tickets,
      });

      return data;
    },

    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["events"] }),
  });
};

export const useMyBookings = () =>
  useQuery({
    queryKey: ["bookings"],

    queryFn: async () =>
      (await api.get<BookingItem[]>("/bookings/me")).data,
  });

export const useCancelBooking = (bookingId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () =>
      (await api.post(`/bookings/${bookingId}/cancel`)).data,

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });
};