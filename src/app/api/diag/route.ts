import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/auth";
import { db } from "@/server/db";
import { createSupabaseServerClient } from "@/server/supabase";

export const dynamic = "force-dynamic";

async function time<T>(fn: () => Promise<T>) {
  const start = performance.now();
  await fn();
  return Math.round(performance.now() - start);
}

/**
 * Speed check for signed-in users: where the server runs, how long one trip to
 * the database and to Supabase Auth takes, and how the session is verified.
 * Open /api/diag in the browser. Shows no data and no secrets.
 */
export async function GET() {
  if (!(await getSessionUser())) return NextResponse.json({ error: "Iniciá sesión primero." }, { status: 401 });

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getSession();
  let tokenAlg: string | null = null;
  try {
    tokenAlg = JSON.parse(Buffer.from(data.session!.access_token.split(".")[0]!, "base64url").toString()).alg;
  } catch {}

  const dbMs = [await time(() => db.execute(sql`select 1`)), await time(() => db.execute(sql`select 1`)), await time(() => db.execute(sql`select 1`))];
  const parallel12Ms = await time(() => Promise.all(Array.from({ length: 12 }, (_, i) => db.execute(sql`select ${i}::int`))));
  const authMs = [await time(() => supabase.auth.getClaims()), await time(() => supabase.auth.getClaims())];
  let dbHost = "desconocido";
  let dbPort = "";
  try {
    const url = new URL(process.env.DATABASE_URL ?? "");
    dbPort = url.port || "5432";
    dbHost = url.hostname.includes("pooler") ? "pooler" : "directo";
  } catch {}
  let connections: unknown = null;
  try {
    const rows = await db.execute(
      sql`select (select count(*)::int from pg_stat_activity where datname = current_database()) as open, current_setting('max_connections')::int as max`,
    );
    connections = rows[0] ?? null;
  } catch {}
  const dbRegion = /[.-]([a-z]{2}-[a-z]+-\d)\./.exec(process.env.DATABASE_URL ?? "")?.[1] ?? "desconocida";

  return NextResponse.json({
    serverRegion: process.env.VERCEL_REGION ?? "local",
    dbRegion,
    dbHost,
    dbPort,
    connections,
    dbRoundTripMs: dbMs,
    parallel12Ms,
    authCheckMs: authMs,
    tokenAlg,
    localTokenCheck: tokenAlg !== null && tokenAlg !== "HS256",
  });
}
