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
  cancellable: boolean;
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

    async listMine(userId: string): Promise<PublicBooking[]> {
    const now = new Date();
    const rows = await this.bookings.findByUserWithEvent(userId);
    return rows.map(({ booking, event }) => this.toPublic(booking, event, now));
  }

  /** Check order: 404 -> 403 -> already cancelled -> event started. */
  async cancel(userId: string, bookingId: string): Promise<PublicBooking> {
    const booking = await this.bookings.findById(bookingId);
    if (!booking) throw new AppError(404, "BOOKING_NOT_FOUND", "Booking not found");
    if (booking.userId !== userId) {
      throw new AppError(403, "NOT_BOOKING_OWNER", "You can only cancel your own bookings");
    }
    if (booking.status === "CANCELLED") throw this.alreadyCancelled();

    const event = await this.events.findById(booking.eventId);
    if (!event) throw new AppError(404, "EVENT_NOT_FOUND", "Event not found");

    const now = new Date();
    if (event.startsAt.getTime() <= now.getTime()) {
      throw new AppError(409, "EVENT_ALREADY_STARTED", "This event has already started");
    }

    // Atomic: only ONE caller can flip CONFIRMED -> CANCELLED, so seats are restored once.
    const cancelled = await this.bookings.markCancelled(bookingId, now);
    if (!cancelled) throw this.alreadyCancelled();

    // Known limitation: without transactions (standalone MongoDB), a crash between
    // the two writes would leave the booking cancelled but seats not restored.
    await this.events.incrementSeats(booking.eventId, booking.tickets);

    return this.toPublic(cancelled, event, now);
  }

  private alreadyCancelled(): AppError {
    return new AppError(409, "BOOKING_ALREADY_CANCELLED", "This booking is already cancelled");
  }

    private toPublic(b: BookingRecord, e: EventRecord, now = new Date()): PublicBooking {
    return {
      id: b.id,
      tickets: b.tickets,
      totalPrice: b.totalPriceCents / 100,
      bookedAt: b.bookedAt,
      status: b.status,
      cancelledAt: b.cancelledAt,
      cancellable: b.status === "CONFIRMED" && e.startsAt.getTime() > now.getTime(),
      event: { id: e.id, code: e.code, name: e.name, venue: e.venue, startsAt: e.startsAt },
    };
  }
}