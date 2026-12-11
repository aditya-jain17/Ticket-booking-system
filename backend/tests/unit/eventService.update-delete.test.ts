import { EventService } from "../../src/services/EventService";
import type { EventRecord, EventRepository } from "../../src/repositories/EventRepository";

const makeRepo = (): jest.Mocked<EventRepository> =>
  ({
    findById: jest.fn(),
    findByCode: jest.fn(),
    update: jest.fn(),
    deleteById: jest.fn(),
  } as unknown as jest.Mocked<EventRepository>);

const inDays = (days: number): Date => new Date(Date.now() + days * 86_400_000);

const existing: EventRecord = {
  id: "e1",
  code: "CON-001",
  name: "Rock Night",
  venue: "City Arena",
  category: "CONCERT",
  startsAt: inDays(7),
  priceCents: 4999,
  seatsAvailable: 100,
};

describe("EventService.update", () => {
  it("passes only the provided fields, uppercases code, converts price to cents", async () => {
    const repo = makeRepo();
    repo.findById.mockResolvedValue(existing);
    repo.findByCode.mockResolvedValue(null);
    repo.update.mockImplementation(async (_id, patch) => ({ ...existing, ...patch }));

    const result = await new EventService(repo).update("e1", { code: "new-1", price: 19.99 });

    expect(repo.update).toHaveBeenCalledWith("e1", { code: "NEW-1", priceCents: 1999 });
    expect(result.code).toBe("NEW-1");
    expect(result.price).toBe(19.99);
    expect(result).not.toHaveProperty("priceCents");
  });

  it("allows an event to keep its own code", async () => {
    const repo = makeRepo();
    repo.findById.mockResolvedValue(existing);
    repo.findByCode.mockResolvedValue(existing); // same id "e1"
    repo.update.mockImplementation(async (_id, patch) => ({ ...existing, ...patch }));

    await expect(
      new EventService(repo).update("e1", { code: "con-001", name: "Rock Night 2" })
    ).resolves.toMatchObject({ name: "Rock Night 2" });
  });

  it("rejects a code that belongs to another event with EVENT_CODE_EXISTS", async () => {
    const repo = makeRepo();
    repo.findById.mockResolvedValue(existing);
    repo.findByCode.mockResolvedValue({ ...existing, id: "e2" });

    await expect(new EventService(repo).update("e1", { code: "OTHER" })).rejects.toMatchObject({
      statusCode: 409,
      code: "EVENT_CODE_EXISTS",
    });
    expect(repo.update).not.toHaveBeenCalled();
  });

  it("returns EVENT_NOT_FOUND for an unknown id, before checking the code", async () => {
    const repo = makeRepo();
    repo.findById.mockResolvedValue(null);

    await expect(new EventService(repo).update("nope", { code: "TAKEN" })).rejects.toMatchObject({
      statusCode: 404,
      code: "EVENT_NOT_FOUND",
    });
    expect(repo.findByCode).not.toHaveBeenCalled();
  });

  it("rejects a start time in the past", async () => {
    const repo = makeRepo();
    repo.findById.mockResolvedValue(existing);

    await expect(
      new EventService(repo).update("e1", { startsAt: inDays(-1) })
    ).rejects.toMatchObject({ statusCode: 400, code: "VALIDATION_ERROR" });
    expect(repo.update).not.toHaveBeenCalled();
  });

  it("never forwards seatsAvailable to the repository", async () => {
    const repo = makeRepo();
    repo.findById.mockResolvedValue(existing);
    repo.update.mockImplementation(async (_id, patch) => ({ ...existing, ...patch }));

    await new EventService(repo).update("e1", { name: "Renamed", seatsAvailable: 9999 } as never);

    const patch = repo.update.mock.calls[0][1];
    expect(patch).toEqual({ name: "Renamed" });
    expect(patch).not.toHaveProperty("seatsAvailable");
  });

  it("maps a duplicate-key race on update to EVENT_CODE_EXISTS", async () => {
    const repo = makeRepo();
    repo.findById.mockResolvedValue(existing);
    repo.findByCode.mockResolvedValue(null);
    repo.update.mockRejectedValue({ code: 11000 });

    await expect(new EventService(repo).update("e1", { code: "RACE" })).rejects.toMatchObject({
      statusCode: 409,
      code: "EVENT_CODE_EXISTS",
    });
  });

  it("returns EVENT_NOT_FOUND if the event vanishes during the update", async () => {
    const repo = makeRepo();
    repo.findById.mockResolvedValue(existing);
    repo.update.mockResolvedValue(null);

    await expect(new EventService(repo).update("e1", { name: "Gone" })).rejects.toMatchObject({
      statusCode: 404,
      code: "EVENT_NOT_FOUND",
    });
  });
});

describe("EventService.delete", () => {
  it("deletes an existing event", async () => {
    const repo = makeRepo();
    repo.deleteById.mockResolvedValue(true);

    await expect(new EventService(repo).delete("e1")).resolves.toBeUndefined();
    expect(repo.deleteById).toHaveBeenCalledWith("e1");
  });

  it("returns EVENT_NOT_FOUND for an unknown id", async () => {
    const repo = makeRepo();
    repo.deleteById.mockResolvedValue(false);

    await expect(new EventService(repo).delete("nope")).rejects.toMatchObject({
      statusCode: 404,
      code: "EVENT_NOT_FOUND",
    });
  });
});