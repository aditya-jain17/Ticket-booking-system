import type { EventItem } from "../types";

export const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: "e1",
  code: "CON-001",
  name: "Rock Night Live",
  venue: "City Arena",
  category: "CONCERT",
  startsAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
  price: 49.99,
  seatsAvailable: 100,
  ...overrides,
});

export const eventsPage = (data: EventItem[], page = 1, pageSize = 12, total = data.length) => ({
  data,
  page,
  pageSize,
  total,
});