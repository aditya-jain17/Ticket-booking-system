import request from "supertest";
import app from "../../src/app";
import { UserRepository } from "../../src/repositories/UserRepository";
import { seedAdmin } from "../../src/seed/seedAdmin";

const adminCreds = { email: "admin@ticketnest.com", password: "AdminPass123" };

/** Seeds the admin (if needed), logs in, and returns a JWT. */
export const getAdminToken = async (): Promise<string> => {
  await seedAdmin(new UserRepository(), adminCreds);
  const res = await request(app).post("/api/auth/login").send(adminCreds);
  return res.body.token as string;
};

/** Registers a normal user and returns a JWT. */
export const getUserToken = async (email = "user@example.com"): Promise<string> => {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ name: "Test User", email, password: "Passw0rd123" });
  return res.body.token as string;
};