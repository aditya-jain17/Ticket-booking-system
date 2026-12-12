import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { eventsPage, makeEvent } from "../test/factories";
import { renderWithProviders } from "../test/renderWithProviders";
import { server } from "../test/server";
import { AdminEventsPage } from "./AdminEventsPage";

const BASE = "http://localhost:5000/api";

const apiError = (code: string, message: string, status: number) =>
  HttpResponse.json(
    { error: { code, message, details: [] } },
    { status }
  );

const serve = (events = [makeEvent()]) =>
  server.use(
    http.get(`${BASE}/events`, () =>
      HttpResponse.json(eventsPage(events))
    )
  );

const renderAdmin = () =>
  renderWithProviders(<AdminEventsPage />, "/admin/events", "ADMIN");

describe("AdminEventsPage table", () => {
  it("shows the heading and one row per event", async () => {
    serve([
      makeEvent(),
      makeEvent({
        id: "e2",
        code: "TECH-1",
        name: "Tech Summit",
        venue: "Expo Centre",
        price: 120,
        seatsAvailable: 0,
      }),
    ]);

    renderAdmin();

    expect(
      screen.getByRole("heading", { name: /manage events/i })
    ).toBeInTheDocument();

    expect(await screen.findByText("Rock Night Live")).toBeInTheDocument();
    expect(screen.getByText("CON-001")).toBeInTheDocument();
    expect(screen.getByText("City Arena")).toBeInTheDocument();
    expect(screen.getByText("$49.99")).toBeInTheDocument();
    expect(screen.getByText("Tech Summit")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(3);
  });

  it("asks for up to 50 events per page", async () => {
    let size: string | null = null;

    server.use(
      http.get(`${BASE}/events`, ({ request }) => {
        size = new URL(request.url).searchParams.get("pageSize");
        return HttpResponse.json(eventsPage([makeEvent()]));
      })
    );

    renderAdmin();

    await screen.findByText("Rock Night Live");
    expect(size).toBe("50");
  });

  it("shows skeleton rows while loading", async () => {
    server.use(
      http.get(`${BASE}/events`, async () => {
        await delay(150);
        return HttpResponse.json(eventsPage([makeEvent()]));
      })
    );

    renderAdmin();

    expect(
      screen.getAllByTestId("admin-skeleton").length
    ).toBeGreaterThan(0);

    expect(await screen.findByText("Rock Night Live")).toBeInTheDocument();
  });

  it("shows an error with a working Retry button", async () => {
    server.use(
      http.get(`${BASE}/events`, () =>
        apiError("INTERNAL_ERROR", "Something went wrong", 500)
      )
    );

    renderAdmin();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /could not load events/i
    );

    serve();

    await userEvent.click(
      screen.getByRole("button", { name: /retry/i })
    );

    expect(await screen.findByText("Rock Night Live")).toBeInTheDocument();
  });

  it("shows an empty state", async () => {
    serve([]);
    renderAdmin();

    expect(
      await screen.findByText(/no upcoming events yet/i)
    ).toBeInTheDocument();
  });
});

describe("AdminEventsPage create", () => {
  const fillValid = async () => {
    await userEvent.type(
      screen.getByLabelText("Code"),
      "con-009"
    );

    await userEvent.type(
      screen.getByLabelText("Name"),
      "Jazz Night"
    );

    await userEvent.type(
      screen.getByLabelText("Venue"),
      "Blue Hall"
    );

    fireEvent.change(screen.getByLabelText("Category"), {
      target: { value: "THEATRE" },
    });

    fireEvent.change(screen.getByLabelText("Starts at"), {
      target: { value: "2030-05-01T19:30" },
    });

    await userEvent.type(
      screen.getByLabelText("Price"),
      "25.5"
    );

    await userEvent.type(
      screen.getByLabelText("Seats"),
      "120"
    );
  };

  const openCreate = async () => {
    serve();
    renderAdmin();

    await screen.findByText("Rock Night Live");

    await userEvent.click(
      screen.getByRole("button", { name: /new event/i })
    );

    return screen.getByRole("dialog", { name: /new event/i });
  };

  it("validates the form and sends nothing when it is empty", async () => {
    let called = false;

    server.use(
      http.post(`${BASE}/events`, () => {
        called = true;
        return HttpResponse.json({}, { status: 201 });
      })
    );

    const dialog = await openCreate();

    await userEvent.click(
      within(dialog).getByRole("button", { name: /create event/i })
    );

    expect(
      await screen.findByText(
        "Code must be 3-20 letters, numbers or hyphens"
      )
    ).toBeInTheDocument();

    expect(
      screen.getByText("Name must be at least 3 characters")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Venue must be at least 2 characters")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Choose a start date and time")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Price must be 0 or more, with at most 2 decimals")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Seats must be a whole number, 0 or more")
    ).toBeInTheDocument();

    expect(called).toBe(false);
  });

  it.each([
    [
      "price with 3 decimals",
      "Price",
      "10.123",
      "Price must be 0 or more, with at most 2 decimals",
    ],
    [
      "fractional seats",
      "Seats",
      "2.5",
      "Seats must be a whole number, 0 or more",
    ],
    [
      "negative seats",
      "Seats",
      "-1",
      "Seats must be a whole number, 0 or more",
    ],
  ])("rejects %s", async (_l, label, value, message) => {
    const dialog = await openCreate();

    await userEvent.type(screen.getByLabelText(label), value);

    await userEvent.click(
      within(dialog).getByRole("button", { name: /create event/i })
    );

    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it("rejects a start time in the past", async () => {
    const dialog = await openCreate();

    fireEvent.change(screen.getByLabelText("Starts at"), {
      target: { value: "2000-01-01T10:00" },
    });

    await userEvent.click(
      within(dialog).getByRole("button", { name: /create event/i })
    );

    expect(
      await screen.findByText("Start time must be in the future")
    ).toBeInTheDocument();
  });

  it("sends the event, shows a toast, closes and refreshes the list", async () => {
    let body: unknown;
    let listCalls = 0;

    server.use(
      http.get(`${BASE}/events`, () => {
        listCalls++;
        return HttpResponse.json(eventsPage([makeEvent()]));
      }),

      http.post(`${BASE}/events`, async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(
          { id: "e9" },
          { status: 201 }
        );
      })
    );

    renderAdmin();

    await screen.findByText("Rock Night Live");

    await userEvent.click(
      screen.getByRole("button", { name: /new event/i })
    );

    await fillValid();

    await userEvent.click(
      screen.getByRole("button", { name: /create event/i })
    );

    expect(
      await screen.findByText(/event created/i)
    ).toBeInTheDocument();

    expect(body).toEqual({
      code: "con-009",
      name: "Jazz Night",
      venue: "Blue Hall",
      category: "THEATRE",
      startsAt: new Date("2030-05-01T19:30").toISOString(),
      price: 25.5,
      seatsAvailable: 120,
    });

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );

    await waitFor(() =>
      expect(listCalls).toBeGreaterThanOrEqual(2)
    );
  });

  it("shows EVENT_CODE_EXISTS inside the dialog and keeps it open", async () => {
    server.use(
      http.get(`${BASE}/events`, () =>
        HttpResponse.json(eventsPage([makeEvent()]))
      ),

      http.post(`${BASE}/events`, () =>
        apiError(
          "EVENT_CODE_EXISTS",
          "An event with this code already exists",
          409
        )
      )
    );

    renderAdmin();

    await screen.findByText("Rock Night Live");

    await userEvent.click(
      screen.getByRole("button", { name: /new event/i })
    );

    await fillValid();

    await userEvent.click(
      screen.getByRole("button", { name: /create event/i })
    );

    expect(
      await within(screen.getByRole("dialog")).findByRole("alert")
    ).toHaveTextContent("An event with this code already exists");

    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("shows progress while saving", async () => {
    server.use(
      http.get(`${BASE}/events`, () =>
        HttpResponse.json(eventsPage([makeEvent()]))
      ),

      http.post(`${BASE}/events`, async () => {
        await delay(150);

        return HttpResponse.json(
          { id: "e9" },
          { status: 201 }
        );
      })
    );

    renderAdmin();

    await screen.findByText("Rock Night Live");

    await userEvent.click(
      screen.getByRole("button", { name: /new event/i })
    );

    await fillValid();

    await userEvent.click(
      screen.getByRole("button", { name: /create event/i })
    );

    expect(
      await screen.findByRole("button", { name: /saving…/i })
    ).toBeDisabled();

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
  });
});

describe("AdminEventsPage edit", () => {
  it("opens prefilled, without a seats field", async () => {
    serve();
    renderAdmin();

    await screen.findByText("Rock Night Live");

    await userEvent.click(
      screen.getByRole("button", { name: "Edit Rock Night Live" })
    );

    const dialog = screen.getByRole("dialog", {
      name: /edit event/i,
    });

    expect(within(dialog).getByLabelText("Code")).toHaveValue("CON-001");

    expect(within(dialog).getByLabelText("Name")).toHaveValue(
      "Rock Night Live"
    );

    expect(within(dialog).getByLabelText("Venue")).toHaveValue(
      "City Arena"
    );

    expect(within(dialog).getByLabelText("Price")).toHaveValue(49.99);

    expect(
      within(dialog).queryByLabelText("Seats")
    ).not.toBeInTheDocument();
  });

  it("sends a PUT with the edited values and never sends seats", async () => {
    let body: Record<string, unknown> = {};

    server.use(
      http.get(`${BASE}/events`, () =>
        HttpResponse.json(eventsPage([makeEvent()]))
      ),

      http.put(`${BASE}/events/e1`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;

        return HttpResponse.json({ id: "e1" });
      })
    );

    renderAdmin();

    await screen.findByText("Rock Night Live");

    await userEvent.click(
      screen.getByRole("button", { name: "Edit Rock Night Live" })
    );

    const name = screen.getByLabelText("Name");

    await userEvent.clear(name);
    await userEvent.type(name, "Rock Night Reloaded");

    await userEvent.click(
      screen.getByRole("button", { name: /save changes/i })
    );

    expect(
      await screen.findByText(/event updated/i)
    ).toBeInTheDocument();

    expect(body.name).toBe("Rock Night Reloaded");
    expect(body.code).toBe("CON-001");
    expect(body).not.toHaveProperty("seatsAvailable");

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
  });

  it("shows EVENT_CODE_EXISTS inside the dialog", async () => {
    server.use(
      http.get(`${BASE}/events`, () =>
        HttpResponse.json(eventsPage([makeEvent()]))
      ),

      http.put(`${BASE}/events/e1`, () =>
        apiError(
          "EVENT_CODE_EXISTS",
          "An event with this code already exists",
          409
        )
      )
    );

    renderAdmin();

    await screen.findByText("Rock Night Live");

    await userEvent.click(
      screen.getByRole("button", { name: "Edit Rock Night Live" })
    );

    await userEvent.click(
      screen.getByRole("button", { name: /save changes/i })
    );

    expect(
      await within(screen.getByRole("dialog")).findByRole("alert")
    ).toHaveTextContent(/already exists/i);
  });
});

describe("AdminEventsPage add seats", () => {
  const open = async () => {
    serve();
    renderAdmin();

    await screen.findByText("Rock Night Live");

    await userEvent.click(
      screen.getByRole("button", {
        name: "Add seats to Rock Night Live",
      })
    );

    return screen.getByRole("dialog", { name: /add seats/i });
  };

  it.each([
    ["0"],
    ["-5"],
    ["2.5"],
    ["100001"],
    [""],
  ])("rejects %j and sends nothing", async (value) => {
    let called = false;

    server.use(
      http.post(`${BASE}/events/e1/add-seats`, () => {
        called = true;
        return HttpResponse.json({});
      })
    );

    const dialog = await open();

    if (value) {
      fireEvent.change(
        within(dialog).getByLabelText("Seats to add"),
        {
          target: { value },
        }
      );
    }

    await userEvent.click(
      within(dialog).getByRole("button", {
        name: /^add seats$/i,
      })
    );

    expect(
      await screen.findByText("Enter a whole number from 1 to 100000")
    ).toBeInTheDocument();

    expect(called).toBe(false);
  });

  it("sends the seat count, shows a toast and closes", async () => {
    let body: unknown;

    server.use(
      http.get(`${BASE}/events`, () =>
        HttpResponse.json(eventsPage([makeEvent()]))
      ),

      http.post(`${BASE}/events/e1/add-seats`, async ({ request }) => {
        body = await request.json();

        return HttpResponse.json({
          id: "e1",
          seatsAvailable: 150,
        });
      })
    );

    renderAdmin();

    await screen.findByText("Rock Night Live");

    await userEvent.click(
      screen.getByRole("button", {
        name: "Add seats to Rock Night Live",
      })
    );

    await userEvent.type(
      screen.getByLabelText("Seats to add"),
      "50"
    );

    await userEvent.click(
      screen.getByRole("button", { name: /^add seats$/i })
    );

    expect(
      await screen.findByText(/added 50 seats/i)
    ).toBeInTheDocument();

    expect(body).toEqual({ seats: 50 });

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
  });
});

describe("AdminEventsPage delete", () => {
  it("asks for confirmation first and sends no request yet", async () => {
    let called = false;

    serve();

    server.use(
      http.delete(`${BASE}/events/e1`, () => {
        called = true;

        return new HttpResponse(null, { status: 204 });
      })
    );

    renderAdmin();

    await screen.findByText("Rock Night Live");

    await userEvent.click(
      screen.getByRole("button", { name: "Delete Rock Night Live" })
    );

    const dialog = screen.getByRole("dialog", {
      name: /delete event/i,
    });

    expect(
      within(dialog).getByText(
        /delete rock night live\? this cannot be undone\./i
      )
    ).toBeInTheDocument();

    expect(called).toBe(false);
  });

  it("'Keep event' closes the dialog without deleting", async () => {
    serve();
    renderAdmin();

    await screen.findByText("Rock Night Live");

    await userEvent.click(
      screen.getByRole("button", { name: "Delete Rock Night Live" })
    );

    await userEvent.click(
      screen.getByRole("button", { name: /keep event/i })
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("deletes, shows a toast, closes and refreshes the list", async () => {
    let deleted = false;

    server.use(
      http.get(`${BASE}/events`, () =>
        HttpResponse.json(
          eventsPage(deleted ? [] : [makeEvent()])
        )
      ),

      http.delete(`${BASE}/events/e1`, () => {
        deleted = true;

        return new HttpResponse(null, { status: 204 });
      })
    );

    renderAdmin();

    await screen.findByText("Rock Night Live");

    await userEvent.click(
      screen.getByRole("button", { name: "Delete Rock Night Live" })
    );

    await userEvent.click(
      screen.getByRole("button", { name: /yes, delete event/i })
    );

    expect(
      await screen.findByText(/event deleted/i)
    ).toBeInTheDocument();

    await waitFor(() =>
      expect(
        screen.queryByText("Rock Night Live")
      ).not.toBeInTheDocument()
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows EVENT_HAS_ACTIVE_BOOKINGS inside the dialog and keeps the event", async () => {
    server.use(
      http.get(`${BASE}/events`, () =>
        HttpResponse.json(eventsPage([makeEvent()]))
      ),

      http.delete(`${BASE}/events/e1`, () =>
        apiError(
          "EVENT_HAS_ACTIVE_BOOKINGS",
          "Cannot delete an event that has confirmed bookings",
          409
        )
      )
    );

    renderAdmin();

    await screen.findByText("Rock Night Live");

    await userEvent.click(
      screen.getByRole("button", { name: "Delete Rock Night Live" })
    );

    await userEvent.click(
      screen.getByRole("button", { name: /yes, delete event/i })
    );

    expect(
      await within(screen.getByRole("dialog")).findByRole("alert")
    ).toHaveTextContent(
      "Cannot delete an event that has confirmed bookings"
    );

    expect(screen.getByText("Rock Night Live")).toBeInTheDocument();
  });
});