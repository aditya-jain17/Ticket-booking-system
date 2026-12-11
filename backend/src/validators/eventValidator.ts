import { z } from "zod";
import { CATEGORIES } from "../models/Event";

export const createEventSchema = z.object({
  code: z.string().trim().min(3).max(20).regex(/^[A-Za-z0-9-]+$/, "Only letters, numbers and hyphens"),
  name: z.string().trim().min(3).max(120),
  venue: z.string().trim().min(2).max(120),
  category: z.enum(CATEGORIES),
  startsAt: z.coerce.date(),
  price: z
    .number()
    .min(0)
    .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, "At most 2 decimal places"),
  seatsAvailable: z.number().int().min(0),
});

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type ListQuery = z.infer<typeof listQuerySchema>;