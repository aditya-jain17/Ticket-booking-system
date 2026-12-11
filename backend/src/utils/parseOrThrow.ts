// src/utils/parseOrThrow.ts
import type { ZodSchema } from "zod";
import { AppError } from "../errors/AppError";

/** Parses input with a zod schema or throws a 400 VALIDATION_ERROR. */
export const parseOrThrow = <T>(schema: ZodSchema<T>, body: unknown): T => {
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