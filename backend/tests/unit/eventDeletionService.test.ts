import { EventDeletionService } from "../../src/services/EventDeletionService";
import type { BookingRepository } from "../../src/repositories/BookingRepository";
import type { EventRecord, EventRepository } from "../../src/repositories/EventRepository";

const makeRepos = () => ({
  events: { findById: jest.fn(), deleteById: jest.fn() } as unknown as jest.Mocked<EventRepository>,
  bookings: {
    countConfirmedByEvent: jest.fn(),
    deleteByEvent: jest.fn(),
  } as unknown as jest.Mocked<BookingRepository>,
});

const event: EventRecord = {
  id: "e1",
  code: "CON-001",
  name: "Rock Night",
  venue: "City Arena",
  category: "CONCERT",
  startsAt: new Date(Date.now() + 86_400_000),
  priceCents: 4999,
  seatsAvailable: 10,
};

describe("EventDeletionService.delete", () => {
  it("returns EVENT_NOT_FOUND for an unknown event, before checking bookings", async () => {
    const { events, bookings } = makeRepos();
    events.findById.mockResolvedValue(null);

    await expect(new EventDeletionService(events, bookings).delete("nope")).rejects.toMatchObject({
      statusCode: 404,
      code: "EVENT_NOT_FOUND",
    });
    expect(bookings.countConfirmedByEvent).not.toHaveBeenCalled();
  });

  it("rejects with EVENT_HAS_ACTIVE_BOOKINGS and deletes nothing", async () => {
    const { events, bookings } = makeRepos();
    events.findById.mockResolvedValue(event);
    bookings.countConfirmedByEvent.mockResolvedValue(2);

    await expect(new EventDeletionService(events, bookings).delete("e1")).rejects.toMatchObject({
      statusCode: 409,
      code: "EVENT_HAS_ACTIVE_BOOKINGS",
    });
    expect(bookings.deleteByEvent).not.toHaveBeenCalled();
    expect(events.deleteById).not.toHaveBeenCalled();
  });

  it("deletes cancelled bookings first, then the event, when nothing is confirmed", async () => {
    const { events, bookings } = makeRepos();
    events.findById.mockResolvedValue(event);
    bookings.countConfirmedByEvent.mockResolvedValue(0);
    events.deleteById.mockResolvedValue(true);

    await expect(new EventDeletionService(events, bookings).delete("e1")).resolves.toBeUndefined();

    expect(bookings.deleteByEvent).toHaveBeenCalledWith("e1");
    expect(events.deleteById).toHaveBeenCalledWith("e1");
    expect(bookings.deleteByEvent.mock.invocationCallOrder[0]).toBeLessThan(
      events.deleteById.mock.invocationCallOrder[0]
    );
  });

  it("returns EVENT_NOT_FOUND if the event vanished before the final delete", async () => {
    const { events, bookings } = makeRepos();
    events.findById.mockResolvedValue(event);
    bookings.countConfirmedByEvent.mockResolvedValue(0);
    events.deleteById.mockResolvedValue(false);

    await expect(new EventDeletionService(events, bookings).delete("e1")).rejects.toMatchObject({
      statusCode: 404,
      code: "EVENT_NOT_FOUND",
    });
  });
});