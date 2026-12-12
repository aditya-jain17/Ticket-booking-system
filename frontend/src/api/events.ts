import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { filtersToParams, hasActiveFilters, type Filters } from "../lib/filters";
import type { EventItem, EventsPage } from "../types";
import { api } from "./client";

/** No active filter: GET /events. Otherwise GET /events/search. */
export const fetchEvents = async (filters: Filters, page: number): Promise<EventsPage> => {
  const active = hasActiveFilters(filters);
  const { data } = await api.get<EventsPage>(active ? "/events/search" : "/events", {
    params: { ...(active ? filtersToParams(filters) : {}), page },
  });
  return data;
};

/** keepPreviousData keeps the old cards on screen while the next result loads. */
export const useEvents = (filters: Filters, page: number, enabled = true) =>
  useQuery({
    queryKey: ["events", filters, page],
    queryFn: () => fetchEvents(filters, page),
    placeholderData: keepPreviousData,
    enabled,
  });

export type { EventItem };