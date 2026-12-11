import { BookingService } from "../../src/services/BookingService";
import type { BookingRecord, BookingRepository } from "../../src/repositories/BookingRepository";
import type { EventRecord, EventRepository } from "../../src/repositories/EventRepository";

const makeRepos = () => ({
  events: {
    findById: jest.fn(),
    incrementSeats: jest.fn(),
  } as unknown as jest.Mocked<EventRepository>,
  bookings: {
    findById: jest.fn(),
    findByUserWithEvent: jest.fn(),
    markCancelled: jest.fn(),
  } as unknown as jest.Mocked<BookingRepository>,
});

const inDays = (days: number): Date => new Date(Date.now() + days * 86_400_000);

const event: EventRecord = {
  id: "e1",
  code: "CON-001",
  name: "Rock Night",
  venue: "City Arena",
  category: "CONCERT",
  startsAt: inDays(7),
  priceCents: 4999,
  seatsAvailable: 10,
};

const booking: BookingRecord = {
  id: "b1",
  userId: "u1",
  eventId: "e1",
  tickets: 3,
  totalPriceCents: 14997,
  bookedAt: new Date(),
  status: "CONFIRMED",
  cancelledAt: null,
};

describe("BookingService.cancel", () => {
  it("cancels the booking and gives its tickets back to the event", async () => {
    const { events, bookings } = makeRepos();
    bookings.findById.mockResolvedValue(booking);
    events.findById.mockResolvedValue(event);
    bookings.markCancelled.mockResolvedValue({ ...booking, status: "CANCELLED", cancelledAt: new Date() });

    const result = await new BookingService(events, bookings).cancel("u1", "b1");

    expect(bookings.markCancelled).toHaveBeenCalledWith("b1", expect.any(Date));
    expect(events.incrementSeats).toHaveBeenCalledWith("e1", 3);
    expect(result).toMatchObject({ id: "b1", status: "CANCELLED", cancellable: false });
    expect(result.cancelledAt).toBeInstanceOf(Date);
    expect(result).not.toHaveProperty("totalPriceCents");
  });

  it("returns BOOKING_NOT_FOUND for an unknown booking", async () => {
    const { events, bookings } = makeRepos();
    bookings.findById.mockResolvedValue(null);

    await expect(new BookingService(events, bookings).cancel("u1", "nope")).rejects.toMatchObject({
      statusCode: 404,
      code: "BOOKING_NOT_FOUND",
    });
    expect(events.incrementSeats).not.toHaveBeenCalled();
  });

  it("rejects someone else's booking with NOT_BOOKING_OWNER and changes nothing", async () => {
    const { events, bookings } = makeRepos();
    bookings.findById.mockResolvedValue(booking);

    await expect(new BookingService(events, bookings).cancel("intruder", "b1")).rejects.toMatchObject({
      statusCode: 403,
      code: "NOT_BOOKING_OWNER",
    });
    expect(bookings.markCancelled).not.toHaveBeenCalled();
    expect(events.incrementSeats).not.toHaveBeenCalled();
  });

  it("checks ownership before status: another user's cancelled booking is still 403", async () => {
    const { events, bookings } = makeRepos();
    bookings.findById.mockResolvedValue({ ...booking, status: "CANCELLED", cancelledAt: new Date() });

    await expect(new BookingService(events, bookings).cancel("intruder", "b1")).rejects.toMatchObject({
      statusCode: 403,
      code: "NOT_BOOKING_OWNER",
    });
  });

  it("rejects an already cancelled booking and does not restore seats again", async () => {
    const { events, bookings } = makeRepos();
    bookings.findById.mockResolvedValue({ ...booking, status: "CANCELLED", cancelledAt: new Date() });

    await expect(new BookingService(events, bookings).cancel("u1", "b1")).rejects.toMatchObject({
      statusCode: 409,
      code: "BOOKING_ALREADY_CANCELLED",
    });
    expect(events.incrementSeats).not.toHaveBeenCalled();
  });

  it("rejects cancellation once the event has started", async () => {
    const { events, bookings } = makeRepos();
    bookings.findById.mockResolvedValue(booking);
    events.findById.mockResolvedValue({ ...event, startsAt: inDays(-1) });

    await expect(new BookingService(events, bookings).cancel("u1", "b1")).rejects.toMatchObject({
      statusCode: 409,
      code: "EVENT_ALREADY_STARTED",
    });
    expect(bookings.markCancelled).not.toHaveBeenCalled();
    expect(events.incrementSeats).not.toHaveBeenCalled();
  });

  it("loses a cancel race gracefully: no seats restored when markCancelled returns null", async () => {
    const { events, bookings } = makeRepos();
    bookings.findById.mockResolvedValue(booking);
    events.findById.mockResolvedValue(event);
    bookings.markCancelled.mockResolvedValue(null);

    await expect(new BookingService(events, bookings).cancel("u1", "b1")).rejects.toMatchObject({
      statusCode: 409,
      code: "BOOKING_ALREADY_CANCELLED",
    });
    expect(events.incrementSeats).not.toHaveBeenCalled();
  });
});

describe("BookingService.listMine", () => {
  it("maps bookings with event summary and price in currency units", async () => {
    const { events, bookings } = makeRepos();
    bookings.findByUserWithEvent.mockResolvedValue([{ booking, event }]);

    const result = await new BookingService(events, bookings).listMine("u1");

    expect(bookings.findByUserWithEvent).toHaveBeenCalledWith("u1");
    expect(result[0]).toMatchObject({
      id: "b1",
      tickets: 3,
      totalPrice: 149.97,
      status: "CONFIRMED",
      cancellable: true,
      event: { id: "e1", code: "CON-001", name: "Rock Night", venue: "City Arena" },
    });
    expect(result[0]).not.toHaveProperty("totalPriceCents");
  });

  it("marks a booking as not cancellable when cancelled or when the event started", async () => {
    const { events, bookings } = makeRepos();
    bookings.findByUserWithEvent.mockResolvedValue([
      { booking: { ...booking, id: "b2", status: "CANCELLED", cancelledAt: new Date() }, event },
      { booking: { ...booking, id: "b3" }, event: { ...event, startsAt: inDays(-1) } },
    ]);

    const result = await new BookingService(events, bookings).listMine("u1");

    expect(result.map((b) => b.cancellable)).toEqual([false, false]);
  });
});