import { BookingModel, type BookingStatus } from "../models/Booking";

export interface NewBooking {
  userId: string;
  eventId: string;
  tickets: number;
  totalPriceCents: number;
  bookedAt: Date;
  status: BookingStatus;
}

export interface BookingRecord extends NewBooking {
  id: string;
  cancelledAt: Date | null;
}

/** All database access for bookings. */
export class BookingRepository {
  async create(data: NewBooking): Promise<BookingRecord> {
    const doc = await BookingModel.create(data);
    return {
      id: doc._id.toString(),
      userId: data.userId,
      eventId: data.eventId,
      tickets: data.tickets,
      totalPriceCents: data.totalPriceCents,
      bookedAt: doc.bookedAt,
      status: data.status,
      cancelledAt: doc.cancelledAt ?? null,
    };
  }
}