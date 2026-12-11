import { AppError } from "../errors/AppError";
import type { BookingRepository } from "../repositories/BookingRepository";
import type { EventRepository } from "../repositories/EventRepository";

/** Deletes events while protecting customers who still hold confirmed bookings. */
export class EventDeletionService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository
  ) {}

  /** Check order: 404 -> 409 -> delete cancelled bookings -> delete event. */
  async delete(eventId: string): Promise<void> {
    if (!(await this.events.findById(eventId))) throw this.notFound();

    if ((await this.bookings.countConfirmedByEvent(eventId)) > 0) {
      throw new AppError(
        409,
        "EVENT_HAS_ACTIVE_BOOKINGS",
        "Cannot delete an event that has confirmed bookings"
      );
    }

    // Known limitation: without transactions (standalone MongoDB), a booking could
    // slip in between the check above and the deletes below.
    await this.bookings.deleteByEvent(eventId);
    if (!(await this.events.deleteById(eventId))) throw this.notFound();
  }

  private notFound(): AppError {
    return new AppError(404, "EVENT_NOT_FOUND", "Event not found");
  }
}