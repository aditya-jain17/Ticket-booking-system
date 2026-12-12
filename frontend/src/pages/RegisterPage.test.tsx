import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { getToken } from "../lib/session";
import { renderAuthPage } from "../test/renderAuthPage";
import { server } from "../test/server";

const BASE = "http://localhost:5000/api";
const user = { id: "u1", name: "Asha Rao", email: "asha@example.com", role: "USER" };

const fill = async (name: string, email: string, password: string) => {
  if (name) await userEvent.type(screen.getByLabelText(/name/i), name);
  if (email) await userEvent.type(screen.getByLabelText(/email/i), email);
  if (password) await userEvent.type(screen.getByLabelText(/password/i), password);
};
const submit = () => userEvent.click(screen.getByRole("button", { name: /create account/i }));

describe("RegisterPage", () => {
  beforeEach(() => renderAuthPage({ path: "/register" }));

  it("renders name, email and password fields, a login link, and NO role field", () => {
    expect(screen.getByRole("heading", { name: /create your account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /sign in/i })).toHaveAttribute("href", "/login");
  });

  it("shows inline errors for empty fields and sends no request", async () => {
    let called = false;
    server.use(http.post(`${BASE}/auth/register`, () => {
      called = true;
      return HttpResponse.json({ user, token: "t" }, { status: 201 });
    }));

    await submit();

    expect(await screen.findByText("Name must be at least 2 characters")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid email address")).toBeInTheDocument();
    expect(screen.getByText("Password must be at least 8 characters")).toBeInTheDocument();
    expect(called).toBe(false);
  });

  it("requires a number in the password", async () => {
    await fill("Asha Rao", "asha@example.com", "OnlyLetters");
    await submit();
    expect(await screen.findByText("Password must contain a number")).toBeInTheDocument();
  });

  it("requires a letter in the password", async () => {
    await fill("Asha Rao", "asha@example.com", "12345678");
    await submit();
    expect(await screen.findByText("Password must contain a letter")).toBeInTheDocument();
  });

  it("registers, sends only name/email/password, and goes to the events page", async () => {
    let body: unknown;
    server.use(
      http.post(`${BASE}/auth/register`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ user, token: "jwt-2" }, { status: 201 });
      })
    );

    await fill("Asha Rao", "asha@example.com", "Passw0rd123");
    await submit();

    expect(await screen.findByText("Events home")).toBeInTheDocument();
    expect(body).toEqual({ name: "Asha Rao", email: "asha@example.com", password: "Passw0rd123" });
    expect(getToken()).toBe("jwt-2");
  });

  it("shows EMAIL_EXISTS from the server under the form", async () => {
    server.use(
      http.post(`${BASE}/auth/register`, () =>
        HttpResponse.json(
          { error: { code: "EMAIL_EXISTS", message: "An account with this email already exists", details: [] } },
          { status: 409 }
        )
      )
    );

    await fill("Asha Rao", "asha@example.com", "Passw0rd123");
    await submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("An account with this email already exists");
    expect(getToken()).toBeNull();
  });

  it("disables the button and shows progress while the request is running", async () => {
    server.use(
      http.post(`${BASE}/auth/register`, async () => {
        await delay(150);
        return HttpResponse.json({ user, token: "jwt-2" }, { status: 201 });
      })
    );

    await fill("Asha Rao", "asha@example.com", "Passw0rd123");
    await submit();

    expect(await screen.findByRole("button", { name: /creating account/i })).toBeDisabled();
    expect(await screen.findByText("Events home")).toBeInTheDocument();
  });
});