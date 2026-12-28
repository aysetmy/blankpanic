import { Pool } from "pg";

declare global {
    // eslint-disable-next-line no-var
    var __pgPool: Pool | undefined;
}

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
    throw new Error("DATABASE_URL is not set in environment variables.");
}

export const pool =
    global.__pgPool ??
    new Pool({
        connectionString,
        ssl: { rejectUnauthorized: false },
    });

if (process.env.NODE_ENV !== "production") {
    global.__pgPool = pool;
}