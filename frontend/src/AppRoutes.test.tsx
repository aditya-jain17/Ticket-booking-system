import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AppRoutes } from "./AppRoutes";
import { AuthProvider } from "./auth/AuthContext";
import { saveSession } from "./lib/session";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { server } from "./test/server";

const loginAs = (role: "USER" | "ADMIN") =>
  saveSession("tok", {
    id: "u1",
    name: "Asha Rao",
    email: "asha@example.com",
    role,
  });

const renderAt = (path: string) => {
  server.use(
    http.get("http://localhost:5000/api/events", () =>
      HttpResponse.json({
        data: [],
        page: 1,
        pageSize: 12,
        total: 0,
      })
    ),

    http.get("http://localhost:5000/api/bookings/me", () =>
      HttpResponse.json([])
    )
  );

  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};

describe("AppRoutes", () => {
  it("sends a guest from / to the login page", () => {
    renderAt("/");

    expect(
      screen.getByRole("heading", { name: /welcome back/i })
    ).toBeInTheDocument();
  });

  it("shows the register page to guests", () => {
    renderAt("/register");

    expect(
      screen.getByRole("heading", { name: /create your account/i })
    ).toBeInTheDocument();
  });

  it("does not render the navbar on auth pages", () => {
    renderAt("/login");

    expect(
      screen.queryByRole("navigation")
    ).not.toBeInTheDocument();
  });

  it("shows the events page with the navbar to a logged-in user", () => {
    loginAs("USER");
    renderAt("/");

    expect(screen.getByRole("navigation")).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: /upcoming events/i })
    ).toBeInTheDocument();
  });

  it("shows the bookings page to a logged-in user", () => {
    loginAs("USER");
    renderAt("/bookings");

    expect(
      screen.getByRole("heading", { name: /my bookings/i })
    ).toBeInTheDocument();
  });

  it("redirects a logged-in user away from /login", () => {
    loginAs("USER");
    renderAt("/login");

    expect(
      screen.getByRole("heading", { name: /upcoming events/i })
    ).toBeInTheDocument();
  });

  it("shows a 403 page to a normal user on the admin route", () => {
    loginAs("USER");
    renderAt("/admin/events");

    expect(screen.getByText("403")).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", { name: /manage events/i })
    ).not.toBeInTheDocument();
  });

  it("shows the admin page to an admin", () => {
    loginAs("ADMIN");
    renderAt("/admin/events");

    expect(
      screen.getByRole("heading", { name: /manage events/i })
    ).toBeInTheDocument();
  });

  it("shows a 404 page for unknown routes, with a way back", () => {
    loginAs("USER");
    renderAt("/does-not-exist");

    expect(screen.getByText("404")).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: /back to events/i })
    ).toHaveAttribute("href", "/");
  });

  it("shows the 404 page to guests too (it is public)", () => {
    renderAt("/does-not-exist");

    expect(screen.getByText("404")).toBeInTheDocument();
  });

  it("logging out returns the user to the login page", async () => {
    loginAs("USER");
    renderAt("/");

    await userEvent.click(
      screen.getByRole("button", { name: /log out/i })
    );

    expect(
      await screen.findByRole("heading", { name: /welcome back/i })
    ).toBeInTheDocument();
  });
});