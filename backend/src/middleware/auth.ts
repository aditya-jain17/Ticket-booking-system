import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { AppError } from "../errors/AppError";
import type { Role } from "../models/User";

const VALID_ROLES: readonly Role[] = ["USER", "ADMIN"];

const unauthorized = (): AppError =>
  new AppError(401, "UNAUTHORIZED", "Authentication required");

/** Extracts the token from an `Authorization: Bearer <token>` header, or null. */
const extractBearerToken = (header: string | undefined): string | null => {
  if (!header) return null;
  const [scheme, token] = header.split(" ");
  return scheme === "Bearer" && token ? token : null;
};

/**
 * Verifies the JWT and attaches `req.user = { id, role }`.
 * Every failure (missing, malformed, bad signature, expired, bad payload)
 * returns the same 401 so callers cannot probe why a token was rejected.
 */
export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  const token = extractBearerToken(req.headers.authorization);
  const secret = process.env.JWT_SECRET;
  if (!token || !secret) return next(unauthorized());

  try {
    const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
    if (typeof payload === "string") return next(unauthorized());

    const { sub, role } = payload;
    if (typeof sub !== "string" || !sub || !VALID_ROLES.includes(role as Role)) {
      return next(unauthorized());
    }

    req.user = { id: sub, role: role as Role };
    next();
  } catch {
    next(unauthorized());
  }
};

/** Allows only users whose role is in the given list. 401 if not logged in, 403 if wrong role. */
export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, "FORBIDDEN", "You do not have permission to do this"));
    }
    next();
  };