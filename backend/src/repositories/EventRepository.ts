import { EventModel, type Category } from "../models/Event";

export interface NewEvent {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: Date;
  priceCents: number;
  seatsAvailable: number;
}

export interface EventRecord extends NewEvent {
  id: string;
}

export interface UpcomingQuery {
  now: Date;
  page: number;
  pageSize: number;
}

const toRecord = (doc: {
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

/** All database access for events. Returns plain objects with `id`. */
export class EventRepository {
  async findByCode(code: string): Promise<EventRecord | null> {
    const doc = await EventModel.findOne({ code }).lean();
    return doc ? toRecord(doc) : null;
  }

  async create(data: NewEvent): Promise<EventRecord> {
    const doc = await EventModel.create(data);
    return toRecord(doc);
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