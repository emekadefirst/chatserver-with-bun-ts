import { defineConfig } from "drizzle-kit";
import { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_DATABASE } from "./src/configs/env";

export default defineConfig({
    schema: "./src/core/models.ts",
    out: "./drizzle",
    dialect: "postgresql",
    dbCredentials: {
        host: DB_HOST || "localhost",
        port: DB_PORT || 5434,
        user: DB_USER,
        password: DB_PASSWORD,
        database: DB_DATABASE,
        ssl: false,
    },
});
