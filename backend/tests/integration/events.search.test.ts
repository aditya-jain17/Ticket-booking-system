import request from "supertest";
import app from "../../src/app";
import { EventModel } from "../../src/models/Event";
import { getUserToken } from "../helpers/auth";
import { connectTestDb, clearTestDb, closeTestDb } from "../helpers/db";

const inDays = (days: number): Date => new Date(Date.now() + days * 86_400_000);
const dateOnly = (d: Date): string => d.toISOString().slice(0, 10);

const insertEvent = (overrides: Record<string, unknown>) =>
  EventModel.create({
    code: "X-1",
    name: "Sample Event",
    venue: "Hall",
    category: "THEATRE",
    startsAt: inDays(5),
    priceCents: 1000,
    seatsAvailable: 10,
    ...overrides,
  });

let userToken: string;

const search = (query = "") =>
  request(app).get(`/api/events/search${query}`).set("Authorization", `Bearer ${userToken}`);

const codes = (res: request.Response): string[] =>
  res.body.data.map((e: { code: string }) => e.code);

beforeAll(connectTestDb);
beforeEach(async () => {
  userToken = await getUserToken();
  await insertEvent({
    code: "ROCK", name: "Rock Night", venue: "City Arena",
    category: "CONCERT", startsAt: inDays(3), priceCents: 5000,
  });
  await insertEvent({
    code: "TECH", name: "Tech Summit", venue: "Expo Centre",
    category: "CONFERENCE", startsAt: inDays(10), priceCents: 20000,
  });
  await insertEvent({
    code: "DERBY", name: "City Derby", venue: "City Stadium",
    category: "SPORTS", startsAt: inDays(20), priceCents: 1500,
  });
  await insertEvent({
    code: "OLD", name: "Rock Revival", venue: "City Arena",
    category: "CONCERT", startsAt: inDays(-2), priceCents: 5000,
  });
});
afterEach(clearTestDb);
afterAll(closeTestDb);

describe("GET /api/events/search", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).get("/api/events/search");
    expect(res.status).toBe(401);
  });

  it("with no filters returns all upcoming events sorted by start time", async () => {
    const res = await search();
    expect(res.status).toBe(200);
    expect(codes(res)).toEqual(["ROCK", "TECH", "DERBY"]);
    expect(res.body).toMatchObject({ page: 1, pageSize: 12, total: 3 });
  });

  it("never returns past events, even when they match the filter", async () => {
    const res = await search("?q=revival");
    expect(codes(res)).toEqual([]);
  });

  it("filters by name, case-insensitive partial match", async () => {
    const res = await search("?q=SUMM");
    expect(codes(res)).toEqual(["TECH"]);
  });

  it("filters by venue, case-insensitive partial match", async () => {
    const res = await search("?venue=city");
    expect(codes(res)).toEqual(["ROCK", "DERBY"]);
  });

  it("filters by category", async () => {
    const res = await search("?category=SPORTS");
    expect(codes(res)).toEqual(["DERBY"]);
  });

  it("filters by minPrice and maxPrice in currency units (inclusive)", async () => {
    const res = await search("?minPrice=15&maxPrice=50");
    expect(codes(res)).toEqual(["ROCK", "DERBY"]);
  });

  it("filters by date range, inclusive of the whole dateTo day", async () => {
    const target = inDays(10);
    const res = await search(`?dateFrom=${dateOnly(target)}&dateTo=${dateOnly(target)}`);
    expect(codes(res)).toEqual(["TECH"]);
  });

  it("combines filters with AND logic", async () => {
    const res = await search("?venue=city&category=CONCERT");
    expect(codes(res)).toEqual(["ROCK"]);
  });

  it("returns an empty list, not an error, when nothing matches", async () => {
    const res = await search("?q=nothing-like-this");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ data: [], total: 0 });
  });

  it("treats regex characters in q as plain text", async () => {
    const res = await search("?q=" + encodeURIComponent("(rock"));
    expect(res.status).toBe(200);
    expect(codes(res)).toEqual([]);
  });

  it("paginates filtered results", async () => {
    const res = await search("?venue=city&page=2&pageSize=1");
    expect(codes(res)).toEqual(["DERBY"]);
    expect(res.body).toMatchObject({ page: 2, pageSize: 1, total: 2 });
  });

  it.each([
    ["dateFrom after dateTo", "?dateFrom=2030-02-01&dateTo=2030-01-01"],
    ["minPrice above maxPrice", "?minPrice=100&maxPrice=10"],
    ["unknown category", "?category=PARTY"],
    ["invalid date", "?dateFrom=not-a-date"],
    ["negative minPrice", "?minPrice=-1"],
    ["non-numeric maxPrice", "?maxPrice=abc"],
    ["pageSize above 50", "?pageSize=51"],
  ])("returns 400 VALIDATION_ERROR for %s", async (_label, query) => {
    const res = await search(query);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});