import jwt from "jsonwebtoken";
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
    seatsAvailable: 10,
    ...overrides,
  });
  return doc._id.toString();
};

const insertBooking = async (userId: string, eventId: string, overrides: Record<string, unknown> = {}) => {
  const doc = await BookingModel.create({
    userId,
    eventId,
    tickets: 2,
    totalPriceCents: 9998,
    bookedAt: new Date(),
    status: "CONFIRMED",
    ...overrides,
  });
  return doc._id.toString();
};

let adminToken: string;
let userToken: string;

const del = (id: string) =>
  request(app).delete(`/api/events/${id}`).set("Authorization", `Bearer ${adminToken}`);

beforeAll(connectTestDb);
beforeEach(async () => {
  adminToken = await getAdminToken();
  userToken = await getUserToken();
});
afterEach(clearTestDb);
afterAll(closeTestDb);

describe("DELETE /api/events/:id with bookings", () => {
  it("returns 409 EVENT_HAS_ACTIVE_BOOKINGS and keeps event and booking", async () => {
    const eventId = await insertEvent();
    const bookingId = await insertBooking(userIdOf(userToken), eventId);

    const res = await del(eventId);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EVENT_HAS_ACTIVE_BOOKINGS");
    expect(await EventModel.countDocuments({ _id: eventId })).toBe(1);
    expect(await BookingModel.countDocuments({ _id: bookingId })).toBe(1);
  });

  it("still blocks when only one of several bookings is confirmed", async () => {
    const eventId = await insertEvent();
    const uid = userIdOf(userToken);
    await insertBooking(uid, eventId, { status: "CANCELLED", cancelledAt: new Date() });
    await insertBooking(uid, eventId);

    const res = await del(eventId);

    expect(res.status).toBe(409);
    expect(await BookingModel.countDocuments({ eventId })).toBe(2);
  });

  it("deletes the event and its cancelled bookings when none are confirmed", async () => {
    const eventId = await insertEvent();
    const uid = userIdOf(userToken);
    await insertBooking(uid, eventId, { status: "CANCELLED", cancelledAt: new Date() });
    await insertBooking(uid, eventId, { status: "CANCELLED", cancelledAt: new Date() });

    const res = await del(eventId);

    expect(res.status).toBe(204);
    expect(await EventModel.countDocuments({ _id: eventId })).toBe(0);
    expect(await BookingModel.countDocuments({ eventId })).toBe(0);
  });

  it("leaves other events' bookings untouched", async () => {
    const target = await insertEvent({ code: "TARGET" });
    const other = await insertEvent({ code: "OTHER" });
    const uid = userIdOf(userToken);
    await insertBooking(uid, target, { status: "CANCELLED", cancelledAt: new Date() });
    await insertBooking(uid, other);

    const res = await del(target);

    expect(res.status).toBe(204);
    expect(await BookingModel.countDocuments({ eventId: other })).toBe(1);
    expect(await EventModel.countDocuments({ _id: other })).toBe(1);
  });

  it("blocks deletion of a started event that still has confirmed bookings", async () => {
    const eventId = await insertEvent({ startsAt: inDays(-1) });
    await insertBooking(userIdOf(userToken), eventId);

    const res = await del(eventId);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EVENT_HAS_ACTIVE_BOOKINGS");
  });

  it("full flow: delete is blocked, then allowed after the user cancels", async () => {
    const eventId = await insertEvent();
    const booked = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });
    expect(booked.status).toBe(201);

    expect((await del(eventId)).status).toBe(409);

    await request(app)
      .post(`/api/bookings/${booked.body.id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect((await del(eventId)).status).toBe(204);
    expect(await EventModel.countDocuments({ _id: eventId })).toBe(0);
  });
});