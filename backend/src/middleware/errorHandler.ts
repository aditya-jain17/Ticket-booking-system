import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError";

/** Responds 404 in the standard error shape for unknown routes. */
export const notFoundHandler = (_req: Request, res: Response): void => {
  res.status(404).json({
    error: { code: "NOT_FOUND", message: "Route not found", details: [] },
  });
};

/** Converts any thrown error into the standard error response. Never leaks stack traces. */
export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
    return;
  }
  console.error(err);
  res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Something went wrong", details: [] },
  });
};