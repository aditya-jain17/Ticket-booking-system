import mongoose from "mongoose";
import request from "supertest";
import app from "../../src/app";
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
    seatsAvailable: 100,
    ...overrides,
  });
  return doc._id.toString();
};

let adminToken: string;
let userToken: string;

const put = (id: string, body: unknown, token = adminToken) =>
  request(app).put(`/api/events/${id}`).set("Authorization", `Bearer ${token}`).send(body as object);

const del = (id: string, token = adminToken) =>
  request(app).delete(`/api/events/${id}`).set("Authorization", `Bearer ${token}`);

beforeAll(connectTestDb);
beforeEach(async () => {
  adminToken = await getAdminToken();
  userToken = await getUserToken();
});
afterEach(clearTestDb);
afterAll(closeTestDb);

describe("PUT /api/events/:id", () => {
  it("returns 401 without a token", async () => {
    const id = await insertEvent();
    const res = await request(app).put(`/api/events/${id}`).send({ name: "New name" });
    expect(res.status).toBe(401);
  });

  it("returns 403 for a non-admin user", async () => {
    const id = await insertEvent();
    const res = await put(id, { name: "New name" }, userToken);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("updates only the provided fields", async () => {
    const id = await insertEvent();
    const res = await put(id, { name: "Rock Night Reloaded", price: 59.5 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id,
      code: "CON-001",
      name: "Rock Night Reloaded",
      venue: "City Arena",
      price: 59.5,
      seatsAvailable: 100,
    });
    expect(res.body).not.toHaveProperty("priceCents");
  });

  it("normalizes the code to uppercase", async () => {
    const id = await insertEvent();
    const res = await put(id, { code: "new-code" });
    expect(res.status).toBe(200);
    expect(res.body.code).toBe("NEW-CODE");
  });

  it("allows an event to keep its own code (any casing)", async () => {
    const id = await insertEvent();
    const res = await put(id, { code: "con-001", name: "Same Code Event" });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Same Code Event");
  });

  it("rejects another event's code (case-insensitive) with 409", async () => {
    await insertEvent({ code: "TAKEN" });
    const id = await insertEvent({ code: "MINE" });

    const res = await put(id, { code: "taken" });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EVENT_CODE_EXISTS");
    expect((await EventModel.findById(id))?.code).toBe("MINE");
  });

  it("ignores seatsAvailable: seats change only via add-seats and bookings", async () => {
    const id = await insertEvent({ seatsAvailable: 100 });
    const res = await put(id, { name: "Renamed Event", seatsAvailable: 9999 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(100);
    expect((await EventModel.findById(id))?.seatsAvailable).toBe(100);
  });

  it("returns 404 EVENT_NOT_FOUND for an unknown id", async () => {
    const res = await put(new mongoose.Types.ObjectId().toString(), { name: "Whatever" });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("EVENT_NOT_FOUND");
  });

  it("returns 404 EVENT_NOT_FOUND for a malformed id, not 500", async () => {
    const res = await put("not-an-object-id", { name: "Whatever" });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("EVENT_NOT_FOUND");
  });

  it.each([
    ["empty body", {}],
    ["body with only seatsAvailable", { seatsAvailable: 5 }],
    ["past start time", { startsAt: new Date(Date.now() - 86_400_000).toISOString() }],
    ["negative price", { price: -1 }],
    ["price with 3 decimals", { price: 10.123 }],
    ["unknown category", { category: "PARTY" }],
    ["code with invalid characters", { code: "bad code!" }],
    ["short name", { name: "Hi" }],
    ["invalid date", { startsAt: "not-a-date" }],
  ])("returns 400 VALIDATION_ERROR for %s", async (_label, body) => {
    const id = await insertEvent();
    const res = await put(id, body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("DELETE /api/events/:id", () => {
  it("returns 401 without a token", async () => {
    const id = await insertEvent();
    const res = await request(app).delete(`/api/events/${id}`);
    expect(res.status).toBe(401);
  });

  it("returns 403 for a non-admin user and keeps the event", async () => {
    const id = await insertEvent();
    const res = await del(id, userToken);
    expect(res.status).toBe(403);
    expect(await EventModel.countDocuments({ _id: id })).toBe(1);
  });

  it("deletes the event and returns 204 with no body", async () => {
    const id = await insertEvent();
    const res = await del(id);

    expect(res.status).toBe(204);
    expect(res.body).toEqual({});
    expect(await EventModel.countDocuments({ _id: id })).toBe(0);
  });

  it("returns 404 EVENT_NOT_FOUND for an unknown id", async () => {
    const res = await del(new mongoose.Types.ObjectId().toString());
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("EVENT_NOT_FOUND");
  });

  it("returns 404 EVENT_NOT_FOUND for a malformed id, not 500", async () => {
    const res = await del("not-an-object-id");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("EVENT_NOT_FOUND");
  });
});