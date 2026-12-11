import express from "express";
import request from "supertest";
import { createRateLimiter } from "../../src/middleware/rateLimiter";

const buildApp = (limit: number) => {
  const app = express();
  app.use(createRateLimiter({ windowMs: 60_000, limit }));
  app.get("/ping", (_req, res) => {
    res.json({ ok: true });
  });
  return app;
};

describe("createRateLimiter", () => {
  it("allows requests up to the limit", async () => {
    const app = buildApp(3);
    for (let i = 0; i < 3; i++) {
      expect((await request(app).get("/ping")).status).toBe(200);
    }
  });

  it("returns 429 RATE_LIMITED in the standard error shape after the limit", async () => {
    const app = buildApp(3);
    for (let i = 0; i < 3; i++) await request(app).get("/ping");

    const res = await request(app).get("/ping");

    expect(res.status).toBe(429);
    expect(res.body).toEqual({
      error: {
        code: "RATE_LIMITED",
        message: "Too many requests, please try again later",
        details: [],
      },
    });
  });

  it("keeps blocking further requests in the same window", async () => {
    const app = buildApp(1);
    await request(app).get("/ping");
    expect((await request(app).get("/ping")).status).toBe(429);
    expect((await request(app).get("/ping")).status).toBe(429);
  });
});