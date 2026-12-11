import { z } from "zod";

const envSchema = z.object({
  MONGO_URI: z.string().min(1, "MONGO_URI is required"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CORS_ORIGIN: z.string().min(1).default("http://localhost:5173"),
});

export interface AppEnv {
  mongoUri: string;
  jwtSecret: string;
  port: number;
  corsOrigin: string;
}

/**
 * Validates environment variables and returns typed config.
 * Throws one error listing EVERY problem, so misconfiguration is caught at startup.
 */
export const loadEnv = (source: Record<string, string | undefined> = process.env): AppEnv => {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${problems}`);
  }
  const env = parsed.data;
  return {
    mongoUri: env.MONGO_URI,
    jwtSecret: env.JWT_SECRET,
    port: env.PORT,
    corsOrigin: env.CORS_ORIGIN,
  };
};