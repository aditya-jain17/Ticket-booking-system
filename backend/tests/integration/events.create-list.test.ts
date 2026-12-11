import request from "supertest";
import app from "../../src/app";
import { EventModel } from "../../src/models/Event";
import { getAdminToken, getUserToken } from "../helpers/auth";
import { connectTestDb, clearTestDb, closeTestDb } from "../helpers/db";

const inDays = (days: number): string => new Date(Date.now() + days * 86_400_000).toISOString();

const validEvent = {
  code: "CON-001",
  name: "Rock Night",
  venue: "City Arena",
  category: "CONCERT",
  startsAt: inDays(7),
  price: 49.99,
  seatsAvailable: 100,
};

/** Inserts directly so we can create past events, which the API rejects. */
const insertEvent = (overrides: Record<string, unknown>) =>
  EventModel.create({
    code: "X-1",
    name: "Sample Event",
    venue: "Hall",
    category: "THEATRE",
    startsAt: new Date(inDays(5)),
    priceCents: 1000,
    seatsAvailable: 10,
    ...overrides,
  });

let adminToken: string;
let userToken: string;

beforeAll(connectTestDb);
beforeEach(async () => {
  adminToken = await getAdminToken();
  userToken = await getUserToken();
});
afterEach(clearTestDb);
afterAll(closeTestDb);

describe("POST /api/events", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).post("/api/events").send(validEvent);
    expect(res.status).toBe(401);
  });

  it("returns 403 for a non-admin user", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send(validEvent);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("creates an event as admin and returns 201", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validEvent, code: "con-001" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      code: "CON-001",
      name: "Rock Night",
      venue: "City Arena",
      category: "CONCERT",
      price: 49.99,
      seatsAvailable: 100,
    });
    expect(res.body.id).toEqual(expect.any(String));
    expect(res.body).not.toHaveProperty("priceCents");
  });

  it("rejects a duplicate code (case-insensitive) with 409", async () => {
    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEvent);

    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validEvent, code: "con-001" });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EVENT_CODE_EXISTS");
  });

  it.each([
    ["past start time", { startsAt: inDays(-1) }],
    ["negative price", { price: -5 }],
    ["price with 3 decimals", { price: 10.123 }],
    ["negative seats", { seatsAvailable: -1 }],
    ["fractional seats", { seatsAvailable: 2.5 }],
    ["unknown category", { category: "PARTY" }],
    ["code with invalid characters", { code: "bad code!" }],
    ["code too short", { code: "AB" }],
    ["invalid date string", { startsAt: "not-a-date" }],
    ["short name", { name: "Hi" }],
  ])("returns 400 VALIDATION_ERROR for %s", async (_label, override) => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...validEvent, ...override });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 400 VALIDATION_ERROR for missing fields", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("GET /api/events", () => {
  const get = (query = "") =>
    request(app).get(`/api/events${query}`).set("Authorization", `Bearer ${userToken}`);

  it("returns 401 without a token", async () => {
    const res = await request(app).get("/api/events");
    expect(res.status).toBe(401);
  });

  it("returns only upcoming events, sorted by start time ascending", async () => {
    await insertEvent({ code: "LATE", startsAt: new Date(inDays(20)) });
    await insertEvent({ code: "SOON", startsAt: new Date(inDays(2)) });
    await insertEvent({ code: "PAST", startsAt: new Date(inDays(-3)) });

    const res = await get();

    expect(res.status).toBe(200);
    expect(res.body.data.map((e: { code: string }) => e.code)).toEqual(["SOON", "LATE"]);
    expect(res.body).toMatchObject({ page: 1, pageSize: 12, total: 2 });
  });

  it("shows price in currency units, not cents", async () => {
    await insertEvent({ code: "PRICE", priceCents: 1999 });
    const res = await get();
    expect(res.body.data[0].price).toBe(19.99);
    expect(res.body.data[0]).not.toHaveProperty("priceCents");
  });

  it("paginates with page and pageSize", async () => {
    await insertEvent({ code: "E1", startsAt: new Date(inDays(1)) });
    await insertEvent({ code: "E2", startsAt: new Date(inDays(2)) });
    await insertEvent({ code: "E3", startsAt: new Date(inDays(3)) });

    const res = await get("?page=2&pageSize=2");

    expect(res.status).toBe(200);
    expect(res.body.data.map((e: { code: string }) => e.code)).toEqual(["E3"]);
    expect(res.body).toMatchObject({ page: 2, pageSize: 2, total: 3 });
  });

  it.each([
    ["pageSize above 50", "?pageSize=51"],
    ["pageSize of 0", "?pageSize=0"],
    ["page of 0", "?page=0"],
    ["non-numeric page", "?page=abc"],
  ])("returns 400 VALIDATION_ERROR for %s", async (_label, query) => {
    const res = await get(query);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});