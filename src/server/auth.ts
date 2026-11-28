import "server-only";
import { and, eq } from "drizzle-orm";
import { redirect, notFound } from "next/navigation";
import { cache } from "react";
import { db, schema } from "./db";
import { createSupabaseServerClient } from "./supabase";
import type { MemberRole } from "./db/schema";

export type CurrentUser = { id: string; email: string; fullName: string };

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ROLE_RANK: Record<MemberRole, number> = { server: 0, leader: 1, admin: 2 };

export function hasRole(role: MemberRole, minRole: MemberRole) {
  return ROLE_RANK[role] >= ROLE_RANK[minRole];
}

/**
 * Verified identity from the session token. With asymmetric signing keys the
 * check is local; otherwise it is one call to Supabase Auth. Once per request.
 */
const getVerifiedIdentity = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub || !claims.email) return null;
  return { id: claims.sub, email: claims.email as string, user_metadata: claims.user_metadata };
});

/** Returns the signed-in user or null. Deduplicated per request. */
export const getSessionUser = cache(async (): Promise<CurrentUser | null> => {
  const user = await getVerifiedIdentity();
  if (!user) return null;

  const [profile] = await db.select().from(schema.profiles).where(eq(schema.profiles.id, user.id));
  if (profile) return { id: profile.id, email: profile.email, fullName: profile.fullName };

  // First request after sign-up: create the profile.
  const fullName = (user.user_metadata?.full_name as string | undefined) ?? user.email.split("@")[0];
  await db
    .insert(schema.profiles)
    .values({ id: user.id, email: user.email.toLowerCase(), fullName })
    .onConflictDoNothing();
  return { id: user.id, email: user.email.toLowerCase(), fullName };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export type SiteContext = {
  user: CurrentUser;
  site: { id: string; name: string };
  role: MemberRole;
};

/**
 * The only way pages and actions get a site: verifies the user belongs to it
 * and has at least `minRole`. Every site-scoped query must use `ctx.site.id`.
 */
export const requireMembership = cache(async (siteId: string, minRole: MemberRole = "server"): Promise<SiteContext> => {
  const identity = await getVerifiedIdentity();
  if (!identity) redirect("/login");
  if (!UUID.test(siteId)) notFound();

  // Profile, membership and site in a single round trip.
  const [row] = await db
    .select({
      role: schema.memberships.role,
      siteName: schema.sites.name,
      email: schema.profiles.email,
      fullName: schema.profiles.fullName,
    })
    .from(schema.memberships)
    .innerJoin(schema.sites, eq(schema.sites.id, schema.memberships.siteId))
    .innerJoin(schema.profiles, eq(schema.profiles.id, schema.memberships.userId))
    .where(and(eq(schema.memberships.siteId, siteId), eq(schema.memberships.userId, identity.id)));

  if (!row) notFound();
  if (!hasRole(row.role, minRole)) redirect(`/s/${siteId}`);

  const user = { id: identity.id, email: row.email, fullName: row.fullName };
  return { user, site: { id: siteId, name: row.siteName }, role: row.role };
});
