import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import app from "../../src/app";
import { BookingModel } from "../../src/models/Booking";
import { EventModel } from "../../src/models/Event";
import { getAdminToken, getUserToken } from "../helpers/auth";
import { connectTestDb, clearTestDb, closeTestDb } from "../helpers/db";

const inDays = (days: number): Date => new Date(Date.now() + days * 86_400_000);
const userIdOf = (token: string): string => (jwt.decode(token) as { sub: string }).sub;

const insertEvent = async (overrides: Record<string, unknown> = {}): Promise<string> => {
  const doc = await EventModel.create({
    code: "CON-001",
    name: "Rock Night",
    venue: "City Arena",
    category: "CONCERT",
    startsAt: inDays(7),
    priceCents: 4999,
    seatsAvailable: 7,
    ...overrides,
  });
  return doc._id.toString();
};

const insertBooking = async (userId: string, eventId: string, overrides: Record<string, unknown> = {}) => {
  const doc = await BookingModel.create({
    userId,
    eventId,
    tickets: 3,
    totalPriceCents: 14997,
    bookedAt: new Date(),
    status: "CONFIRMED",
    ...overrides,
  });
  return doc._id.toString();
};

const seatsOf = async (id: string): Promise<number | undefined> =>
  (await EventModel.findById(id))?.seatsAvailable;

let adminToken: string;
let userToken: string;
let otherToken: string;

const me = (token = userToken) =>
  request(app).get("/api/bookings/me").set("Authorization", `Bearer ${token}`);

const cancel = (id: string, token = userToken) =>
  request(app).post(`/api/bookings/${id}/cancel`).set("Authorization", `Bearer ${token}`);

beforeAll(connectTestDb);
beforeEach(async () => {
  adminToken = await getAdminToken();
  userToken = await getUserToken("user@example.com");
  otherToken = await getUserToken("other@example.com");
});
afterEach(clearTestDb);
afterAll(closeTestDb);

describe("GET /api/bookings/me", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).get("/api/bookings/me");
    expect(res.status).toBe(401);
  });

  it("returns an empty array when the user has no bookings", async () => {
    const res = await me();
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("returns only the logged-in user's bookings, newest first", async () => {
    const eventId = await insertEvent();
    const older = await insertBooking(userIdOf(userToken), eventId, { bookedAt: inDays(-2) });
    const newer = await insertBooking(userIdOf(userToken), eventId, { bookedAt: inDays(-1) });
    await insertBooking(userIdOf(otherToken), eventId);

    const res = await me();

    expect(res.status).toBe(200);
    expect(res.body.map((b: { id: string }) => b.id)).toEqual([newer, older]);
  });

  it("includes event summary, price in currency units and cancellable flag", async () => {
    const eventId = await insertEvent();
    await insertBooking(userIdOf(userToken), eventId);

    const res = await me();

    expect(res.body[0]).toMatchObject({
      tickets: 3,
      totalPrice: 149.97,
      status: "CONFIRMED",
      cancellable: true,
      event: { id: eventId, code: "CON-001", name: "Rock Night", venue: "City Arena" },
    });
    expect(res.body[0].event.startsAt).toEqual(expect.any(String));
    expect(res.body[0]).not.toHaveProperty("totalPriceCents");
  });

  it("marks cancelled bookings and bookings of started events as not cancellable", async () => {
    const future = await insertEvent({ code: "FUT-1" });
    const started = await insertEvent({ code: "OLD-1", startsAt: inDays(-1) });
    const uid = userIdOf(userToken);
    await insertBooking(uid, future, { status: "CANCELLED", cancelledAt: new Date(), bookedAt: inDays(-3) });
    await insertBooking(uid, started, { bookedAt: inDays(-4) });

    const res = await me();

    expect(res.body).toHaveLength(2);
    res.body.forEach((b: { cancellable: boolean }) => expect(b.cancellable).toBe(false));
  });
});

describe("POST /api/bookings/:id/cancel", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).post(`/api/bookings/${new mongoose.Types.ObjectId()}/cancel`);
    expect(res.status).toBe(401);
  });

  it("cancels the booking and restores the seats", async () => {
    const eventId = await insertEvent({ seatsAvailable: 7 });
    const bookingId = await insertBooking(userIdOf(userToken), eventId, { tickets: 3 });

    const res = await cancel(bookingId);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: bookingId, status: "CANCELLED", cancellable: false });
    expect(res.body.cancelledAt).toEqual(expect.any(String));
    expect(await seatsOf(eventId)).toBe(10);
    expect((await BookingModel.findById(bookingId))?.status).toBe("CANCELLED");
  });

  it("rejects another user's booking with 403 and changes nothing", async () => {
    const eventId = await insertEvent({ seatsAvailable: 7 });
    const bookingId = await insertBooking(userIdOf(userToken), eventId);

    const res = await cancel(bookingId, otherToken);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("NOT_BOOKING_OWNER");
    expect(await seatsOf(eventId)).toBe(7);
    expect((await BookingModel.findById(bookingId))?.status).toBe("CONFIRMED");
  });

  it("gives admins no override: 403 on someone else's booking", async () => {
    const eventId = await insertEvent();
    const bookingId = await insertBooking(userIdOf(userToken), eventId);

    const res = await cancel(bookingId, adminToken);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("NOT_BOOKING_OWNER");
  });

  it("returns 404 BOOKING_NOT_FOUND for unknown and malformed ids", async () => {
    const unknown = await cancel(new mongoose.Types.ObjectId().toString());
    const malformed = await cancel("not-an-object-id");

    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe("BOOKING_NOT_FOUND");
    expect(malformed.status).toBe(404);
    expect(malformed.body.error.code).toBe("BOOKING_NOT_FOUND");
  });

  it("cannot be cancelled twice, and seats are restored only once", async () => {
    const eventId = await insertEvent({ seatsAvailable: 7 });
    const bookingId = await insertBooking(userIdOf(userToken), eventId, { tickets: 3 });

    const first = await cancel(bookingId);
    const second = await cancel(bookingId);

    expect(first.status).toBe(200);
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe("BOOKING_ALREADY_CANCELLED");
    expect(await seatsOf(eventId)).toBe(10);
  });

  it("restores seats once when the same cancel arrives twice in parallel", async () => {
    const eventId = await insertEvent({ seatsAvailable: 7 });
    const bookingId = await insertBooking(userIdOf(userToken), eventId, { tickets: 3 });

    const results = await Promise.all([cancel(bookingId), cancel(bookingId)]);

    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([200, 409]);
    expect(await seatsOf(eventId)).toBe(10);
  });

  it("rejects cancellation after the event started, changing nothing", async () => {
    const eventId = await insertEvent({ startsAt: inDays(-1), seatsAvailable: 7 });
    const bookingId = await insertBooking(userIdOf(userToken), eventId);

    const res = await cancel(bookingId);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EVENT_ALREADY_STARTED");
    expect(await seatsOf(eventId)).toBe(7);
    expect((await BookingModel.findById(bookingId))?.status).toBe("CONFIRMED");
  });

  it("full flow: book via API, cancel via API, seats return to the original count", async () => {
    const eventId = await insertEvent({ seatsAvailable: 10 });

    const booked = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 4 });
    expect(booked.status).toBe(201);
    expect(await seatsOf(eventId)).toBe(6);

    const cancelled = await cancel(booked.body.id);
    expect(cancelled.status).toBe(200);
    expect(await seatsOf(eventId)).toBe(10);
  });
});