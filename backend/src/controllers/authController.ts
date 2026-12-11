import type { NextFunction, Request, Response } from "express";
import type { AuthService } from "../services/AuthService";
import { parseOrThrow } from "../utils/parseOrThrow";
import { loginSchema, registerSchema } from "../validators/authValidator";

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