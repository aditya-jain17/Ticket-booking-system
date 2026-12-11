import { BookingService } from "../../src/services/BookingService";
import type { BookingRepository } from "../../src/repositories/BookingRepository";
import type { EventRecord, EventRepository } from "../../src/repositories/EventRepository";

const makeRepos = () => ({
  events: {
    findById: jest.fn(),
    reserveSeats: jest.fn(),
    incrementSeats: jest.fn(),
  } as unknown as jest.Mocked<EventRepository>,
  bookings: { create: jest.fn() } as unknown as jest.Mocked<BookingRepository>,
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
  seatsAvailable: 100,
};

describe("BookingService.book", () => {
  it.each([
    ["zero", 0],
    ["negative", -1],
    ["fractional", 1.5],
    ["numeric string", "2"],
    ["null", null],
    ["undefined", undefined],
    ["NaN", NaN],
  ])("rejects %s ticket count with INVALID_TICKET_COUNT and touches nothing", async (_l, tickets) => {
    const { events, bookings } = makeRepos();

    await expect(new BookingService(events, bookings).book("u1", "e1", tickets)).rejects.toMatchObject({
      statusCode: 400,
      code: "INVALID_TICKET_COUNT",
    });
    expect(events.reserveSeats).not.toHaveBeenCalled();
    expect(bookings.create).not.toHaveBeenCalled();
  });

  it("returns EVENT_NOT_FOUND for an unknown event", async () => {
    const { events, bookings } = makeRepos();
    events.findById.mockResolvedValue(null);

    await expect(new BookingService(events, bookings).book("u1", "nope", 1)).rejects.toMatchObject({
      statusCode: 404,
      code: "EVENT_NOT_FOUND",
    });
  });

  it("rejects an event that has already started, without reserving seats", async () => {
    const { events, bookings } = makeRepos();
    events.findById.mockResolvedValue({ ...event, startsAt: inDays(-1) });

    await expect(new BookingService(events, bookings).book("u1", "e1", 1)).rejects.toMatchObject({
      statusCode: 409,
      code: "EVENT_ALREADY_STARTED",
    });
    expect(events.reserveSeats).not.toHaveBeenCalled();
  });

  it("rejects with INSUFFICIENT_SEATS when the atomic reserve fails, and creates no booking", async () => {
    const { events, bookings } = makeRepos();
    events.findById.mockResolvedValue(event);
    events.reserveSeats.mockResolvedValue(null);

    await expect(new BookingService(events, bookings).book("u1", "e1", 101)).rejects.toMatchObject({
      statusCode: 409,
      code: "INSUFFICIENT_SEATS",
    });
    expect(bookings.create).not.toHaveBeenCalled();
  });

  it("allows booking exactly the seats available", async () => {
    const { events, bookings } = makeRepos();
    events.findById.mockResolvedValue(event);
    events.reserveSeats.mockResolvedValue({ ...event, seatsAvailable: 0 });
    bookings.create.mockImplementation(async (data) => ({ id: "b1", cancelledAt: null, ...data }));

    await new BookingService(events, bookings).book("u1", "e1", 100);

    expect(events.reserveSeats).toHaveBeenCalledWith("e1", 100, expect.any(Date));
  });

  it("stores the booking with price snapshot, CONFIRMED status and booking time", async () => {
    const { events, bookings } = makeRepos();
    events.findById.mockResolvedValue(event);
    events.reserveSeats.mockResolvedValue({ ...event, seatsAvailable: 97 });
    bookings.create.mockImplementation(async (data) => ({ id: "b1", cancelledAt: null, ...data }));

    const result = await new BookingService(events, bookings).book("u1", "e1", 3);

    expect(bookings.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "u1",
        eventId: "e1",
        tickets: 3,
        totalPriceCents: 3 * 4999,
        status: "CONFIRMED",
        bookedAt: expect.any(Date),
      })
    );
    expect(result).toMatchObject({
      id: "b1",
      tickets: 3,
      totalPrice: 149.97,
      status: "CONFIRMED",
      event: { id: "e1", code: "CON-001", name: "Rock Night", venue: "City Arena" },
    });
    expect(result).not.toHaveProperty("totalPriceCents");
  });

  it("releases the reserved seats if saving the booking fails", async () => {
    const { events, bookings } = makeRepos();
    events.findById.mockResolvedValue(event);
    events.reserveSeats.mockResolvedValue({ ...event, seatsAvailable: 98 });
    bookings.create.mockRejectedValue(new Error("db down"));

    await expect(new BookingService(events, bookings).book("u1", "e1", 2)).rejects.toThrow("db down");
    expect(events.incrementSeats).toHaveBeenCalledWith("e1", 2);
  });
});