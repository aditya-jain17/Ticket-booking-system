import request from "supertest";
import app from "../../src/app";
import { EventModel } from "../../src/models/Event";
import { EventRepository } from "../../src/repositories/EventRepository";
import { seedEvents } from "../../src/seed/seedEvents";
import { getUserToken } from "../helpers/auth";
import { connectTestDb, clearTestDb, closeTestDb } from "../helpers/db";

beforeAll(connectTestDb);
afterEach(clearTestDb);
afterAll(closeTestDb);

describe("seedEvents (real database)", () => {
  it("is idempotent: running twice leaves exactly 12 events", async () => {
    const repo = new EventRepository();
    const first = await seedEvents(repo);
    const second = await seedEvents(repo);

    expect(first).toEqual({ created: 12, skipped: 0 });
    expect(second).toEqual({ created: 0, skipped: 12 });
    expect(await EventModel.countDocuments()).toBe(12);
  });

  it("seeded events show up in GET /api/events, sorted by start time", async () => {
    await seedEvents(new EventRepository());
    const token = await getUserToken();

    const res = await request(app)
      .get("/api/events?pageSize=50")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(12);
    const times = res.body.data.map((e: { startsAt: string }) => new Date(e.startsAt).getTime());
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    expect(res.body.data[0]).not.toHaveProperty("priceCents");
  });

  it("seeded events are searchable by category", async () => {
    await seedEvents(new EventRepository());
    const token = await getUserToken();

    const res = await request(app)
      .get("/api/events/search?category=THEATRE")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
  });
});