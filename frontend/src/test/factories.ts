import type { BookingItem, EventItem } from "../types";

export const makeEvent = (
  overrides: Partial<EventItem> = {}
): EventItem => ({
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

export const eventsPage = (
  data: EventItem[],
  page = 1,
  pageSize = 12,
  total = data.length
) => ({
  data,
  page,
  pageSize,
  total,
});

export const makeBooking = (
  overrides: Partial<BookingItem> = {}
): BookingItem => ({
  id: "b1",
  tickets: 3,
  totalPrice: 149.97,
  bookedAt: new Date().toISOString(),
  status: "CONFIRMED",
  cancelledAt: null,
  cancellable: true,
  event: {
    id: "e1",
    code: "CON-001",
    name: "Rock Night Live",
    venue: "City Arena",
    startsAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
  },
  ...overrides,
});