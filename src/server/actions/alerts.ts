"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireMembership } from "../auth";
import { db, schema } from "../db";

export async function setAlertDone(siteId: string, alertId: string, done: boolean) {
  const { user, site } = await requireMembership(siteId);
  await db
    .update(schema.alerts)
    .set(done ? { status: "done", resolvedAt: new Date(), resolvedBy: user.id } : { status: "open", resolvedAt: null, resolvedBy: null })
    .where(and(eq(schema.alerts.id, alertId), eq(schema.alerts.siteId, site.id)));
  revalidatePath(`/s/${site.id}`, "layout");
}
