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


export const updateEventSchema = createEventSchema
  .omit({ seatsAvailable: true })
  .partial()
  .refine((v) => Object.values(v).some((x) => x !== undefined), {
    message: "Provide at least one field to update",
  });

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Parses an ISO date. A date-only `dateTo` means the END of that day (UTC), so the whole day is included. */
const dateParam = (endOfDay: boolean) =>
  z
    .string()
    .optional()
    .transform((value, ctx) => {
      if (value === undefined) return undefined;
      const raw = endOfDay && DATE_ONLY.test(value) ? `${value}T23:59:59.999Z` : value;
      const date = new Date(raw);
      if (Number.isNaN(date.getTime())) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Invalid date" });
        return z.NEVER;
      }
      return date;
    });

export const searchQuerySchema = listQuerySchema
  .extend({
    q: z.string().trim().max(100).optional(),
    venue: z.string().trim().max(100).optional(),
    category: z.enum(CATEGORIES).optional(),
    dateFrom: dateParam(false),
    dateTo: dateParam(true),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
  })
  .refine((v) => !v.dateFrom || !v.dateTo || v.dateFrom <= v.dateTo, {
    message: "dateFrom must not be after dateTo",
    path: ["dateFrom"],
  })
  .refine((v) => v.minPrice === undefined || v.maxPrice === undefined || v.minPrice <= v.maxPrice, {
    message: "minPrice must not be above maxPrice",
    path: ["minPrice"],
  });

type ParsedSearch = z.infer<typeof searchQuerySchema>;

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type ListQuery = z.infer<typeof listQuerySchema>;

/** Same as the parsed schema output, but date filters may be omitted entirely. */
export type SearchQuery = Omit<ParsedSearch, "dateFrom" | "dateTo"> & {
  dateFrom?: Date;
  dateTo?: Date;
};