import { EventService } from "../../src/services/EventService";
import type { EventRepository } from "../../src/repositories/EventRepository";

const makeRepo = (): jest.Mocked<EventRepository> =>
  ({
    findByCode: jest.fn(),
    create: jest.fn(),
    findUpcoming: jest.fn(),
  } as unknown as jest.Mocked<EventRepository>);

const inDays = (days: number): Date => new Date(Date.now() + days * 86_400_000);

const input = {
  code: "con-001",
  name: "Rock Night",
  venue: "City Arena",
  category: "CONCERT" as const,
  startsAt: inDays(7),
  price: 49.99,
  seatsAvailable: 100,
};

describe("EventService.create", () => {
  it("uppercases the code and stores price in cents", async () => {
    const repo = makeRepo();
    repo.findByCode.mockResolvedValue(null);
    repo.create.mockImplementation(async (data) => ({ id: "e1", ...data }));

    const result = await new EventService(repo).create(input);

    const saved = repo.create.mock.calls[0][0];
    expect(saved.code).toBe("CON-001");
    expect(saved.priceCents).toBe(4999);
    expect(result.price).toBe(49.99);
    expect(result).not.toHaveProperty("priceCents");
  });

  it("checks for duplicates using the normalized code", async () => {
    const repo = makeRepo();
    repo.findByCode.mockResolvedValue(null);
    repo.create.mockImplementation(async (data) => ({ id: "e1", ...data }));

    await new EventService(repo).create(input);

    expect(repo.findByCode).toHaveBeenCalledWith("CON-001");
  });

  it("rejects a duplicate code with EVENT_CODE_EXISTS", async () => {
    const repo = makeRepo();
    repo.findByCode.mockResolvedValue({ id: "e0" } as never);

    await expect(new EventService(repo).create(input)).rejects.toMatchObject({
      statusCode: 409,
      code: "EVENT_CODE_EXISTS",
    });
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("rejects a start time in the past with VALIDATION_ERROR", async () => {
    const repo = makeRepo();
    repo.findByCode.mockResolvedValue(null);

    await expect(
      new EventService(repo).create({ ...input, startsAt: inDays(-1) })
    ).rejects.toMatchObject({ statusCode: 400, code: "VALIDATION_ERROR" });
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("rounds prices like 19.99 to exact cents", async () => {
    const repo = makeRepo();
    repo.findByCode.mockResolvedValue(null);
    repo.create.mockImplementation(async (data) => ({ id: "e1", ...data }));

    await new EventService(repo).create({ ...input, price: 19.99 });

    expect(repo.create.mock.calls[0][0].priceCents).toBe(1999);
  });
});

describe("EventService.list", () => {
  it("passes paging to the repository and maps cents to price", async () => {
    const repo = makeRepo();
    repo.findUpcoming.mockResolvedValue({
      items: [{ id: "e1", ...input, code: "CON-001", priceCents: 4999 }],
      total: 25,
    } as never);

    const result = await new EventService(repo).list({ page: 2, pageSize: 12 });

    expect(repo.findUpcoming).toHaveBeenCalledWith(
      expect.objectContaining({ now: expect.any(Date), page: 2, pageSize: 12 })
    );
    expect(result).toMatchObject({ page: 2, pageSize: 12, total: 25 });
    expect(result.data[0].price).toBe(49.99);
    expect(result.data[0]).not.toHaveProperty("priceCents");
  });

  it("maps a duplicate-key race on insert to EVENT_CODE_EXISTS", async () => {
  const repo = makeRepo();
  repo.findByCode.mockResolvedValue(null);
  repo.create.mockRejectedValue({ code: 11000 });

  await expect(new EventService(repo).create(input)).rejects.toMatchObject({
    statusCode: 409,
    code: "EVENT_CODE_EXISTS",
  });
});
});