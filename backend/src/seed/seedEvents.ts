import type { EventRepository } from "../repositories/EventRepository";
import { buildSampleEvents } from "./sampleEvents";

const MONGO_DUPLICATE_KEY = 11000;

export const seedEvents = async (
  events: EventRepository,
  now: Date = new Date()
): Promise<{ created: number; skipped: number }> => {
  let created = 0;
  let skipped = 0;

  for (const event of buildSampleEvents(now)) {
    if (await events.findByCode(event.code)) {
      skipped++;
      continue;
    }
    try {
      await events.create(event);
      created++;
    } catch (err) {
      // Another seed run inserted this code between our check and our insert.
      if ((err as { code?: number }).code === MONGO_DUPLICATE_KEY) {
        skipped++;
        continue;
      }
      throw err;
    }
  }
  return { created, skipped };
};