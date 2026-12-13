import {rateLimit} from "express-rate-limit";

export interface RateLimiterOptions {
  windowMs: number;
  limit: number;
}

/** Per-IP rate limiter that answers 429 in the standard error shape. */
export const createRateLimiter = ({ windowMs, limit }: RateLimiterOptions) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code: "RATE_LIMITED",
          message: "Too many requests, please try again later",
          details: [],
        },
      });
    },
  });