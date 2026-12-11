import mongoose from "mongoose";
import { BookingModel, type BookingStatus } from "../models/Booking";
import { EventModel } from "../models/Event";
import { toRecord, type EventRecord } from "./EventRepository";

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

const toBookingRecord = (doc: {
  _id: { toString(): string };
  userId: unknown;
  eventId: unknown;
  tickets: number;
  totalPriceCents: number;
  bookedAt: Date;
  status: string;
  cancelledAt?: Date | null;
}): BookingRecord => ({
  id: doc._id.toString(),
  userId: String(doc.userId),
  eventId: String(doc.eventId),
  tickets: doc.tickets,
  totalPriceCents: doc.totalPriceCents,
  bookedAt: doc.bookedAt,
  status: doc.status as BookingStatus,
  cancelledAt: doc.cancelledAt ?? null,
});


export class BookingRepository {
  async create(data: NewBooking): Promise<BookingRecord> {
    const doc = await BookingModel.create(data);
    return toBookingRecord(doc);
  }

 
  async findById(id: string): Promise<BookingRecord | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = await BookingModel.findById(id).lean();
    return doc ? toBookingRecord(doc) : null;
  }

  
  async findByUserWithEvent(
    userId: string
  ): Promise<{ booking: BookingRecord; event: EventRecord }[]> {
    if (!mongoose.isValidObjectId(userId)) return [];
    const docs = await BookingModel.find({ userId }).sort({ bookedAt: -1 }).lean();
    const events = await EventModel.find({ _id: { $in: docs.map((d) => d.eventId) } }).lean();
    const byId = new Map(events.map((e) => [e._id.toString(), toRecord(e)]));

    return docs.flatMap((d) => {
      const event = byId.get(String(d.eventId));
      return event ? [{ booking: toBookingRecord(d), event }] : [];
    });
  }

  async markCancelled(id: string, now: Date): Promise<BookingRecord | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = await BookingModel.findOneAndUpdate(
      { _id: id, status: "CONFIRMED" },
      { $set: { status: "CANCELLED", cancelledAt: now } },
      { returnDocument: "after" }
    ).lean();
    return doc ? toBookingRecord(doc) : null;
  }

    
  async countConfirmedByEvent(eventId: string): Promise<number> {
    if (!mongoose.isValidObjectId(eventId)) return 0;
    return BookingModel.countDocuments({ eventId, status: "CONFIRMED" });
  }

  
  async deleteByEvent(eventId: string): Promise<void> {
    if (!mongoose.isValidObjectId(eventId)) return;
    await BookingModel.deleteMany({ eventId });
  }
}