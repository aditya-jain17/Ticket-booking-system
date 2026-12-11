import mongoose from "mongoose";
import request from "supertest";
import app from "../../src/app";
import { BookingModel } from "../../src/models/Booking";
import { EventModel } from "../../src/models/Event";
import { getAdminToken, getUserToken } from "../helpers/auth";
import { connectTestDb, clearTestDb, closeTestDb } from "../helpers/db";

const inDays = (days: number): Date => new Date(Date.now() + days * 86_400_000);

const insertEvent = async (overrides: Record<string, unknown> = {}): Promise<string> => {
  const doc = await EventModel.create({
    code: "CON-001",
    name: "Rock Night",
    venue: "City Arena",
    category: "CONCERT",
    startsAt: inDays(7),
    priceCents: 4999,
    seatsAvailable: 5,
    ...overrides,
  });
  return doc._id.toString();
};

const seatsOf = async (id: string): Promise<number | undefined> =>
  (await EventModel.findById(id))?.seatsAvailable;

let adminToken: string;
let userToken: string;

const book = (id: string, body: unknown, token = userToken) =>
  request(app)
    .post(`/api/events/${id}/book`)
    .set("Authorization", `Bearer ${token}`)
    .send(body as object);

const addSeats = (id: string, body: unknown, token = adminToken) =>
  request(app)
    .post(`/api/events/${id}/add-seats`)
    .set("Authorization", `Bearer ${token}`)
    .send(body as object);

beforeAll(connectTestDb);
beforeEach(async () => {
  adminToken = await getAdminToken();
  userToken = await getUserToken();
});
afterEach(clearTestDb);
afterAll(closeTestDb);

describe("POST /api/events/:id/book", () => {
  it("returns 401 without a token", async () => {
    const id = await insertEvent();
    const res = await request(app).post(`/api/events/${id}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
  });

  it("books tickets, decreases seats and stores the booking", async () => {
    const id = await insertEvent({ seatsAvailable: 10 });

    const res = await book(id, { tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      tickets: 3,
      totalPrice: 149.97,
      status: "CONFIRMED",
      event: { id, code: "CON-001", name: "Rock Night", venue: "City Arena" },
    });
    expect(res.body.id).toEqual(expect.any(String));
    expect(res.body.bookedAt).toEqual(expect.any(String));
    expect(res.body).not.toHaveProperty("totalPriceCents");
    expect(await seatsOf(id)).toBe(7);

    const stored = await BookingModel.findOne({ _id: res.body.id }).lean();
    expect(stored).toMatchObject({ tickets: 3, totalPriceCents: 14997, status: "CONFIRMED" });
  });

  it("snapshots the price: later price changes do not alter existing bookings", async () => {
    const id = await insertEvent();
    const res = await book(id, { tickets: 2 });

    await EventModel.updateOne({ _id: id }, { priceCents: 99900 });

    const stored = await BookingModel.findById(res.body.id).lean();
    expect(stored?.totalPriceCents).toBe(9998);
  });

  it("allows booking exactly the remaining seats", async () => {
    const id = await insertEvent({ seatsAvailable: 5 });
    const res = await book(id, { tickets: 5 });
    expect(res.status).toBe(201);
    expect(await seatsOf(id)).toBe(0);
  });

  it("rejects more tickets than available with 409 and leaves seats unchanged", async () => {
    const id = await insertEvent({ seatsAvailable: 5 });
    const res = await book(id, { tickets: 6 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("INSUFFICIENT_SEATS");
    expect(await seatsOf(id)).toBe(5);
    expect(await BookingModel.countDocuments()).toBe(0);
  });

  it("rejects a sold-out event with INSUFFICIENT_SEATS", async () => {
    const id = await insertEvent({ seatsAvailable: 0 });
    const res = await book(id, { tickets: 1 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("INSUFFICIENT_SEATS");
  });

  it("rejects an event that already started with 409 and leaves seats unchanged", async () => {
    const id = await insertEvent({ startsAt: inDays(-1) });
    const res = await book(id, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EVENT_ALREADY_STARTED");
    expect(await seatsOf(id)).toBe(5);
  });

  it.each([
    ["zero", { tickets: 0 }],
    ["negative", { tickets: -1 }],
    ["fractional", { tickets: 1.5 }],
    ["string", { tickets: "2" }],
    ["null", { tickets: null }],
    ["missing field", {}],
  ])("rejects %s ticket count with 400 INVALID_TICKET_COUNT and unchanged seats", async (_l, body) => {
    const id = await insertEvent();
    const res = await book(id, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_TICKET_COUNT");
    expect(await seatsOf(id)).toBe(5);
  });

  it("returns 404 EVENT_NOT_FOUND for an unknown id", async () => {
    const res = await book(new mongoose.Types.ObjectId().toString(), { tickets: 1 });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("EVENT_NOT_FOUND");
  });

  it("returns 404 EVENT_NOT_FOUND for a malformed id, not 500", async () => {
    const res = await book("not-an-object-id", { tickets: 1 });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("EVENT_NOT_FOUND");
  });

  it("never overbooks: 10 parallel single-ticket bookings on 5 seats", async () => {
    const id = await insertEvent({ seatsAvailable: 5 });

    const results = await Promise.all(Array.from({ length: 10 }, () => book(id, { tickets: 1 })));

    const ok = results.filter((r) => r.status === 201);
    const failed = results.filter((r) => r.status === 409);
    expect(ok).toHaveLength(5);
    expect(failed).toHaveLength(5);
    failed.forEach((r) => expect(r.body.error.code).toBe("INSUFFICIENT_SEATS"));
    expect(await seatsOf(id)).toBe(0);
    expect(await BookingModel.countDocuments({ eventId: id })).toBe(5);
  });
});

describe("POST /api/events/:id/add-seats", () => {
  it("returns 401 without a token", async () => {
    const id = await insertEvent();
    const res = await request(app).post(`/api/events/${id}/add-seats`).send({ seats: 10 });
    expect(res.status).toBe(401);
  });

  it("returns 403 for a non-admin and leaves seats unchanged", async () => {
    const id = await insertEvent();
    const res = await addSeats(id, { seats: 10 }, userToken);
    expect(res.status).toBe(403);
    expect(await seatsOf(id)).toBe(5);
  });

  it("adds seats and returns the updated event", async () => {
    const id = await insertEvent({ seatsAvailable: 5 });
    const res = await addSeats(id, { seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id, seatsAvailable: 55, price: 49.99 });
    expect(res.body).not.toHaveProperty("priceCents");
    expect(await seatsOf(id)).toBe(55);
  });

  it("makes a sold-out event bookable again", async () => {
    const id = await insertEvent({ seatsAvailable: 0 });
    await addSeats(id, { seats: 2 });
    const res = await book(id, { tickets: 2 });
    expect(res.status).toBe(201);
  });

  it.each([
    ["zero", { seats: 0 }],
    ["negative", { seats: -5 }],
    ["fractional", { seats: 2.5 }],
    ["string", { seats: "10" }],
    ["above 100000", { seats: 100001 }],
    ["missing field", {}],
  ])("rejects %s with 400 INVALID_SEAT_COUNT", async (_l, body) => {
    const id = await insertEvent();
    const res = await addSeats(id, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_SEAT_COUNT");
    expect(await seatsOf(id)).toBe(5);
  });

  it("returns 404 EVENT_NOT_FOUND for unknown and malformed ids", async () => {
    const unknown = await addSeats(new mongoose.Types.ObjectId().toString(), { seats: 5 });
    const malformed = await addSeats("not-an-object-id", { seats: 5 });

    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe("EVENT_NOT_FOUND");
    expect(malformed.status).toBe(404);
    expect(malformed.body.error.code).toBe("EVENT_NOT_FOUND");
  });
});