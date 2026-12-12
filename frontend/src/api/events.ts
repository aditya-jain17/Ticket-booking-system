import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { EventItem, EventsPage } from "../types";
import { api } from "./client";

export const fetchEvents = async (page: number): Promise<EventsPage> => {
  const { data } = await api.get<EventsPage>("/events", { params: { page } });
  return data;
};

/** keepPreviousData keeps the old cards on screen while the next page loads. */
export const useEvents = (page: number) =>
  useQuery({
    queryKey: ["events", page],
    queryFn: () => fetchEvents(page),
    placeholderData: keepPreviousData,
  });

export type { EventItem };