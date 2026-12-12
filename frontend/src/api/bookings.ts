import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";

/**
 * Books tickets for one event. The events list is refetched on success AND on
 * failure, because a failure usually means the seat count changed under us.
 */
export const useBookTickets = (eventId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (tickets: number) => {
      const { data } = await api.post(`/events/${eventId}/book`, { tickets });
      return data;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["events"] }),
  });
};