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
    max: 5,
    // One query at a time per connection. Supabase's pooler on port 6543 hangs
    // when several queries are sent down one connection before the first
    // answers: they are sent and the answers never arrive. Screens that run
    // more queries at once than there are connections hit exactly that.
    max_pipeline: 1,
    // Backstop: a query the pooler stops answering fails after 15 seconds
    // and the pool reconnects, instead of the screen hanging.
    query_timeout: 15,
    // Fail with an error instead of waiting forever if the database is unreachable.
    connect_timeout: 10,
    // Give connections back when the server goes idle, so paused instances
    // do not pile up against the database's connection limit.
    idle_timeout: 20,
  });
if (process.env.NODE_ENV !== "production") globalForDb.sql = sql;

export const db = drizzle(sql, { schema });
export { schema };
