import { z } from "zod";

const email = z.string().trim().email("Enter a valid email address");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

/** Mirrors the backend rules so users get instant feedback. The server stays the authority. */
export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80, "Name must be at most 80 characters"),
  email,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be at most 72 characters")
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/\d/, "Password must contain a number"),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;

const PRICE_MSG = "Price must be 0 or more, with at most 2 decimals";
const SEATS_MSG = "Seats must be a whole number, 0 or more";

const eventBase = z.object({
  code: z.string().trim().regex(/^[A-Za-z0-9-]{3,20}$/, "Code must be 3-20 letters, numbers or hyphens"),
  name: z.string().trim().min(3, "Name must be at least 3 characters").max(120, "Name must be at most 120 characters"),
  venue: z.string().trim().min(2, "Venue must be at least 2 characters").max(120, "Venue must be at most 120 characters"),
  category: z.enum(["CONCERT", "CONFERENCE", "SPORTS", "THEATRE"]),
  startsAt: z
    .string()
    .min(1, "Choose a start date and time")
    .refine((v) => v === "" || new Date(v).getTime() > Date.now(), "Start time must be in the future"),
  price: z.string().refine((v) => /^\d+(\.\d{1,2})?$/.test(v.trim()), PRICE_MSG),
});

/** Form fields are strings; they are converted to numbers on submit. */
export const createEventSchema = eventBase.extend({
  seatsAvailable: z.string().refine((v) => /^\d+$/.test(v.trim()), SEATS_MSG),
});
/** Seats are not editable here: they change only via add-seats and bookings. */
export const editEventSchema = eventBase;

export type EventFormValues = z.infer<typeof createEventSchema>;