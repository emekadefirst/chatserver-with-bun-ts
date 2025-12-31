import dotenv from "dotenv";
dotenv.config();

function getEnvVar(name: string, defaultValue?: string): string {
  const value = process.env[name] ?? defaultValue;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

// JWT Config
export const JWT_ACCESS_EXPIRY = getEnvVar("JWT_ACCESS_EXPIRY", "15"); // minutes
export const JWT_REFRESH_EXPIRY = getEnvVar("JWT_REFRESH_EXPIRY", "7"); // days
export const JWT_SECRET_KEY = getEnvVar("JWT_SECRET_KEY");
export const JWT_REFRESH_SECRET = getEnvVar("JWT_REFRESH_SECRET");
export const JWT_ALGORITHM = getEnvVar("JWT_ALGORITHM", "HS256");

// Database Config
export const DB_HOST = getEnvVar("DB_HOST");
export const DB_PORT = Number(getEnvVar("DB_PORT", "5434"));
export const DB_DATABASE = getEnvVar("DB_DATABASE");
export const DB_USER = getEnvVar("DB_USER");
export const DB_PASSWORD = getEnvVar("DB_PASSWORD");

// Prisma DATABASE_URL
export const DATABASE_URL =
  process.env.DATABASE_URL ||
  `postgresql://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_DATABASE}`;

// Redis
export const REDIS_URL = getEnvVar("REDIS_URL");
