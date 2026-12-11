import bcrypt from "bcrypt";
import { seedAdmin } from "../../src/seed/seedAdmin";
import type { UserRepository } from "../../src/repositories/UserRepository";

const makeRepo = (): jest.Mocked<UserRepository> =>
  ({ findByEmail: jest.fn(), create: jest.fn() } as unknown as jest.Mocked<UserRepository>);

const creds = { email: "Admin@TicketNest.com", password: "AdminPass123" };

describe("seedAdmin", () => {
  it("creates an ADMIN with a hashed password and lowercased email", async () => {
    const repo = makeRepo();
    repo.findByEmail.mockResolvedValue(null);
    repo.create.mockImplementation(async (data) => ({ id: "a1", ...data }));

    const result = await seedAdmin(repo, creds);

    const saved = repo.create.mock.calls[0][0];
    expect(result).toEqual({ created: true });
    expect(saved.role).toBe("ADMIN");
    expect(saved.email).toBe("admin@ticketnest.com");
    expect(saved.passwordHash).not.toBe(creds.password);
    expect(await bcrypt.compare(creds.password, saved.passwordHash)).toBe(true);
  });

  it("does nothing when the admin already exists", async () => {
    const repo = makeRepo();
    repo.findByEmail.mockResolvedValue({ id: "a1" } as never);

    const result = await seedAdmin(repo, creds);

    expect(result).toEqual({ created: false });
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("rejects missing credentials", async () => {
    const repo = makeRepo();
    await expect(seedAdmin(repo, { email: "", password: "" })).rejects.toThrow(
      "ADMIN_EMAIL and ADMIN_PASSWORD are required"
    );
    expect(repo.create).not.toHaveBeenCalled();
  });
});