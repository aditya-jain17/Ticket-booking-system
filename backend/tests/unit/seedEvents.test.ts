import { buildSampleEvents } from "../../src/seed/sampleEvents";
import { seedEvents } from "../../src/seed/seedEvents";
import type { EventRepository } from "../../src/repositories/EventRepository";

const makeRepo = (): jest.Mocked<EventRepository> =>
  ({ findByCode: jest.fn(), create: jest.fn() } as unknown as jest.Mocked<EventRepository>);

const now = new Date("2030-01-01T00:00:00.000Z");

describe("buildSampleEvents", () => {
  const events = buildSampleEvents(now);

  it("returns exactly 12 events", () => {
    expect(events).toHaveLength(12);
  });

  it("has 3 events in each of the 4 categories", () => {
    const counts = events.reduce<Record<string, number>>((acc, e) => {
      acc[e.category] = (acc[e.category] ?? 0) + 1;
      return acc;
    }, {});
    expect(counts).toEqual({ CONCERT: 3, CONFERENCE: 3, SPORTS: 3, THEATRE: 3 });
  });

  it("uses unique, valid, uppercase codes", () => {
    const codes = events.map((e) => e.code);
    expect(new Set(codes).size).toBe(12);
    codes.forEach((c) => expect(c).toMatch(/^[A-Z0-9-]{3,20}$/));
  });

  it("schedules every event in the future relative to `now`", () => {
    events.forEach((e) => expect(e.startsAt.getTime()).toBeGreaterThan(now.getTime()));
  });

  it("has whole-cent prices, non-negative integer seats and non-empty text", () => {
    events.forEach((e) => {
      expect(Number.isInteger(e.priceCents)).toBe(true);
      expect(e.priceCents).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(e.seatsAvailable)).toBe(true);
      expect(e.seatsAvailable).toBeGreaterThan(0);
      expect(e.name.length).toBeGreaterThanOrEqual(3);
      expect(e.venue.length).toBeGreaterThanOrEqual(2);
    });
  });
});

describe("seedEvents", () => {
  it("creates every event when none exist", async () => {
    const repo = makeRepo();
    repo.findByCode.mockResolvedValue(null);
    repo.create.mockImplementation(async (data) => ({ id: "x", ...data }));

    const result = await seedEvents(repo, now);

    expect(result).toEqual({ created: 12, skipped: 0 });
    expect(repo.create).toHaveBeenCalledTimes(12);
  });

  it("skips events whose code already exists", async () => {
    const repo = makeRepo();
    const [first] = buildSampleEvents(now);
    repo.findByCode.mockImplementation(async (code) =>
      code === first.code ? ({ id: "old" } as never) : null
    );
    repo.create.mockImplementation(async (data) => ({ id: "x", ...data }));

    const result = await seedEvents(repo, now);

    expect(result).toEqual({ created: 11, skipped: 1 });
    expect(repo.create).not.toHaveBeenCalledWith(expect.objectContaining({ code: first.code }));
  });

  it("creates nothing when everything already exists", async () => {
    const repo = makeRepo();
    repo.findByCode.mockResolvedValue({ id: "old" } as never);

    const result = await seedEvents(repo, now);

    expect(result).toEqual({ created: 0, skipped: 12 });
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("counts a duplicate-key race as skipped instead of crashing", async () => {
    const repo = makeRepo();
    repo.findByCode.mockResolvedValue(null);
    repo.create.mockRejectedValueOnce({ code: 11000 });
    repo.create.mockImplementation(async (data) => ({ id: "x", ...data }));

    const result = await seedEvents(repo, now);

    expect(result).toEqual({ created: 11, skipped: 1 });
  });

  it("rethrows unexpected errors", async () => {
    const repo = makeRepo();
    repo.findByCode.mockResolvedValue(null);
    repo.create.mockRejectedValue(new Error("db down"));

    await expect(seedEvents(repo, now)).rejects.toThrow("db down");
  });
});