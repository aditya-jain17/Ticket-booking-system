import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { eventsPage, makeEvent } from "../test/factories";
import { renderWithProviders } from "../test/renderWithProviders";
import { server } from "../test/server";
import { EventsPage } from "./EventsPage";

const BASE = "http://localhost:5000/api";

/** Records every request to /events and /events/search, and answers both. */
const recordRequests = (total = 1) => {
  const plain: URLSearchParams[] = [];
  const search: URLSearchParams[] = [];
  server.use(
    http.get(`${BASE}/events`, ({ request }) => {
      plain.push(new URL(request.url).searchParams);
      return HttpResponse.json(eventsPage([makeEvent({ name: "Plain list event" })], 1, 12, total));
    }),
    http.get(`${BASE}/events/search`, ({ request }) => {
      search.push(new URL(request.url).searchParams);
      return HttpResponse.json(eventsPage([makeEvent({ name: "Search result event" })], 1, 12, total));
    })
  );
  return { plain, search, lastSearch: () => search[search.length - 1] };
};

describe("EventsPage filter controls", () => {
  it("renders every filter control", async () => {
    recordRequests();
    renderWithProviders(<EventsPage />);
    await screen.findByText("Plain list event");

    expect(screen.getByLabelText("Search events")).toBeInTheDocument();
    expect(screen.getByLabelText("Venue")).toBeInTheDocument();
    expect(screen.getByLabelText("From date")).toBeInTheDocument();
    expect(screen.getByLabelText("To date")).toBeInTheDocument();
    expect(screen.getByLabelText("Min price")).toBeInTheDocument();
    expect(screen.getByLabelText("Max price")).toBeInTheDocument();
    for (const name of ["All", "Concert", "Conference", "Sports", "Theatre"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("starts with 'All' selected and no Clear filters button", async () => {
    recordRequests();
    renderWithProviders(<EventsPage />);
    await screen.findByText("Plain list event");

    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: /clear filters/i })).not.toBeInTheDocument();
  });

  it("uses GET /events and never /events/search when no filter is active", async () => {
    const rec = recordRequests();
    renderWithProviders(<EventsPage />);
    await screen.findByText("Plain list event");

    expect(rec.plain).toHaveLength(1);
    expect(rec.search).toHaveLength(0);
  });
});

describe("EventsPage searching", () => {
  it("waits for the debounce, then sends ONE search request for fast typing", async () => {
    const rec = recordRequests();
    renderWithProviders(<EventsPage />);
    await screen.findByText("Plain list event");

    await userEvent.type(screen.getByLabelText("Search events"), "rock");
    expect(rec.search).toHaveLength(0);

    await waitFor(() => expect(rec.search).toHaveLength(1));
    expect(rec.lastSearch().get("q")).toBe("rock");
    expect(await screen.findByText("Search result event")).toBeInTheDocument();
  });

  it("filters by venue", async () => {
    const rec = recordRequests();
    renderWithProviders(<EventsPage />);
    await screen.findByText("Plain list event");

    await userEvent.type(screen.getByLabelText("Venue"), "arena");

    await waitFor(() => expect(rec.search).toHaveLength(1));
    expect(rec.lastSearch().get("venue")).toBe("arena");
  });

  it("filters by category immediately when a chip is clicked", async () => {
    const rec = recordRequests();
    renderWithProviders(<EventsPage />);
    await screen.findByText("Plain list event");

    await userEvent.click(screen.getByRole("button", { name: "Sports" }));

    expect(screen.getByRole("button", { name: "Sports" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "false");
    await waitFor(() => expect(rec.search).toHaveLength(1));
    expect(rec.lastSearch().get("category")).toBe("SPORTS");
  });

  it("goes back to GET /events when 'All' is chosen again", async () => {
    const rec = recordRequests();
    renderWithProviders(<EventsPage />);
    await screen.findByText("Plain list event");

    await userEvent.click(screen.getByRole("button", { name: "Theatre" }));
    await screen.findByText("Search result event");
    await userEvent.click(screen.getByRole("button", { name: "All" }));

    expect(await screen.findByText("Plain list event")).toBeInTheDocument();
    expect(rec.plain.length).toBeGreaterThanOrEqual(2);
  });

  it("sends the date range", async () => {
    const rec = recordRequests();
    renderWithProviders(<EventsPage />);
    await screen.findByText("Plain list event");

    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2030-01-01" } });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2030-01-31" } });

    await waitFor(() => {
      expect(rec.lastSearch()?.get("dateFrom")).toBe("2030-01-01");
      expect(rec.lastSearch()?.get("dateTo")).toBe("2030-01-31");
    });
  });

  it("sends the price range", async () => {
    const rec = recordRequests();
    renderWithProviders(<EventsPage />);
    await screen.findByText("Plain list event");

    await userEvent.type(screen.getByLabelText("Min price"), "10");
    await userEvent.type(screen.getByLabelText("Max price"), "50");

    await waitFor(() => {
      expect(rec.lastSearch()?.get("minPrice")).toBe("10");
      expect(rec.lastSearch()?.get("maxPrice")).toBe("50");
    });
  });

  it("combines several filters in one request", async () => {
    const rec = recordRequests();
    renderWithProviders(<EventsPage />);
    await screen.findByText("Plain list event");

    await userEvent.click(screen.getByRole("button", { name: "Concert" }));
    await userEvent.type(screen.getByLabelText("Venue"), "city");

    await waitFor(() => {
      expect(rec.lastSearch()?.get("category")).toBe("CONCERT");
      expect(rec.lastSearch()?.get("venue")).toBe("city");
    });
  });

  it("does not send empty filters", async () => {
    const rec = recordRequests();
    renderWithProviders(<EventsPage />);
    await screen.findByText("Plain list event");

    await userEvent.click(screen.getByRole("button", { name: "Sports" }));
    await waitFor(() => expect(rec.search).toHaveLength(1));

    const params = rec.lastSearch();
    expect(params.has("q")).toBe(false);
    expect(params.has("venue")).toBe(false);
    expect(params.has("minPrice")).toBe(false);
    expect(params.has("dateFrom")).toBe(false);
  });
});

describe("EventsPage filters and the URL", () => {
  it("prefills the controls from the URL and searches with them", async () => {
    const rec = recordRequests();
    renderWithProviders(
      <EventsPage />,
      "/?q=rock&category=SPORTS&venue=arena&minPrice=5&maxPrice=80&dateFrom=2030-01-01&dateTo=2030-02-01"
    );

    expect(await screen.findByText("Search result event")).toBeInTheDocument();
    expect(screen.getByLabelText("Search events")).toHaveValue("rock");
    expect(screen.getByLabelText("Venue")).toHaveValue("arena");
    expect(screen.getByLabelText("Min price")).toHaveValue(5);
    expect(screen.getByLabelText("Max price")).toHaveValue(80);
    expect(screen.getByLabelText("From date")).toHaveValue("2030-01-01");
    expect(screen.getByLabelText("To date")).toHaveValue("2030-02-01");
    expect(screen.getByRole("button", { name: "Sports" })).toHaveAttribute("aria-pressed", "true");
    expect(rec.plain).toHaveLength(0);
    expect(rec.lastSearch().get("q")).toBe("rock");
  });

  it("ignores an unknown category in the URL", async () => {
    const rec = recordRequests();
    renderWithProviders(<EventsPage />, "/?category=PARTY");

    expect(await screen.findByText("Plain list event")).toBeInTheDocument();
    expect(rec.search).toHaveLength(0);
  });

  it("resets to page 1 when a filter changes", async () => {
    const rec = recordRequests(30);
    renderWithProviders(<EventsPage />, "/?page=2");
    await screen.findByText("Plain list event");

    await userEvent.click(screen.getByRole("button", { name: "Concert" }));

    await waitFor(() => expect(rec.search).toHaveLength(1));
    const page = rec.lastSearch().get("page");
    expect(page === null || page === "1").toBe(true);
  });

  it("keeps the filters when paginating", async () => {
    const rec = recordRequests(30);
    renderWithProviders(<EventsPage />, "/?q=rock");
    await screen.findByText("Search result event");

    await userEvent.click(screen.getByRole("button", { name: /next/i }));

    await waitFor(() => expect(rec.lastSearch().get("page")).toBe("2"));
    expect(rec.lastSearch().get("q")).toBe("rock");
  });
});

describe("EventsPage Clear filters", () => {
  it("appears when a filter is active and resets everything", async () => {
    const rec = recordRequests();
    renderWithProviders(<EventsPage />, "/?q=rock&category=SPORTS");
    await screen.findByText("Search result event");

    await userEvent.click(screen.getAllByRole("button", { name: /clear filters/i })[0]);

    expect(await screen.findByText("Plain list event")).toBeInTheDocument();
    expect(screen.getByLabelText("Search events")).toHaveValue("");
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: /clear filters/i })).not.toBeInTheDocument();
    expect(rec.plain.length).toBeGreaterThanOrEqual(1);
  });

  it("is also offered in the empty state", async () => {
    server.use(
      http.get(`${BASE}/events/search`, () => HttpResponse.json(eventsPage([]))),
      http.get(`${BASE}/events`, () => HttpResponse.json(eventsPage([makeEvent({ name: "Plain list event" })])))
    );
    renderWithProviders(<EventsPage />, "/?q=nothing");

    expect(await screen.findByText(/no events match your filters/i)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /clear filters/i }).length).toBeGreaterThanOrEqual(1);
  });
});

describe("EventsPage filter validation", () => {
  it("shows an inline error and sends no search when min price is above max price", async () => {
    const rec = recordRequests();
    renderWithProviders(<EventsPage />);
    await screen.findByText("Plain list event");

    await userEvent.type(screen.getByLabelText("Min price"), "100");
    await userEvent.type(screen.getByLabelText("Max price"), "10");

    expect(await screen.findByText("Min price must not be above max price")).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 600));
    expect(rec.search.some((p) => p.get("minPrice") === "100" && p.get("maxPrice") === "10")).toBe(false);
  });

  it("shows an inline error and sends no search when From date is after To date", async () => {
    const rec = recordRequests();
    renderWithProviders(<EventsPage />);
    await screen.findByText("Plain list event");

    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2030-02-01" } });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2030-01-01" } });

    expect(await screen.findByText("From date must not be after To date")).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 600));
    expect(rec.search.some((p) => p.get("dateFrom") === "2030-02-01" && p.get("dateTo") === "2030-01-01")).toBe(false);
  });
});