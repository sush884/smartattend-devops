import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  BACKEND_PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgresql://smartattend:smartattend@localhost:5432/smartattend_db?schema=public"),
  JWT_SECRET: z
    .string()
    .min(16, "JWT_SECRET must be at least 16 characters")
    .default("smartattend-dev-jwt-secret-change-in-prod"),
  JWT_EXPIRES_IN: z.string().default("8h"),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  LOW_ATTENDANCE_THRESHOLD: z.coerce.number().min(1).max(100).default(75)
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  throw new Error("Environment configuration validation failed.");
}

if (
  parsed.data.NODE_ENV === "production" &&
  parsed.data.JWT_SECRET === "smartattend-dev-jwt-secret-change-in-prod"
) {
  throw new Error("JWT_SECRET must be explicitly configured in production.");
}

export const env = parsed.data;
