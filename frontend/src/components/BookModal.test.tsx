import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { makeEvent } from "../test/factories";
import { renderWithProviders } from "../test/renderWithProviders";
import { server } from "../test/server";
import { BookModal } from "./BookModal";

const BASE = "http://localhost:5000/api";

const event = makeEvent({
  id: "e1",
  name: "Rock Night Live",
  venue: "City Arena",
  price: 49.99,
  seatsAvailable: 5,
});

const open = (onClose = vi.fn()) => {
  renderWithProviders(
    <BookModal event={event} onClose={onClose} />
  );
  return onClose;
};

const confirmButton = () =>
  screen.getByRole("button", {
    name: /confirm booking|booking…/i,
  });

const qty = () =>
  screen.getByLabelText("Tickets") as HTMLInputElement;

describe("BookModal content", () => {
  it("renders an accessible dialog with event details and a total for 1 ticket", () => {
    open();

    const dialog = screen.getByRole("dialog", {
      name: /book tickets/i,
    });

    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByText("Rock Night Live")).toBeInTheDocument();
    expect(screen.getByText("City Arena")).toBeInTheDocument();
    expect(screen.getByText(/\$49\.99 per ticket/i)).toBeInTheDocument();
    expect(qty()).toHaveValue(1);
    expect(screen.getByTestId("total")).toHaveTextContent("$49.99");
  });

  it("updates quantity and live total with the stepper", async () => {
    open();

    await userEvent.click(
      screen.getByRole("button", { name: /increase tickets/i })
    );

    await userEvent.click(
      screen.getByRole("button", { name: /increase tickets/i })
    );

    expect(qty()).toHaveValue(3);
    expect(screen.getByTestId("total")).toHaveTextContent("$149.97");

    await userEvent.click(
      screen.getByRole("button", { name: /decrease tickets/i })
    );

    expect(qty()).toHaveValue(2);
    expect(screen.getByTestId("total")).toHaveTextContent("$99.98");
  });

  it("disables Decrease at 1 and Increase at the seats available", async () => {
    open();

    expect(
      screen.getByRole("button", { name: /decrease tickets/i })
    ).toBeDisabled();

    fireEvent.change(qty(), {
      target: { value: "5" },
    });

    expect(
      screen.getByRole("button", { name: /increase tickets/i })
    ).toBeDisabled();

    expect(confirmButton()).toBeEnabled();
  });
});

describe("BookModal validation", () => {
  it.each([
    ["zero", "0"],
    ["negative", "-1"],
    ["fractional", "2.5"],
    ["empty", ""],
    ["more than available", "6"],
  ])(
    "rejects %s, disables Confirm and sends nothing",
    async (_l, value) => {
      let called = false;

      server.use(
        http.post(`${BASE}/events/e1/book`, () => {
          called = true;
          return HttpResponse.json({}, { status: 201 });
        })
      );

      open();

      fireEvent.change(qty(), {
        target: { value },
      });

      expect(
        screen.getByText("Enter a whole number from 1 to 5")
      ).toBeInTheDocument();

      expect(confirmButton()).toBeDisabled();

      await userEvent.click(confirmButton());

      expect(called).toBe(false);
    }
  );
});

describe("BookModal booking", () => {
  it("sends the ticket count, shows a toast and closes on success", async () => {
    let body: unknown;

    server.use(
      http.post(`${BASE}/events/e1/book`, async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(
          {
            id: "b1",
            tickets: 3,
            totalPrice: 149.97,
            status: "CONFIRMED",
          },
          { status: 201 }
        );
      })
    );

    const onClose = open();

    fireEvent.change(qty(), {
      target: { value: "3" },
    });

    await userEvent.click(confirmButton());

    expect(
      await screen.findByText(/booked 3 tickets for rock night live/i)
    ).toBeInTheDocument();

    expect(body).toEqual({ tickets: 3 });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("uses the singular 'ticket' for one ticket", async () => {
    server.use(
      http.post(`${BASE}/events/e1/book`, () =>
        HttpResponse.json({ id: "b1" }, { status: 201 })
      )
    );

    open();

    await userEvent.click(confirmButton());

    expect(
      await screen.findByText(/booked 1 ticket for rock night live/i)
    ).toBeInTheDocument();
  });

  it("disables the button and shows progress while booking", async () => {
    server.use(
      http.post(`${BASE}/events/e1/book`, async () => {
        await delay(150);

        return HttpResponse.json(
          { id: "b1" },
          { status: 201 }
        );
      })
    );

    const onClose = open();

    await userEvent.click(confirmButton());

    expect(
      await screen.findByRole("button", { name: /booking…/i })
    ).toBeDisabled();

    await screen.findByText(/booked 1 ticket/i);

    await waitFor(() =>
      expect(onClose).toHaveBeenCalledTimes(1)
    );
  });

  it("shows the server error inside the dialog and stays open", async () => {
    server.use(
      http.post(`${BASE}/events/e1/book`, () =>
        HttpResponse.json(
          {
            error: {
              code: "INSUFFICIENT_SEATS",
              message: "Not enough seats available",
              details: [],
            },
          },
          { status: 409 }
        )
      )
    );

    const onClose = open();

    await userEvent.click(confirmButton());

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Not enough seats available");

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(confirmButton()).toBeEnabled();
  });
});

describe("BookModal closing", () => {
  it("closes with the Cancel button", async () => {
    const onClose = open();

    await userEvent.click(
      screen.getByRole("button", { name: /^cancel$/i })
    );

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes with the Escape key", async () => {
    const onClose = open();

    await userEvent.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});