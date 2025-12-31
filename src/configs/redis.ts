import Redis from "ioredis";
import { REDIS_URL } from "./env";

// Create a singleton Redis client
export const redis = new Redis(REDIS_URL, {
  maxRetriesPerRequest: null, // retry indefinitely
  enableOfflineQueue: true,    // queue commands if not connected
  reconnectOnError(err) {
    // Optional: reconnect on specific errors
    const targetErrors = ["READONLY", "ECONNRESET", "ETIMEDOUT"];
    if (targetErrors.some(e => err.message.includes(e))) return true;
    return false;
  },
});

redis.on("connect", () => {
  console.log("✅ Redis connected");
});

redis.on("error", (err) => {
  console.error("❌ Redis connection error:", err);
});

redis.on("close", () => {
  console.warn("⚠️ Redis connection closed");
});
