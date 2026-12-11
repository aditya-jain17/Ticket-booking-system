import request from "supertest";
import app from "../../src/app";
import { connectTestDb, clearTestDb, closeTestDb } from "../helpers/db";

const user = { name: "Asha Rao", email: "asha@example.com", password: "Passw0rd123" };

beforeAll(connectTestDb);
beforeEach(async () => {
  await request(app).post("/api/auth/register").send(user);
});
afterEach(clearTestDb);
afterAll(closeTestDb);

describe("POST /api/auth/login", () => {
  it("returns 200 with user and token for correct credentials", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: user.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email: user.email, role: "USER" });
    expect(res.body.user).not.toHaveProperty("passwordHash");
  });

  it("is case-insensitive on email", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "ASHA@Example.com", password: user.password });
    expect(res.status).toBe(200);
  });

  it("returns 401 INVALID_CREDENTIALS for a wrong password", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: "WrongPass1" });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("returns an identical 401 body for an unknown email", async () => {
    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: "WrongPass1" });
    const unknownEmail = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: "WrongPass1" });

    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it.each([
    ["missing fields", {}],
    ["invalid email format", { email: "not-an-email", password: "Passw0rd123" }],
    ["empty password", { email: "asha@example.com", password: "" }],
  ])("returns 400 VALIDATION_ERROR for %s", async (_label, body) => {
    const res = await request(app).post("/api/auth/login").send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});