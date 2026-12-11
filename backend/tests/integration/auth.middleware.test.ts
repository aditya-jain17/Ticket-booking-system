import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";
import { authenticate, requireRole } from "../../src/middleware/auth";
import { errorHandler } from "../../src/middleware/errorHandler";

const SECRET = "test-secret";

const buildApp = () => {
  const app = express();
  app.get("/protected", authenticate, (req, res) => {
    res.json({ user: (req as unknown as { user: unknown }).user });
  });
  app.get("/admin-only", authenticate, requireRole("ADMIN"), (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return app;
};

const tokenFor = (role: "USER" | "ADMIN") =>
  jwt.sign({ sub: "u1", role }, SECRET, { expiresIn: "1h" });

describe("auth middleware over HTTP", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = SECRET;
  });

  it("returns 401 in the standard error shape without a token", async () => {
    const res = await request(buildApp()).get("/protected");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns 200 with a valid token", async () => {
    const res = await request(buildApp())
      .get("/protected")
      .set("Authorization", `Bearer ${tokenFor("USER")}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: "u1", role: "USER" });
  });

  it("returns 403 FORBIDDEN for a USER on an admin route", async () => {
    const res = await request(buildApp())
      .get("/admin-only")
      .set("Authorization", `Bearer ${tokenFor("USER")}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("returns 200 for an ADMIN on an admin route", async () => {
    const res = await request(buildApp())
      .get("/admin-only")
      .set("Authorization", `Bearer ${tokenFor("ADMIN")}`);
    expect(res.status).toBe(200);
  });
});