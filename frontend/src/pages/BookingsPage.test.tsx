import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { makeBooking } from "../test/factories";
import { renderWithProviders } from "../test/renderWithProviders";
import { server } from "../test/server";
import { BookingsPage } from "./BookingsPage";

const BASE = "http://localhost:5000/api";

const serve = (body: unknown, status = 200) =>
  server.use(http.get(`${BASE}/bookings/me`, () => HttpResponse.json(body as object, { status })));

const cancelButton = (name = "Rock Night Live") =>
  screen.getByRole("button", { name: new RegExp(`cancel booking for ${name}`, "i") });

describe("BookingsPage list", () => {
  it("shows the heading and booking details", async () => {
    serve([makeBooking()]);
    renderWithProviders(<BookingsPage />, "/bookings");

    expect(screen.getByRole("heading", { name: /my bookings/i })).toBeInTheDocument();
    expect(await screen.findByText("Rock Night Live")).toBeInTheDocument();
    expect(screen.getByText("City Arena")).toBeInTheDocument();
    expect(screen.getByText("3 tickets")).toBeInTheDocument();
    expect(screen.getByText("$149.97")).toBeInTheDocument();
    expect(screen.getByText("CONFIRMED")).toBeInTheDocument();
  });

  it("uses the singular for one ticket", async () => {
    serve([makeBooking({ tickets: 1, totalPrice: 49.99 })]);
    renderWithProviders(<BookingsPage />, "/bookings");
    expect(await screen.findByText("1 ticket")).toBeInTheDocument();
  });

  it("keeps the order sent by the server (newest first)", async () => {
    serve([
      makeBooking({ id: "b2", event: { ...makeBooking().event, name: "Newest Event" } }),
      makeBooking({ id: "b1", event: { ...makeBooking().event, name: "Oldest Event" } }),
    ]);
    renderWithProviders(<BookingsPage />, "/bookings");

    const headings = await screen.findAllByRole("heading", { level: 2 });
    expect(headings.map((h) => h.textContent)).toEqual(["Newest Event", "Oldest Event"]);
  });

  it("shows skeletons while loading", async () => {
    server.use(
      http.get(`${BASE}/bookings/me`, async () => {
        await delay(150);
        return HttpResponse.json([makeBooking()]);
      })
    );
    renderWithProviders(<BookingsPage />, "/bookings");

    expect(screen.getAllByTestId("booking-skeleton").length).toBeGreaterThan(0);
    expect(await screen.findByText("Rock Night Live")).toBeInTheDocument();
    expect(screen.queryByTestId("booking-skeleton")).not.toBeInTheDocument();
  });

  it("shows an error with a working Retry button", async () => {
    serve({ error: { code: "INTERNAL_ERROR", message: "Something went wrong", details: [] } }, 500);
    renderWithProviders(<BookingsPage />, "/bookings");

    expect(await screen.findByRole("alert")).toHaveTextContent(/could not load your bookings/i);

    serve([makeBooking()]);
    await userEvent.click(screen.getByRole("button", { name: /retry/i }));
    expect(await screen.findByText("Rock Night Live")).toBeInTheDocument();
  });

  it("shows an empty state with a link to the events page", async () => {
    serve([]);
    renderWithProviders(<BookingsPage />, "/bookings");

    expect(await screen.findByText(/you have no bookings yet/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /browse events/i })).toHaveAttribute("href", "/");
  });
});

describe("BookingsPage cancel button visibility", () => {
  it("shows Cancel only on cancellable bookings", async () => {
    serve([
      makeBooking({ id: "b1", cancellable: true }),
      makeBooking({
        id: "b2",
        cancellable: false,
        status: "CANCELLED",
        cancelledAt: new Date().toISOString(),
        event: { ...makeBooking().event, name: "Cancelled Event" },
      }),
      makeBooking({
        id: "b3",
        cancellable: false,
        event: { ...makeBooking().event, name: "Started Event" },
      }),
    ]);
    renderWithProviders(<BookingsPage />, "/bookings");
    await screen.findByText("Rock Night Live");

    expect(screen.getAllByRole("button", { name: /cancel booking for/i })).toHaveLength(1);
    expect(cancelButton("Rock Night Live")).toBeInTheDocument();
    expect(screen.getByText("CANCELLED")).toBeInTheDocument();
  });
});

describe("BookingsPage cancelling", () => {
  it("asks for confirmation first and sends no request yet", async () => {
    let called = false;
    serve([makeBooking()]);
    server.use(
      http.post(`${BASE}/bookings/b1/cancel`, () => {
        called = true;
        return HttpResponse.json({});
      })
    );
    renderWithProviders(<BookingsPage />, "/bookings");
    await screen.findByText("Rock Night Live");

    await userEvent.click(cancelButton());

    const dialog = screen.getByRole("dialog", { name: /cancel booking/i });
    expect(within(dialog).getByText(/cancel 3 tickets for rock night live\? seats will be released\./i)).toBeInTheDocument();
    expect(called).toBe(false);
  });

  it("'Keep booking' closes the dialog without cancelling", async () => {
    let called = false;
    serve([makeBooking()]);
    server.use(
      http.post(`${BASE}/bookings/b1/cancel`, () => {
        called = true;
        return HttpResponse.json({});
      })
    );
    renderWithProviders(<BookingsPage />, "/bookings");
    await screen.findByText("Rock Night Live");

    await userEvent.click(cancelButton());
    await userEvent.click(screen.getByRole("button", { name: /keep booking/i }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(called).toBe(false);
  });

  it("Escape closes the dialog without cancelling", async () => {
    serve([makeBooking()]);
    renderWithProviders(<BookingsPage />, "/bookings");
    await screen.findByText("Rock Night Live");

    await userEvent.click(cancelButton());
    await userEvent.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("cancels, shows a toast, closes the dialog and refreshes the list", async () => {
    let cancelled = false;
    server.use(
      http.get(`${BASE}/bookings/me`, () =>
        HttpResponse.json([
          cancelled
            ? makeBooking({ status: "CANCELLED", cancellable: false, cancelledAt: new Date().toISOString() })
            : makeBooking(),
        ])
      ),
      http.post(`${BASE}/bookings/b1/cancel`, () => {
        cancelled = true;
        return HttpResponse.json({ id: "b1", status: "CANCELLED" });
      })
    );
    renderWithProviders(<BookingsPage />, "/bookings");
    await screen.findByText("CONFIRMED");

    await userEvent.click(cancelButton());
    await userEvent.click(screen.getByRole("button", { name: /yes, cancel booking/i }));

    expect(await screen.findByText(/booking cancelled/i)).toBeInTheDocument();
    expect(await screen.findByText("CANCELLED")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.queryByRole("button", { name: /cancel booking for/i })).not.toBeInTheDocument();
  });

  it("disables the button and shows progress while cancelling", async () => {
    serve([makeBooking()]);
    server.use(
      http.post(`${BASE}/bookings/b1/cancel`, async () => {
        await delay(150);
        return HttpResponse.json({ id: "b1", status: "CANCELLED" });
      })
    );
    renderWithProviders(<BookingsPage />, "/bookings");
    await screen.findByText("Rock Night Live");

    await userEvent.click(cancelButton());
    await userEvent.click(screen.getByRole("button", { name: /yes, cancel booking/i }));

    expect(await screen.findByRole("button", { name: /cancelling…/i })).toBeDisabled();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("shows a server error inside the dialog, stays open and refreshes the list", async () => {
    let listCalls = 0;
    server.use(
      http.get(`${BASE}/bookings/me`, () => {
        listCalls++;
        return HttpResponse.json([makeBooking()]);
      }),
      http.post(`${BASE}/bookings/b1/cancel`, () =>
        HttpResponse.json(
          { error: { code: "EVENT_ALREADY_STARTED", message: "This event has already started", details: [] } },
          { status: 409 }
        )
      )
    );
    renderWithProviders(<BookingsPage />, "/bookings");
    await screen.findByText("Rock Night Live");

    await userEvent.click(cancelButton());
    await userEvent.click(screen.getByRole("button", { name: /yes, cancel booking/i }));

    expect(await within(screen.getByRole("dialog")).findByRole("alert")).toHaveTextContent(
      "This event has already started"
    );
    await waitFor(() => expect(listCalls).toBeGreaterThanOrEqual(2));
  });
});