import { EventService } from "../../src/services/EventService";
import type { EventRepository } from "../../src/repositories/EventRepository";

const makeRepo = (): jest.Mocked<EventRepository> =>
  ({ search: jest.fn() } as unknown as jest.Mocked<EventRepository>);

describe("EventService.search", () => {
  it("converts price filters to cents and passes all filters to the repository", async () => {
    const repo = makeRepo();
    repo.search.mockResolvedValue({ items: [], total: 0 });
    const dateFrom = new Date("2030-01-01T00:00:00.000Z");
    const dateTo = new Date("2030-01-31T23:59:59.999Z");

    await new EventService(repo).search({
      q: "rock",
      venue: "arena",
      category: "CONCERT",
      dateFrom,
      dateTo,
      minPrice: 10,
      maxPrice: 50.5,
      page: 2,
      pageSize: 6,
    });

    expect(repo.search).toHaveBeenCalledWith(
      expect.objectContaining({
        now: expect.any(Date),
        q: "rock",
        venue: "arena",
        category: "CONCERT",
        dateFrom,
        dateTo,
        minPriceCents: 1000,
        maxPriceCents: 5050,
        page: 2,
        pageSize: 6,
      })
    );
  });

  it("leaves absent filters undefined", async () => {
    const repo = makeRepo();
    repo.search.mockResolvedValue({ items: [], total: 0 });

    await new EventService(repo).search({ page: 1, pageSize: 12 });

    const filter = repo.search.mock.calls[0][0];
    expect(filter.minPriceCents).toBeUndefined();
    expect(filter.maxPriceCents).toBeUndefined();
    expect(filter.q).toBeUndefined();
  });

  it("maps results to public events with price in currency units", async () => {
    const repo = makeRepo();
    repo.search.mockResolvedValue({
      items: [
        {
          id: "e1",
          code: "CON-001",
          name: "Rock Night",
          venue: "City Arena",
          category: "CONCERT",
          startsAt: new Date(),
          priceCents: 4999,
          seatsAvailable: 10,
        },
      ],
      total: 1,
    });

    const result = await new EventService(repo).search({ page: 1, pageSize: 12 });

    expect(result).toMatchObject({ page: 1, pageSize: 12, total: 1 });
    expect(result.data[0].price).toBe(49.99);
    expect(result.data[0]).not.toHaveProperty("priceCents");
  });
});