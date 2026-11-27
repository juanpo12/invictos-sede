/**
 * Creates a site ("sede") and its first administrator.
 *
 *   node --env-file=.env.local scripts/bootstrap.mts "Transradio" juan@example.com "Juan Pérez" "una-contraseña"
 *
 * If the user already exists (for example, admin of another site) it is reused
 * and the password argument is ignored.
 */
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";

const [siteName, emailArg, fullName, password] = process.argv.slice(2);
if (!siteName || !emailArg || !fullName) {
  console.error('Uso: node --env-file=.env.local scripts/bootstrap.mts "Sede" email "Nombre" [contraseña]');
  process.exit(1);
}
const email = emailArg.toLowerCase();

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});
const sql = postgres(process.env.DATABASE_URL!, { prepare: false });

try {
  const [existing] = await sql<{ id: string }[]>`select id from auth.users where lower(email) = ${email}`;
  let userId = existing?.id;
  if (!userId) {
    if (!password || password.length < 8) throw new Error("Pasá una contraseña de al menos 8 caracteres.");
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error) throw error;
    userId = data.user.id;
  }

  await sql`insert into profiles (id, email, full_name) values (${userId}, ${email}, ${fullName}) on conflict (id) do nothing`;
  const [site] = await sql<{ id: string }[]>`insert into sites (name) values (${siteName}) returning id`;
  await sql`insert into memberships (site_id, user_id, role, last_seen_at) values (${site!.id}, ${userId}, 'admin', now())`;

  console.log(`Listo: sede "${siteName}" (${site!.id}) con ${email} como Administrador.`);
} catch (e) {
  console.error("Error:", (e as Error).message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
