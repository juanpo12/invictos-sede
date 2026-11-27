"use server";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { requireMembership } from "../auth";
import { db, schema } from "../db";

/** Switches to a site and remembers it as the last one used. */
export async function enterSite(siteId: string) {
  const { user } = await requireMembership(siteId);
  await db
    .update(schema.memberships)
    .set({ lastSeenAt: new Date() })
    .where(and(eq(schema.memberships.siteId, siteId), eq(schema.memberships.userId, user.id)));
  redirect(`/s/${siteId}`);
}
