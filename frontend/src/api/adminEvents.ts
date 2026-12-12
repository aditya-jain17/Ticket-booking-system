import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Category, EventsPage } from "../types";
import { api } from "./client";

export interface EventPayload {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  price: number;
  seatsAvailable?: number; // create only
}

/** The API returns upcoming events only, max 50 per page. */
export const useAdminEvents = () =>
  useQuery({
    queryKey: ["events", "admin"],
    queryFn: async () => (await api.get<EventsPage>("/events", { params: { page: 1, pageSize: 50 } })).data,
  });

/** Every admin mutation refetches events on success and on failure. */
const useRefreshEvents = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["events"] });
};

/** Creates an event, or updates it when `id` is given. */
export const useSaveEvent = (id?: string) => {
  const refresh = useRefreshEvents();
  return useMutation({
    mutationFn: async (payload: EventPayload) =>
      (id ? await api.put(`/events/${id}`, payload) : await api.post("/events", payload)).data,
    onSettled: refresh,
  });
};

export const useAddSeats = (id: string) => {
  const refresh = useRefreshEvents();
  return useMutation({
    mutationFn: async (seats: number) => (await api.post(`/events/${id}/add-seats`, { seats })).data,
    onSettled: refresh,
  });
};

export const useDeleteEvent = (id: string) => {
  const refresh = useRefreshEvents();
  return useMutation({
    mutationFn: async () => {
      await api.delete(`/events/${id}`);
    },
    onSettled: refresh,
  });
};