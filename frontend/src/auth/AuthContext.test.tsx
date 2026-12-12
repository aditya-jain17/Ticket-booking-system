import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { useState } from "react";
import { api } from "../api/client";
import { getErrorMessage } from "../api/errors";
import { getToken, saveSession } from "../lib/session";
import { server } from "../test/server";
import { AuthProvider, useAuth } from "./AuthContext";

const BASE = "http://localhost:5000/api";
const user = { id: "u1", name: "Asha Rao", email: "asha@example.com", role: "USER" };

const Probe = () => {
  const { user: current, isAuthenticated, login, register, logout } = useAuth();
  const [error, setError] = useState("");
  const fail = (e: unknown) => setError(getErrorMessage(e));

  return (
    <div>
      <p data-testid="status">{isAuthenticated ? `in:${current?.email}:${current?.role}` : "out"}</p>
      <p role="alert">{error}</p>
      <button onClick={() => login("asha@example.com", "Passw0rd123").catch(fail)}>login</button>
      <button onClick={() => register("Asha Rao", "asha@example.com", "Passw0rd123").catch(fail)}>register</button>
      <button onClick={logout}>logout</button>
      <button onClick={() => api.get("/ping").catch(() => undefined)}>ping</button>
    </div>
  );
};

const renderProbe = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>
  );

describe("AuthProvider", () => {
  it("starts logged out", () => {
    renderProbe();
    expect(screen.getByTestId("status")).toHaveTextContent("out");
  });

  it("logs in, exposes the user and persists the token", async () => {
    server.use(http.post(`${BASE}/auth/login`, () => HttpResponse.json({ user, token: "jwt-1" })));
    renderProbe();

    await userEvent.click(screen.getByText("login"));

    expect(await screen.findByText("in:asha@example.com:USER")).toBeInTheDocument();
    expect(getToken()).toBe("jwt-1");
  });

  it("shows the server error and stays logged out on bad credentials", async () => {
    server.use(
      http.post(`${BASE}/auth/login`, () =>
        HttpResponse.json({ error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password", details: [] } }, { status: 401 })
      )
    );
    renderProbe();

    await userEvent.click(screen.getByText("login"));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
    expect(screen.getByTestId("status")).toHaveTextContent("out");
    expect(getToken()).toBeNull();
  });

  it("registers and logs the new user in", async () => {
    server.use(http.post(`${BASE}/auth/register`, () => HttpResponse.json({ user, token: "jwt-2" }, { status: 201 })));
    renderProbe();

    await userEvent.click(screen.getByText("register"));

    expect(await screen.findByText("in:asha@example.com:USER")).toBeInTheDocument();
    expect(getToken()).toBe("jwt-2");
  });

  it("logs out and clears the stored session", async () => {
    saveSession("jwt-3", { ...user, role: "USER" });
    renderProbe();
    expect(screen.getByTestId("status")).toHaveTextContent("in:asha@example.com:USER");

    await userEvent.click(screen.getByText("logout"));

    expect(screen.getByTestId("status")).toHaveTextContent("out");
    expect(getToken()).toBeNull();
  });

  it("restores the session from storage on first render", () => {
    saveSession("jwt-4", { ...user, role: "ADMIN" });
    renderProbe();
    expect(screen.getByTestId("status")).toHaveTextContent("in:asha@example.com:ADMIN");
  });

  it("logs out automatically when any API call returns 401", async () => {
    server.use(
      http.get(`${BASE}/ping`, () =>
        HttpResponse.json({ error: { code: "UNAUTHORIZED", message: "Authentication required", details: [] } }, { status: 401 })
      )
    );
    saveSession("expired", { ...user, role: "USER" });
    renderProbe();

    await userEvent.click(screen.getByText("ping"));

    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("out"));
    expect(getToken()).toBeNull();
  });
});