import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../auth/AuthContext";
import { getToken, saveSession } from "../lib/session";
import { Navbar } from "./Navbar";

const renderNavbar = (role: "USER" | "ADMIN" = "USER", path = "/") => {
  saveSession("tok", { id: "u1", name: "Asha Rao", email: "asha@example.com", role });
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Navbar />
      </MemoryRouter>
    </AuthProvider>
  );
};

describe("Navbar", () => {
  it("shows the logo and the main links for a normal user", () => {
    renderNavbar("USER");
    expect(screen.getByRole("link", { name: /ticketnest/i })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: /^events$/i })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: /^my bookings$/i })).toHaveAttribute("href", "/bookings");
  });

  it("hides the Admin link from normal users", () => {
    renderNavbar("USER");
    expect(screen.queryByRole("link", { name: /^admin$/i })).not.toBeInTheDocument();
  });

  it("shows the Admin link to admins", () => {
    renderNavbar("ADMIN");
    expect(screen.getByRole("link", { name: /^admin$/i })).toHaveAttribute("href", "/admin/events");
  });

  it("shows the logged-in user's name", () => {
    renderNavbar();
    expect(screen.getByText("Asha Rao")).toBeInTheDocument();
  });

  it("marks only the current page link with aria-current", () => {
    renderNavbar("USER", "/bookings");
    expect(screen.getByRole("link", { name: /^my bookings$/i })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: /^events$/i })).not.toHaveAttribute("aria-current");
  });

  it("marks Events as current on the home route", () => {
    renderNavbar("USER", "/");
    expect(screen.getByRole("link", { name: /^events$/i })).toHaveAttribute("aria-current", "page");
  });

  it("toggles the mobile menu with the hamburger button", async () => {
    renderNavbar();
    const toggle = screen.getByRole("button", { name: /toggle menu/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("logs out and clears the stored session", async () => {
    renderNavbar();
    await userEvent.click(screen.getByRole("button", { name: /log out/i }));
    expect(getToken()).toBeNull();
  });
});