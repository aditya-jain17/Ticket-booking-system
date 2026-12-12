import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { saveSession } from "../lib/session";
import { AuthProvider } from "./AuthContext";
import { AdminRoute, ProtectedRoute } from "./guards";

const LoginProbe = () => {
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "none";
  return <p>Login page from:{from}</p>;
};

const renderAt = (path: string) =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<LoginProbe />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<p>Events page</p>} />
            <Route path="/bookings" element={<p>Bookings page</p>} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/admin/events" element={<p>Admin page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );

const loginAs = (role: "USER" | "ADMIN") =>
  saveSession("tok", { id: "u1", name: "Asha Rao", email: "asha@example.com", role });

describe("ProtectedRoute", () => {
  it("redirects guests to /login and remembers where they were going", () => {
    renderAt("/bookings");
    expect(screen.getByText("Login page from:/bookings")).toBeInTheDocument();
  });

  it("keeps the query string in the remembered location", () => {
    renderAt("/?category=SPORTS");
    expect(screen.getByText("Login page from:/?category=SPORTS")).toBeInTheDocument();
  });

  it("renders the page for a logged-in user", () => {
    loginAs("USER");
    renderAt("/");
    expect(screen.getByText("Events page")).toBeInTheDocument();
  });
});

describe("AdminRoute", () => {
  it("redirects guests to /login", () => {
    renderAt("/admin/events");
    expect(screen.getByText("Login page from:/admin/events")).toBeInTheDocument();
  });

  it("shows a 403 page to a normal user, not the admin page", () => {
    loginAs("USER");
    renderAt("/admin/events");
    expect(screen.getByText("403")).toBeInTheDocument();
    expect(screen.getByText(/do not have permission/i)).toBeInTheDocument();
    expect(screen.queryByText("Admin page")).not.toBeInTheDocument();
  });

  it("renders the admin page for an admin", () => {
    loginAs("ADMIN");
    renderAt("/admin/events");
    expect(screen.getByText("Admin page")).toBeInTheDocument();
  });
});