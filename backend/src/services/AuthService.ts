import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { AppError } from "../errors/AppError";
import type { UserRepository, UserRecord } from "../repositories/UserRepository";
import type { LoginInput, RegisterInput } from "../validators/authValidator";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

const BCRYPT_COST = 10;
const MONGO_DUPLICATE_KEY = 11000;
// Compared against when the email is unknown, so response time does not reveal
// whether an account exists. Generated once at startup.
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", BCRYPT_COST);

/** Business rules for registration and login. */
export class AuthService {
  constructor(private readonly users: UserRepository) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const email = input.email.trim().toLowerCase();

    if (await this.users.findByEmail(email)) throw this.emailExists();

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);

    try {
      // Role is hard-coded: a client can never choose it.
      const user = await this.users.create({
        name: input.name,
        email,
        passwordHash,
        role: "USER",
      });
      return { user: this.toPublic(user), token: this.signToken(user) };
    } catch (err) {
      // Two simultaneous registrations can both pass the check above.
      if ((err as { code?: number }).code === MONGO_DUPLICATE_KEY) throw this.emailExists();
      throw err;
    }
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const email = input.email.trim().toLowerCase();
    const user = await this.users.findByEmail(email);

    // Always run one bcrypt compare, whether or not the user exists.
    const matches = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);

    if (!user || !matches) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
    }
    return { user: this.toPublic(user), token: this.signToken(user) };
  }

  private emailExists(): AppError {
    return new AppError(409, "EMAIL_EXISTS", "An account with this email already exists");
  }

  private toPublic(user: UserRecord): PublicUser {
    return { id: user.id, name: user.name, email: user.email, role: user.role };
  }

  private signToken(user: UserRecord): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET is not configured");
    return jwt.sign({ sub: user.id, role: user.role }, secret, { expiresIn: "1h" });
  }
}