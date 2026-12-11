import request from "supertest";
import app from "../../src/app";
import { connectTestDb, clearTestDb, closeTestDb } from "../helpers/db";

const valid = { name: "Asha Rao", email: "asha@example.com", password: "Passw0rd123" };

beforeAll(connectTestDb);
afterEach(clearTestDb);
afterAll(closeTestDb);

describe("POST /api/auth/register", () => {
  it("creates a user and returns 201 with token", async () => {
    const res = await request(app).post("/api/auth/register").send(valid);
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: valid.name, email: valid.email, role: "USER" });
    expect(res.body.user).not.toHaveProperty("passwordHash");
  });

  it("ignores a client-supplied role", async () => {
    const res = await request(app).post("/api/auth/register").send({ ...valid, role: "ADMIN" });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("USER");
  });

  it("rejects a duplicate email (case-insensitive) with 409", async () => {
    await request(app).post("/api/auth/register").send(valid);
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...valid, email: "ASHA@example.com" });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EMAIL_EXISTS");
  });

  it.each([
    ["short password", { ...valid, password: "Ab1" }],
    ["no number in password", { ...valid, password: "OnlyLetters" }],
    ["invalid email", { ...valid, email: "not-an-email" }],
    ["short name", { ...valid, name: "A" }],
    ["missing fields", {}],
  ])("returns 400 VALIDATION_ERROR for %s", async (_label, body) => {
    const res = await request(app).post("/api/auth/register").send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});