import { Pool } from "pg";
import { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_DATABASE } from "./src/configs/env";

console.log("Testing DB Connection...");
console.log(`Host: ${DB_HOST}`);
console.log(`User: ${DB_USER}`);
// Don't log full password for security, just length
console.log(`Password Length: ${DB_PASSWORD?.length}`);

const pool = new Pool({
    host: "localhost",
    port: 5434,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_DATABASE,
});

pool.query("SELECT NOW()", (err, res) => {
    if (err) {
        console.error("Connection error:", err);
    } else {
        console.log("Connection successful:", res.rows[0]);
    }
    pool.end();
});
