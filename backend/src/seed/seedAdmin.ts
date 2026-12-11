import bcrypt from "bcrypt";
import type { UserRepository } from "../repositories/UserRepository";

const BCRYPT_COST = 10;
const MONGO_DUPLICATE_KEY = 11000;

export interface AdminCredentials {
  email: string;
  password: string;
}

/**
 * Creates the admin user if it does not exist yet. Safe to run repeatedly.
 * Returns `{ created: false }` when the admin was already there.
 */
export const seedAdmin = async (
  users: UserRepository,
  { email, password }: AdminCredentials
): Promise<{ created: boolean }> => {
  if (!email || !password) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required");
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (await users.findByEmail(normalizedEmail)) return { created: false };

  try {
    await users.create({
      name: "Administrator",
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, BCRYPT_COST),
      role: "ADMIN",
    });
    return { created: true };
  } catch (err) {
    // Another seed run created it between our check and our insert.
    if ((err as { code?: number }).code === MONGO_DUPLICATE_KEY) return { created: false };
    throw err;
  }
};