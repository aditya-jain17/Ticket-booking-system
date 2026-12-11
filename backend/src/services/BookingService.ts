import { AppError } from "../errors/AppError";
import type { BookingStatus } from "../models/Booking";
import type { BookingRecord, BookingRepository } from "../repositories/BookingRepository";
import type { EventRecord, EventRepository } from "../repositories/EventRepository";

export interface PublicBooking {
  id: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
  cancelledAt: Date | null;
  event: { id: string; code: string; name: string; venue: string; startsAt: Date };
}

/** Business rules for booking tickets. */
export class BookingService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository
  ) {}

  /** `tickets` is `unknown` on purpose: "2" or null must give INVALID_TICKET_COUNT. */
  async book(userId: string, eventId: string, tickets: unknown): Promise<PublicBooking> {
    if (typeof tickets !== "number" || !Number.isInteger(tickets) || tickets < 1) {
      throw new AppError(400, "INVALID_TICKET_COUNT", "Tickets must be a whole number of at least 1");
    }

    const event = await this.events.findById(eventId);
    if (!event) throw new AppError(404, "EVENT_NOT_FOUND", "Event not found");

    const now = new Date();
    if (event.startsAt.getTime() <= now.getTime()) {
      throw new AppError(409, "EVENT_ALREADY_STARTED", "This event has already started");
    }

    // Atomic: checks seats and decrements in one operation.
    const reserved = await this.events.reserveSeats(eventId, tickets, now);
    if (!reserved) {
      throw new AppError(409, "INSUFFICIENT_SEATS", "Not enough seats available");
    }

    try {
      const booking = await this.bookings.create({
        userId,
        eventId,
        tickets,
        // Price at the time of booking, so later price changes do not alter it.
        totalPriceCents: event.priceCents * tickets,
        bookedAt: now,
        status: "CONFIRMED",
      });
      return this.toPublic(booking, event);
    } catch (err) {
      // Compensation: no transactions on standalone MongoDB, so give the seats back.
      await this.events.incrementSeats(eventId, tickets);
      throw err;
    }
  }

  private toPublic(b: BookingRecord, e: EventRecord): PublicBooking {
    return {
      id: b.id,
      tickets: b.tickets,
      totalPrice: b.totalPriceCents / 100,
      bookedAt: b.bookedAt,
      status: b.status,
      cancelledAt: b.cancelledAt,
      event: { id: e.id, code: e.code, name: e.name, venue: e.venue, startsAt: e.startsAt },
    };
  }
}