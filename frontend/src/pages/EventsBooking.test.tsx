import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { eventsPage, makeEvent } from "../test/factories";
import { renderWithProviders } from "../test/renderWithProviders";
import { server } from "../test/server";
import { EventsPage } from "./EventsPage";

const BASE = "http://localhost:5000/api";
const day = 86_400_000;

describe("Booking from the events page", () => {
  it("opens the modal for the clicked event only", async () => {
    server.use(
      http.get(`${BASE}/events`, () =>
        HttpResponse.json(eventsPage([makeEvent({ id: "e1", name: "Rock Night" }), makeEvent({ id: "e2", name: "Tech Summit", code: "T-1" })]))
      )
    );
    renderWithProviders(<EventsPage />);

    await userEvent.click(await screen.findByRole("button", { name: "Book Tech Summit" }));

    const dialog = screen.getByRole("dialog", { name: /book tickets/i });
    expect(within(dialog).getByText("Tech Summit")).toBeInTheDocument();
    expect(within(dialog).queryByText("Rock Night")).not.toBeInTheDocument();
  });

  it("does not open the modal for a sold-out or started event", async () => {
    server.use(
      http.get(`${BASE}/events`, () =>
        HttpResponse.json(
          eventsPage([
            makeEvent({ id: "e1", name: "Sold One", seatsAvailable: 0 }),
            makeEvent({ id: "e2", name: "Old One", code: "O-1", startsAt: new Date(Date.now() - day).toISOString() }),
          ])
        )
      )
    );
    renderWithProviders(<EventsPage />);

    await userEvent.click(await screen.findByRole("button", { name: "Book Sold One" }));
    await userEvent.click(screen.getByRole("button", { name: "Book Old One" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("after a successful booking closes the modal and refreshes the seat count", async () => {
    let seats = 5;
    server.use(
      http.get(`${BASE}/events`, () => HttpResponse.json(eventsPage([makeEvent({ id: "e1", seatsAvailable: seats })]))),
      http.post(`${BASE}/events/e1/book`, async ({ request }) => {
        const { tickets } = (await request.json()) as { tickets: number };
        seats -= tickets;
        return HttpResponse.json({ id: "b1", tickets }, { status: 201 });
      })
    );
    renderWithProviders(<EventsPage />);

    await userEvent.click(await screen.findByRole("button", { name: /^book/i }));
    await userEvent.click(screen.getByRole("button", { name: /increase tickets/i }));
    await userEvent.click(screen.getByRole("button", { name: /increase tickets/i }));
    await userEvent.click(screen.getByRole("button", { name: /confirm booking/i }));

    expect(await screen.findByText("Only 2 left")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("on a failed booking keeps the modal open, shows the error and refreshes the list", async () => {
    let seats = 5;
    server.use(
      http.get(`${BASE}/events`, () => HttpResponse.json(eventsPage([makeEvent({ id: "e1", seatsAvailable: seats })]))),
      http.post(`${BASE}/events/e1/book`, () => {
        seats = 1; // someone else took the seats
        return HttpResponse.json(
          { error: { code: "INSUFFICIENT_SEATS", message: "Not enough seats available", details: [] } },
          { status: 409 }
        );
      })
    );
    renderWithProviders(<EventsPage />);

    await userEvent.click(await screen.findByRole("button", { name: /^book/i }));
    await userEvent.click(screen.getByRole("button", { name: /confirm booking/i }));

    expect(await within(screen.getByRole("dialog")).findByRole("alert")).toHaveTextContent("Not enough seats available");
    expect(await screen.findByText("Only 1 left")).toBeInTheDocument();
  });
});