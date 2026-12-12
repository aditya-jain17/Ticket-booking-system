import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { eventsPage, makeEvent } from "../test/factories";
import { renderWithProviders } from "../test/renderWithProviders";
import { server } from "../test/server";
import { EventsPage } from "./EventsPage";

const BASE = "http://localhost:5000/api";
const day = 86_400_000;

const serve = (body: unknown, status = 200) =>
  server.use(http.get(`${BASE}/events`, () => HttpResponse.json(body as object, { status })));

describe("EventsPage", () => {
  it("shows the heading and a card for each event", async () => {
    serve(eventsPage([makeEvent({ id: "e1", name: "Rock Night Live" }), makeEvent({ id: "e2", name: "Tech Summit", code: "TECH-1" })]));
    renderWithProviders(<EventsPage />);

    expect(screen.getByRole("heading", { name: /upcoming events/i })).toBeInTheDocument();
    expect(await screen.findByText("Rock Night Live")).toBeInTheDocument();
    expect(screen.getByText("Tech Summit")).toBeInTheDocument();
  });

  it("shows venue, code and price in currency units", async () => {
    serve(eventsPage([makeEvent({ venue: "City Arena", code: "CON-001", price: 49.99 })]));
    renderWithProviders(<EventsPage />);

    expect(await screen.findByText("City Arena")).toBeInTheDocument();
    expect(screen.getByText("CON-001")).toBeInTheDocument();
    expect(screen.getByText("$49.99")).toBeInTheDocument();
  });

  it("shows skeleton cards while loading", async () => {
    server.use(
      http.get(`${BASE}/events`, async () => {
        await delay(150);
        return HttpResponse.json(eventsPage([makeEvent()]));
      })
    );
    renderWithProviders(<EventsPage />);

    expect(screen.getAllByTestId("event-skeleton")).toHaveLength(6);
    expect(await screen.findByText("Rock Night Live")).toBeInTheDocument();
    expect(screen.queryByTestId("event-skeleton")).not.toBeInTheDocument();
  });

  it("shows an error with a working Retry button", async () => {
    serve({ error: { code: "INTERNAL_ERROR", message: "Something went wrong", details: [] } }, 500);
    renderWithProviders(<EventsPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(/could not load events/i);

    serve(eventsPage([makeEvent()]));
    await userEvent.click(screen.getByRole("button", { name: /retry/i }));

    expect(await screen.findByText("Rock Night Live")).toBeInTheDocument();
  });

  it("shows the empty state when there are no events", async () => {
    serve(eventsPage([]));
    renderWithProviders(<EventsPage />);
    expect(await screen.findByText(/no events match your filters/i)).toBeInTheDocument();
  });

  it("shows an amber 'Only N left' badge when 10 or fewer seats remain", async () => {
    serve(eventsPage([makeEvent({ seatsAvailable: 4 })]));
    renderWithProviders(<EventsPage />);
    expect(await screen.findByText("Only 4 left")).toBeInTheDocument();
  });

  it("shows no low-stock badge when plenty of seats remain", async () => {
    serve(eventsPage([makeEvent({ seatsAvailable: 11 })]));
    renderWithProviders(<EventsPage />);
    await screen.findByText("Rock Night Live");
    expect(screen.queryByText(/only \d+ left/i)).not.toBeInTheDocument();
  });

  it("enables Book for a bookable event", async () => {
    serve(eventsPage([makeEvent()]));
    renderWithProviders(<EventsPage />);
    expect(await screen.findByRole("button", { name: /^book/i })).toBeEnabled();
  });

  it("disables Book and labels the card 'Sold out' when no seats remain", async () => {
    serve(eventsPage([makeEvent({ seatsAvailable: 0 })]));
    renderWithProviders(<EventsPage />);

    expect(await screen.findByText("Sold out")).toBeInTheDocument();
    const button = screen.getByRole("button", { name: /^book/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("title", "Sold out");
  });

  it("disables Book with 'Event started' when the start time has passed", async () => {
    serve(eventsPage([makeEvent({ startsAt: new Date(Date.now() - day).toISOString() })]));
    renderWithProviders(<EventsPage />);

    const button = await screen.findByRole("button", { name: /^book/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("title", "Event started");
  });
});

describe("EventsPage pagination", () => {
  it("shows 'Page 1 of 3' and disables Previous on the first page", async () => {
    serve(eventsPage([makeEvent()], 1, 12, 30));
    renderWithProviders(<EventsPage />);

    expect(await screen.findByText("Page 1 of 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /next/i })).toBeEnabled();
  });

  it("hides pagination when everything fits on one page", async () => {
    serve(eventsPage([makeEvent()], 1, 12, 5));
    renderWithProviders(<EventsPage />);
    await screen.findByText("Rock Night Live");
    expect(screen.queryByText(/page \d+ of/i)).not.toBeInTheDocument();
  });

  it("requests the next page when Next is clicked", async () => {
    const pages: string[] = [];
    server.use(
      http.get(`${BASE}/events`, ({ request }) => {
        const page = new URL(request.url).searchParams.get("page") ?? "1";
        pages.push(page);
        return HttpResponse.json(eventsPage([makeEvent({ name: `Event on page ${page}` })], Number(page), 12, 30));
      })
    );
    renderWithProviders(<EventsPage />);

    await screen.findByText("Event on page 1");
    await userEvent.click(screen.getByRole("button", { name: /next/i }));

    expect(await screen.findByText("Event on page 2")).toBeInTheDocument();
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
    expect(pages).toContain("2");
  });

  it("opens directly on the page given in the URL and disables Next on the last page", async () => {
    server.use(
      http.get(`${BASE}/events`, ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get("page") ?? "1");
        return HttpResponse.json(eventsPage([makeEvent()], page, 12, 30));
      })
    );
    renderWithProviders(<EventsPage />, "/?page=3");

    expect(await screen.findByText("Page 3 of 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
  });
});