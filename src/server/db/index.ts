import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { sql?: ReturnType<typeof postgres> };

// Supabase's transaction pooler does not support prepared statements.
const sql =
  globalForDb.sql ??
  postgres(process.env.DATABASE_URL!, {
    prepare: false,
    // Few connections per server instance: with the server next to the
    // database a query takes a few ms, and many instances share one small pool.
    max: 3,
    // Fail with an error instead of waiting forever if the database is unreachable.
    connect_timeout: 10,
    // Give connections back when the server goes idle, so paused instances
    // do not pile up against the database's connection limit.
    idle_timeout: 20,
  });
if (process.env.NODE_ENV !== "production") globalForDb.sql = sql;

export const db = drizzle(sql, { schema });
export { schema };
