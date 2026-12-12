import bcrypt from "bcrypt";
import { AuthService } from "../../src/services/AuthService";
import type { UserRepository } from "../../src/repositories/UserRepository";

const makeRepo = (): jest.Mocked<UserRepository> =>
  ({ findByEmail: jest.fn(), create: jest.fn() } as unknown as jest.Mocked<UserRepository>);

describe("AuthService.register", () => {
  const input = { name: "Asha Rao", email: "Asha@Example.com", password: "Passw0rd123" };

  beforeEach(() => {
    process.env.JWT_SECRET = "test-secret";
  });

  it("hashes the password and lowercases the email", async () => {
    const repo = makeRepo();
    repo.findByEmail.mockResolvedValue(null);
    repo.create.mockImplementation(async (data) => ({ id: "u1", ...data }));

    await new AuthService(repo).register(input);

    const saved = repo.create.mock.calls[0][0];
    expect(saved.email).toBe("asha@example.com");
    expect(saved.passwordHash).not.toBe(input.password);
    expect(await bcrypt.compare(input.password, saved.passwordHash)).toBe(true);
  });

  it("always creates a USER, even if a role is passed in", async () => {
    const repo = makeRepo();
    repo.findByEmail.mockResolvedValue(null);
    repo.create.mockImplementation(async (data) => ({ id: "u1", ...data }));

    await new AuthService(repo).register({ ...input, role: "ADMIN" } as typeof input);

    expect(repo.create.mock.calls[0][0].role).toBe("USER");
  });

  it("rejects a duplicate email with EMAIL_EXISTS", async () => {
    const repo = makeRepo();
    repo.findByEmail.mockResolvedValue({ id: "u0" } as never);

    await expect(new AuthService(repo).register(input)).rejects.toMatchObject({
      statusCode: 409,
      code: "EMAIL_EXISTS",
    });
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("returns a token and never returns passwordHash", async () => {
    const repo = makeRepo();
    repo.findByEmail.mockResolvedValue(null);
    repo.create.mockImplementation(async (data) => ({ id: "u1", ...data }));

    const result = await new AuthService(repo).register(input);

    expect(typeof result.token).toBe("string");
    expect(result.user).not.toHaveProperty("passwordHash");
  });

  it("maps a duplicate-key race on insert to EMAIL_EXISTS", async () => {
  const repo = makeRepo();
  repo.findByEmail.mockResolvedValue(null);
  repo.create.mockRejectedValue({ code: 11000 });

  await expect(new AuthService(repo).register(input)).rejects.toMatchObject({
    statusCode: 409,
    code: "EMAIL_EXISTS",
  });
});
});