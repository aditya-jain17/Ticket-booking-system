import { http, HttpResponse } from "msw";
import { getToken, saveSession } from "../lib/session";
import { server } from "../test/server";
import { api, setUnauthorizedHandler } from "./client";
import { getErrorMessage } from "./errors";

const BASE = "http://localhost:5000/api";
const user = { id: "u1", name: "Asha Rao", email: "asha@example.com", role: "USER" as const };

afterEach(() => setUnauthorizedHandler(null));

describe("api client", () => {
  it("attaches the bearer token when logged in", async () => {
    let header: string | null = null;
    server.use(
      http.get(`${BASE}/ping`, ({ request }) => {
        header = request.headers.get("authorization");
        return HttpResponse.json({ ok: true });
      })
    );
    saveSession("abc.def", user);

    await api.get("/ping");

    expect(header).toBe("Bearer abc.def");
  });

  it("sends no Authorization header when logged out", async () => {
    let header: string | null = "unset";
    server.use(
      http.get(`${BASE}/ping`, ({ request }) => {
        header = request.headers.get("authorization");
        return HttpResponse.json({ ok: true });
      })
    );

    await api.get("/ping");

    expect(header).toBeNull();
  });

  it("on 401 clears the session and calls the unauthorized handler once", async () => {
    server.use(
      http.get(`${BASE}/ping`, () =>
        HttpResponse.json({ error: { code: "UNAUTHORIZED", message: "Authentication required", details: [] } }, { status: 401 })
      )
    );
    saveSession("expired", user);
    const handler = vi.fn();
    setUnauthorizedHandler(handler);

    await expect(api.get("/ping")).rejects.toBeDefined();

    expect(handler).toHaveBeenCalledTimes(1);
    expect(getToken()).toBeNull();
  });

  it("does not log out on 403", async () => {
    server.use(
      http.get(`${BASE}/ping`, () =>
        HttpResponse.json({ error: { code: "FORBIDDEN", message: "No permission", details: [] } }, { status: 403 })
      )
    );
    saveSession("tok", user);
    const handler = vi.fn();
    setUnauthorizedHandler(handler);

    await expect(api.get("/ping")).rejects.toBeDefined();

    expect(handler).not.toHaveBeenCalled();
    expect(getToken()).toBe("tok");
  });

  it("does not treat a wrong-password 401 from /auth/login as an expired session", async () => {
    server.use(
      http.post(`${BASE}/auth/login`, () =>
        HttpResponse.json({ error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password", details: [] } }, { status: 401 })
      )
    );
    const handler = vi.fn();
    setUnauthorizedHandler(handler);

    await expect(api.post("/auth/login", {})).rejects.toBeDefined();

    expect(handler).not.toHaveBeenCalled();
  });
});

describe("getErrorMessage", () => {
  it("returns the server's error message", async () => {
    server.use(
      http.post(`${BASE}/auth/register`, () =>
        HttpResponse.json({ error: { code: "EMAIL_EXISTS", message: "An account with this email already exists", details: [] } }, { status: 409 })
      )
    );

    const err = await api.post("/auth/register", {}).catch((e) => e);

    expect(getErrorMessage(err)).toBe("An account with this email already exists");
  });

  it("falls back to a friendly message on network errors", async () => {
    server.use(http.get(`${BASE}/ping`, () => HttpResponse.error()));

    const err = await api.get("/ping").catch((e) => e);

    expect(getErrorMessage(err)).toBe("Something went wrong. Please try again.");
  });

  it("falls back for non-axios errors", () => {
    expect(getErrorMessage(new Error("boom"))).toBe("Something went wrong. Please try again.");
    expect(getErrorMessage(undefined)).toBe("Something went wrong. Please try again.");
  });
});