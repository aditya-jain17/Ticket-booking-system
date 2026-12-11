import { Schema, model } from "mongoose";

export const BOOKING_STATUSES = ["CONFIRMED", "CANCELLED"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

const bookingSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
  tickets: { type: Number, required: true, min: 1 },
  totalPriceCents: { type: Number, required: true, min: 0 },
  bookedAt: { type: Date, required: true, default: Date.now },
  status: { type: String, enum: BOOKING_STATUSES, required: true, default: "CONFIRMED" },
  cancelledAt: { type: Date, default: null },
});

export const BookingModel = model("Booking", bookingSchema);