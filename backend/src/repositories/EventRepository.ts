import { EventModel, type Category } from "../models/Event";
import mongoose from "mongoose";


export interface NewEvent {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: Date;
  priceCents: number;
  seatsAvailable: number;
}

export type EventPatch = Partial<Omit<NewEvent, "seatsAvailable">>;

export interface EventRecord extends NewEvent {
  id: string;
}

export interface UpcomingQuery {
  now: Date;
  page: number;
  pageSize: number;
}

export interface SearchFilter {
  now: Date;
  q?: string;
  venue?: string;
  category?: Category;
  dateFrom?: Date;
  dateTo?: Date;
  minPriceCents?: number;
  maxPriceCents?: number;
  page: number;
  pageSize: number;
}

const escapeRegex = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const toRecord = (doc: {
  _id: { toString(): string };
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: Date;
  priceCents: number;
  seatsAvailable: number;
}): EventRecord => ({
  id: doc._id.toString(),
  code: doc.code,
  name: doc.name,
  venue: doc.venue,
  category: doc.category as Category,
  startsAt: doc.startsAt,
  priceCents: doc.priceCents,
  seatsAvailable: doc.seatsAvailable,
});


export class EventRepository {
  async findByCode(code: string): Promise<EventRecord | null> {
    const doc = await EventModel.findOne({ code }).lean();
    return doc ? toRecord(doc) : null;
  }

  async create(data: NewEvent): Promise<EventRecord> {
    const doc = await EventModel.create(data);
    return toRecord(doc);
  }

    
  async search(f: SearchFilter): Promise<{ items: EventRecord[]; total: number }> {
    const startsAt: Record<string, Date> = { $gt: f.now };
    if (f.dateFrom) startsAt.$gte = f.dateFrom;
    if (f.dateTo) startsAt.$lte = f.dateTo;

    const filter: Record<string, unknown> = { startsAt };
    if (f.q) filter.name = { $regex: escapeRegex(f.q), $options: "i" };
    if (f.venue) filter.venue = { $regex: escapeRegex(f.venue), $options: "i" };
    if (f.category) filter.category = f.category;

    if (f.minPriceCents !== undefined || f.maxPriceCents !== undefined) {
      const price: Record<string, number> = {};
      if (f.minPriceCents !== undefined) price.$gte = f.minPriceCents;
      if (f.maxPriceCents !== undefined) price.$lte = f.maxPriceCents;
      filter.priceCents = price;
    }

    const [docs, total] = await Promise.all([
      EventModel.find(filter)
        .sort({ startsAt: 1 })
        .skip((f.page - 1) * f.pageSize)
        .limit(f.pageSize)
        .lean(),
      EventModel.countDocuments(filter),
    ]);
    return { items: docs.map(toRecord), total };
  }

    
  async findById(id: string): Promise<EventRecord | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = await EventModel.findById(id).lean();
    return doc ? toRecord(doc) : null;
  }

  async update(id: string, patch: EventPatch): Promise<EventRecord | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = await EventModel.findByIdAndUpdate(
      id,
      { $set: patch },
      {  returnDocument: "after" , runValidators: true }
    ).lean();
    return doc ? toRecord(doc) : null;
  }

  async deleteById(id: string): Promise<boolean> {
    if (!mongoose.isValidObjectId(id)) return false;
    const result = await EventModel.deleteOne({ _id: id });
    return result.deletedCount === 1;
  }

    
  async reserveSeats(id: string, count: number, now: Date): Promise<EventRecord | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = await EventModel.findOneAndUpdate(
      { _id: id, seatsAvailable: { $gte: count }, startsAt: { $gt: now } },
      { $inc: { seatsAvailable: -count } },
      { returnDocument: "after" }
    ).lean();
    return doc ? toRecord(doc) : null;
  }

 
  async incrementSeats(id: string, count: number): Promise<EventRecord | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = await EventModel.findByIdAndUpdate(
      id,
      { $inc: { seatsAvailable: count } },
      { returnDocument: "after" }
    ).lean();
    return doc ? toRecord(doc) : null;
  }

  async findUpcoming({ now, page, pageSize }: UpcomingQuery): Promise<{ items: EventRecord[]; total: number }> {
    const filter = { startsAt: { $gt: now } };
    const [docs, total] = await Promise.all([
      EventModel.find(filter)
        .sort({ startsAt: 1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean(),
      EventModel.countDocuments(filter),
    ]);
    return { items: docs.map(toRecord), total };
  }
}