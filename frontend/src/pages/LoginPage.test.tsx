import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { getToken, saveSession } from "../lib/session";
import { renderAuthPage } from "../test/renderAuthPage";
import { server } from "../test/server";

const BASE = "http://localhost:5000/api";
const user = { id: "u1", name: "Asha Rao", email: "asha@example.com", role: "USER" };

const fill = async (email: string, password: string) => {
  if (email) await userEvent.type(screen.getByLabelText(/email/i), email);
  if (password) await userEvent.type(screen.getByLabelText(/password/i), password);
};
const submit = () => userEvent.click(screen.getByRole("button", { name: /sign in/i }));

describe("LoginPage", () => {
  it("renders the heading, both fields and a link to register", () => {
    renderAuthPage();
    expect(screen.getByRole("heading", { name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /create an account/i })).toHaveAttribute("href", "/register");
  });

  it("shows inline errors for empty fields and sends no request", async () => {
    let called = false;
    server.use(http.post(`${BASE}/auth/login`, () => {
      called = true;
      return HttpResponse.json({ user, token: "t" });
    }));
    renderAuthPage();

    await submit();

    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(called).toBe(false);
  });

  it("rejects a badly formatted email", async () => {
    renderAuthPage();
    await fill("not-an-email", "Passw0rd123");
    await submit();
    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
  });

  it("logs in and goes to the events page by default", async () => {
    server.use(http.post(`${BASE}/auth/login`, () => HttpResponse.json({ user, token: "jwt-1" })));
    renderAuthPage();

    await fill("asha@example.com", "Passw0rd123");
    await submit();

    expect(await screen.findByText("Events home")).toBeInTheDocument();
    expect(getToken()).toBe("jwt-1");
  });

  it("returns the user to the page they originally wanted", async () => {
    server.use(http.post(`${BASE}/auth/login`, () => HttpResponse.json({ user, token: "jwt-1" })));
    renderAuthPage({ from: "/bookings" });

    await fill("asha@example.com", "Passw0rd123");
    await submit();

    expect(await screen.findByText("Bookings page")).toBeInTheDocument();
  });

  it("shows the server error under the form and stays on the page", async () => {
    server.use(
      http.post(`${BASE}/auth/login`, () =>
        HttpResponse.json(
          { error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password", details: [] } },
          { status: 401 }
        )
      )
    );
    renderAuthPage();

    await fill("asha@example.com", "WrongPass1");
    await submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
    expect(screen.getByRole("heading", { name: /welcome back/i })).toBeInTheDocument();
    expect(getToken()).toBeNull();
  });

  it("disables the button and shows progress while the request is running", async () => {
    server.use(
      http.post(`${BASE}/auth/login`, async () => {
        await delay(150);
        return HttpResponse.json({ user, token: "jwt-1" });
      })
    );
    renderAuthPage();

    await fill("asha@example.com", "Passw0rd123");
    await submit();

    expect(await screen.findByRole("button", { name: /signing in/i })).toBeDisabled();
    expect(await screen.findByText("Events home")).toBeInTheDocument();
  });

  it("sends an already logged-in user straight to the events page", () => {
    saveSession("tok", { ...user, role: "USER" });
    renderAuthPage();
    expect(screen.getByText("Events home")).toBeInTheDocument();
  });
});