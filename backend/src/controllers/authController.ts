import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError";
import type { AuthService } from "../services/AuthService";
import { registerSchema } from "../validators/authValidator";

/** HTTP layer only: parse, delegate to the service, respond. */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(
          400,
          "VALIDATION_ERROR",
          "Invalid input",
          parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }))
        );
      }
      const result = await this.authService.register(parsed.data);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };
}