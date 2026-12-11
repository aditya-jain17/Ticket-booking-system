import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { AuthService } from "../../src/services/AuthService";
import type { UserRepository } from "../../src/repositories/UserRepository";

const makeRepo = (): jest.Mocked<UserRepository> =>
  ({ findByEmail: jest.fn(), create: jest.fn() } as unknown as jest.Mocked<UserRepository>);

describe("AuthService.login", () => {
  const password = "Passw0rd123";
  let storedUser: { id: string; name: string; email: string; passwordHash: string; role: "USER" };

  beforeAll(async () => {
    storedUser = {
      id: "u1",
      name: "Asha Rao",
      email: "asha@example.com",
      passwordHash: await bcrypt.hash(password, 4),
      role: "USER",
    };
  });

  beforeEach(() => {
    process.env.JWT_SECRET = "test-secret";
  });

  it("returns user and a valid JWT for correct credentials", async () => {
    const repo = makeRepo();
    repo.findByEmail.mockResolvedValue(storedUser);

    const result = await new AuthService(repo).login({ email: "asha@example.com", password });

    const payload = jwt.verify(result.token, "test-secret") as jwt.JwtPayload;
    expect(payload.sub).toBe("u1");
    expect(payload.role).toBe("USER");
    expect(result.user).toEqual({
      id: "u1",
      name: "Asha Rao",
      email: "asha@example.com",
      role: "USER",
    });
    expect(result.user).not.toHaveProperty("passwordHash");
  });

  it("looks the user up with a lowercased email", async () => {
    const repo = makeRepo();
    repo.findByEmail.mockResolvedValue(storedUser);

    await new AuthService(repo).login({ email: "ASHA@Example.com", password });

    expect(repo.findByEmail).toHaveBeenCalledWith("asha@example.com");
  });

  it("rejects a wrong password with INVALID_CREDENTIALS", async () => {
    const repo = makeRepo();
    repo.findByEmail.mockResolvedValue(storedUser);

    await expect(
      new AuthService(repo).login({ email: "asha@example.com", password: "WrongPass1" })
    ).rejects.toMatchObject({ statusCode: 401, code: "INVALID_CREDENTIALS" });
  });

  it("rejects an unknown email with the exact same error as a wrong password", async () => {
    const repo = makeRepo();
    repo.findByEmail.mockResolvedValue(null);
    const service = new AuthService(repo);

    const unknown = await service
      .login({ email: "nobody@example.com", password })
      .catch((e) => e);

    repo.findByEmail.mockResolvedValue(storedUser);
    const wrong = await service
      .login({ email: "asha@example.com", password: "WrongPass1" })
      .catch((e) => e);

    expect(unknown.statusCode).toBe(wrong.statusCode);
    expect(unknown.code).toBe(wrong.code);
    expect(unknown.message).toBe(wrong.message);
  });
});