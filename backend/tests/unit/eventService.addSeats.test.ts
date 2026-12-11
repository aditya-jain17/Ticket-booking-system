import { EventService } from "../../src/services/EventService";
import type { EventRecord, EventRepository } from "../../src/repositories/EventRepository";

const makeRepo = (): jest.Mocked<EventRepository> =>
  ({ incrementSeats: jest.fn() } as unknown as jest.Mocked<EventRepository>);

const event: EventRecord = {
  id: "e1",
  code: "CON-001",
  name: "Rock Night",
  venue: "City Arena",
  category: "CONCERT",
  startsAt: new Date(Date.now() + 86_400_000),
  priceCents: 4999,
  seatsAvailable: 150,
};

describe("EventService.addSeats", () => {
  it("increments seats and returns the public event", async () => {
    const repo = makeRepo();
    repo.incrementSeats.mockResolvedValue(event);

    const result = await new EventService(repo).addSeats("e1", 50);

    expect(repo.incrementSeats).toHaveBeenCalledWith("e1", 50);
    expect(result.seatsAvailable).toBe(150);
    expect(result).not.toHaveProperty("priceCents");
  });

  it.each([
    ["zero", 0],
    ["negative", -5],
    ["fractional", 2.5],
    ["numeric string", "50"],
    ["null", null],
    ["above 100000", 100001],
  ])("rejects %s with INVALID_SEAT_COUNT", async (_l, seats) => {
    const repo = makeRepo();

    await expect(new EventService(repo).addSeats("e1", seats)).rejects.toMatchObject({
      statusCode: 400,
      code: "INVALID_SEAT_COUNT",
    });
    expect(repo.incrementSeats).not.toHaveBeenCalled();
  });

  it("returns EVENT_NOT_FOUND when the event does not exist", async () => {
    const repo = makeRepo();
    repo.incrementSeats.mockResolvedValue(null);

    await expect(new EventService(repo).addSeats("nope", 10)).rejects.toMatchObject({
      statusCode: 404,
      code: "EVENT_NOT_FOUND",
    });
  });
});