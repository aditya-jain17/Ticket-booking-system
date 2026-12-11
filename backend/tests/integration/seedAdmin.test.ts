import request from "supertest";
import app from "../../src/app";
import { UserModel } from "../../src/models/User";
import { UserRepository } from "../../src/repositories/UserRepository";
import { seedAdmin } from "../../src/seed/seedAdmin";
import { connectTestDb, clearTestDb, closeTestDb } from "../helpers/db";

const creds = { email: "admin@ticketnest.com", password: "AdminPass123" };

beforeAll(connectTestDb);
afterEach(clearTestDb);
afterAll(closeTestDb);

describe("seedAdmin (real database)", () => {
  it("is idempotent: running twice leaves exactly one admin", async () => {
    const repo = new UserRepository();
    const first = await seedAdmin(repo, creds);
    const second = await seedAdmin(repo, creds);

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(await UserModel.countDocuments({ email: creds.email })).toBe(1);
  });

  it("lets the seeded admin log in with role ADMIN", async () => {
    await seedAdmin(new UserRepository(), creds);

    const res = await request(app).post("/api/auth/login").send(creds);

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe("ADMIN");
    expect(res.body.token).toEqual(expect.any(String));
  });
});