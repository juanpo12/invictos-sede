import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { db, schema } from "@/server/db";
import { pendingInvitationsFor } from "@/server/queries";

/** App entry point: goes straight to the site when there is only one to choose. */
export default async function Root() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const [sites, invites] = await Promise.all([
    db.select({ id: schema.memberships.siteId }).from(schema.memberships).where(eq(schema.memberships.userId, user.id)).limit(2),
    pendingInvitationsFor(user.email),
  ]);
  redirect(sites.length === 1 && invites.length === 0 ? `/s/${sites[0]!.id}` : "/sedes");
}
