import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError";
import type { AuthService } from "../services/AuthService";
import { loginSchema,registerSchema } from "../validators/authValidator";
import type { ZodSchema } from "zod";

/** Parses input with a zod schema or throws a 400 VALIDATION_ERROR. */
const parseOrThrow = <T>(schema: ZodSchema<T>, body: unknown): T => {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Invalid input",
      parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }))
    );
  }
  return parsed.data;
};

/** HTTP layer only: parse, delegate to the service, respond. */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = parseOrThrow(registerSchema, req.body);
      res.status(201).json(await this.authService.register(input));
    } catch (err) {
      next(err);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = parseOrThrow(loginSchema, req.body);
      res.status(200).json(await this.authService.login(input));
    } catch (err) {
      next(err);
    }
  };
}