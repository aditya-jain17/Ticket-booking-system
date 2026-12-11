import { AppError } from "../errors/AppError";
import type { Category } from "../models/Event";
import type { EventRecord, EventRepository } from "../repositories/EventRepository";
import type { CreateEventInput, ListQuery, SearchQuery } from "../validators/eventValidator";

const MONGO_DUPLICATE_KEY = 11000;

export interface PublicEvent {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: Date;
  price: number;
  seatsAvailable: number;
}

/** Business rules for events. */
export class EventService {
  constructor(private readonly events: EventRepository) {}

  async create(input: CreateEventInput): Promise<PublicEvent> {
    const code = input.code.trim().toUpperCase();

    if (await this.events.findByCode(code)) throw this.codeExists();

    if (input.startsAt.getTime() <= Date.now()) {
      throw new AppError(400, "VALIDATION_ERROR", "Event start time must be in the future", [
        { path: "startsAt", message: "Must be in the future" },
      ]);
    }

    try {
      const created = await this.events.create({
        code,
        name: input.name,
        venue: input.venue,
        category: input.category,
        startsAt: input.startsAt,
        priceCents: Math.round(input.price * 100),
        seatsAvailable: input.seatsAvailable,
      });
      return this.toPublic(created);
    } catch (err) {
      if ((err as { code?: number }).code === MONGO_DUPLICATE_KEY) throw this.codeExists();
      throw err;
    }
  }

  async list({ page, pageSize }: ListQuery) {
    const { items, total } = await this.events.findUpcoming({ now: new Date(), page, pageSize });
    return { data: items.map((e) => this.toPublic(e)), page, pageSize, total };
  }

    async search(query: SearchQuery) {
    const { minPrice, maxPrice, ...rest } = query;
    const { items, total } = await this.events.search({
      ...rest,
      now: new Date(),
      minPriceCents: minPrice === undefined ? undefined : Math.round(minPrice * 100),
      maxPriceCents: maxPrice === undefined ? undefined : Math.round(maxPrice * 100),
    });
    return { data: items.map((e) => this.toPublic(e)), page: query.page, pageSize: query.pageSize, total };
  }

  private codeExists(): AppError {
    return new AppError(409, "EVENT_CODE_EXISTS", "An event with this code already exists");
  }

  private toPublic(e: EventRecord): PublicEvent {
    return {
      id: e.id,
      code: e.code,
      name: e.name,
      venue: e.venue,
      category: e.category,
      startsAt: e.startsAt,
      price: e.priceCents / 100,
      seatsAvailable: e.seatsAvailable,
    };
  }
}