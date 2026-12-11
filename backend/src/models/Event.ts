import { Schema, model } from "mongoose";

export const CATEGORIES = ["CONCERT", "CONFERENCE", "SPORTS", "THEATRE"] as const;
export type Category = (typeof CATEGORIES)[number];

const eventSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, enum: CATEGORIES, required: true },
    startsAt: { type: Date, required: true },
    priceCents: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

eventSchema.index({ startsAt: 1 });
eventSchema.index({ category: 1 });

export const EventModel = model("Event", eventSchema);